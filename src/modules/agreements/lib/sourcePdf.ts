import { createHash } from 'node:crypto'
import type { EntityManager } from '@mikro-orm/postgresql'
import { Attachment, AttachmentPartition } from '@open-mercato/core/modules/attachments/data/entities'
import { StorageDriverFactory } from '@open-mercato/core/modules/attachments/lib/drivers'
import { checkAttachmentAccess } from '@open-mercato/core/modules/attachments/lib/access'
import type { AuthContext } from '@open-mercato/shared/lib/auth/server'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'

export type SourcePdfScope = { tenantId: string; organizationId: string }

/**
 * Resolves an uploaded source-PDF attachment scoped to the caller and returns
 * its SHA-256 hash, computed from the actual stored bytes rather than trusted
 * from the client. Attachment rows carry no checksum column, so the hash is
 * derived here at publish time.
 *
 * Mirrors the gating in `attachments/api/file/[id]/route.ts`: every read goes
 * through `checkAttachmentAccess` against the attachment's own partition —
 * see `attachments/AGENTS.md` "MUST gate every attachment read".
 */
export async function resolveSourcePdfHash(
  em: EntityManager,
  attachmentId: string,
  auth: AuthContext,
  scope: SourcePdfScope,
): Promise<string> {
  const attachment = await em.findOne(Attachment, {
    id: attachmentId,
    tenantId: scope.tenantId,
    organizationId: scope.organizationId,
  })
  if (!attachment) throw new CrudHttpError(400, { error: 'agreements.errors.source_pdf_not_found' })

  const partition = await em.findOne(AttachmentPartition, { code: attachment.partitionCode })
  if (!partition) throw new CrudHttpError(500, { error: 'agreements.errors.source_pdf_partition_missing' })

  const access = checkAttachmentAccess(auth, attachment, partition)
  if (!access.ok) throw new CrudHttpError(access.status, { error: 'agreements.errors.source_pdf_not_found' })

  const driverFactory = new StorageDriverFactory(em)
  const driver = await driverFactory.resolveForPartition(attachment.partitionCode, {
    tenantId: scope.tenantId,
    organizationId: scope.organizationId,
  })
  let buffer: Buffer
  try {
    const result = await driver.read(attachment.partitionCode, attachment.storagePath)
    buffer = result.buffer
  } catch {
    throw new CrudHttpError(400, { error: 'agreements.errors.source_pdf_unreadable' })
  }
  return createHash('sha256').update(buffer).digest('hex')
}
