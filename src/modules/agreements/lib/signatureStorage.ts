import { randomUUID } from 'node:crypto'
import type { EntityManager } from '@mikro-orm/postgresql'
import { Attachment, AttachmentPartition } from '@open-mercato/core/modules/attachments/data/entities'
import { StorageDriverFactory } from '@open-mercato/core/modules/attachments/lib/drivers'
import { ensureDefaultPartitions, resolveDefaultPartitionCode } from '@open-mercato/core/modules/attachments/lib/partitions'
import { assertAttachmentScopeInvariant } from '@open-mercato/core/modules/attachments/lib/access'
import { buildAttachmentFileUrl } from '@open-mercato/core/modules/attachments/lib/imageUrls'
import {
  detectImageMimeType,
  validateImageMagicBytes,
  validateImageDimensions,
  MAX_IMAGE_SOURCE_BYTES,
} from '@open-mercato/core/modules/attachments/lib/imageSafety'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'

export const SIGNATURE_ENTITY_ID = 'agreements:agreement_signature' as const

export type StoredSignatureImage = {
  attachmentId: string
  fileSize: number
}

/**
 * Validates and stores a signer-submitted signature PNG as an `Attachment`
 * on the module's default (non-public) partition — mirrors the essential
 * steps of the staff upload route (`attachments/api/route.ts`) without its
 * multipart/quota/OCR ceremony, none of which applies to a small
 * system-generated image. Never placed on a public partition; the recipient
 * has no reason to fetch it back and staff read it through the normal
 * authenticated attachment route.
 */
export async function storeSignatureImage(
  em: EntityManager,
  input: {
    base64Png: string
    tenantId: string
    organizationId: string
    recipientId: string
  },
): Promise<StoredSignatureImage> {
  let buffer: Buffer
  try {
    buffer = Buffer.from(input.base64Png, 'base64')
  } catch {
    throw new CrudHttpError(400, { error: 'agreements.errors.invalid_signature' })
  }
  if (!buffer.length || buffer.length > MAX_IMAGE_SOURCE_BYTES) {
    throw new CrudHttpError(400, { error: 'agreements.errors.invalid_signature' })
  }

  const detectedMime = detectImageMimeType(buffer)
  if (detectedMime !== 'image/png') {
    throw new CrudHttpError(400, { error: 'agreements.errors.invalid_signature' })
  }
  const magicCheck = validateImageMagicBytes(buffer, detectedMime)
  if (!magicCheck.ok) {
    throw new CrudHttpError(400, { error: 'agreements.errors.invalid_signature' })
  }
  const dimensionCheck = await validateImageDimensions(buffer)
  if (!dimensionCheck.ok) {
    throw new CrudHttpError(400, { error: 'agreements.errors.invalid_signature' })
  }

  await ensureDefaultPartitions(em)
  const partitionCode = resolveDefaultPartitionCode(SIGNATURE_ENTITY_ID)
  const partition = await em.findOne(AttachmentPartition, { code: partitionCode })
  const driverFactory = new StorageDriverFactory(em)
  const driver = await driverFactory.resolveForPartition(partitionCode, {
    tenantId: input.tenantId,
    organizationId: input.organizationId,
  })

  const fileName = `signature-${input.recipientId}.png`
  const stored = await driver.store({
    partitionCode,
    orgId: input.organizationId,
    tenantId: input.tenantId,
    fileName,
    buffer,
  })

  const attachmentId = randomUUID()
  assertAttachmentScopeInvariant({ tenantId: input.tenantId, organizationId: input.organizationId })
  const attachment = em.create(Attachment, {
    id: attachmentId,
    entityId: SIGNATURE_ENTITY_ID,
    recordId: input.recipientId,
    tenantId: input.tenantId,
    organizationId: input.organizationId,
    partitionCode,
    fileName,
    mimeType: 'image/png',
    fileSize: buffer.length,
    storageDriver: partition?.storageDriver || 'local',
    storagePath: stored.storagePath,
    storageMetadata: stored.driverMeta ?? null,
    url: buildAttachmentFileUrl(attachmentId),
    content: null,
    createdAt: new Date(),
  })
  await em.persist(attachment).flush()

  return { attachmentId, fileSize: buffer.length }
}
