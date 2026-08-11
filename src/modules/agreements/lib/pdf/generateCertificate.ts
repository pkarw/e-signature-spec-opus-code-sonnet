import { randomUUID } from 'node:crypto'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { Attachment, AttachmentPartition } from '@open-mercato/core/modules/attachments/data/entities'
import { StorageDriverFactory } from '@open-mercato/core/modules/attachments/lib/drivers'
import { ensureDefaultPartitions, resolveDefaultPartitionCode } from '@open-mercato/core/modules/attachments/lib/partitions'
import { assertAttachmentScopeInvariant } from '@open-mercato/core/modules/attachments/lib/access'
import { buildAttachmentFileUrl } from '@open-mercato/core/modules/attachments/lib/imageUrls'
import { findWithDecryption } from '@open-mercato/shared/lib/encryption/find'
import { createLogger } from '@open-mercato/shared/lib/logger'
import {
  Agreement,
  AgreementEnvelope,
  AgreementVersion,
  AgreementRecipient,
  AgreementSignature,
  AgreementAuditEvent,
} from '../../data/entities'
import { composeCertificatePdf, type CertificateSignerEvidence, type CertificateAuditRow } from './certificate'
import { emitAgreementsEvent } from '../../events'

const logger = createLogger('agreements').child({ component: 'certificate' })

export const CERTIFICATE_ENTITY_ID = 'agreements:agreement_certificate' as const

async function readAttachmentBytes(
  em: EntityManager,
  driverFactory: StorageDriverFactory,
  attachmentId: string,
  scope: { tenantId: string; organizationId: string },
): Promise<Buffer | null> {
  const attachment = await em.findOne(Attachment, { id: attachmentId, ...scope } as FilterQuery<Attachment>)
  if (!attachment) return null
  const driver = await driverFactory.resolveForPartition(attachment.partitionCode, scope)
  const { buffer } = await driver.read(attachment.partitionCode, attachment.storagePath)
  return buffer
}

/**
 * Generates (or regenerates) the Certificate of Completion for one
 * envelope and attaches the SAME resulting PDF to every signature row on
 * it — one shared "Certificate of Completion" naming every signer, not a
 * separate document per signer. `/api/agreements/signatures/[id]/certificate`
 * and the public `/certificate` route stay per-signature/per-token for
 * authorization scoping (a recipient can only reach their own signature
 * row), but the bytes they stream back are identical.
 *
 * Idempotent: with `force` unset, a no-op when every signature already has
 * a `certificate_attachment_id`. A generation failure never blocks or
 * unwinds the signature that triggered it — this function is always
 * called after the triggering write has already committed, and its own
 * errors are caught by the caller (subscriber or route) rather than
 * thrown into that commit.
 */
export async function generateCertificateForEnvelope(
  em: EntityManager,
  envelopeId: string,
  scope: { tenantId: string; organizationId: string },
  opts: { force?: boolean } = {},
): Promise<{ attachmentId: string; regenerated: boolean } | null> {
  const envelope = await em.findOne(AgreementEnvelope, { id: envelopeId, ...scope } as FilterQuery<AgreementEnvelope>)
  if (!envelope) return null

  const signatures = await findWithDecryption(
    em,
    AgreementSignature,
    { envelopeId, ...scope } as FilterQuery<AgreementSignature>,
    { orderBy: { signedAt: 'asc' } },
    scope,
  )
  if (!signatures.length) return null

  if (!opts.force && signatures.every((s) => s.certificateAttachmentId)) {
    return { attachmentId: signatures[0].certificateAttachmentId as string, regenerated: false }
  }

  const agreement = await em.findOne(Agreement, { id: envelope.agreementId, ...scope } as FilterQuery<Agreement>)
  const version = await em.findOne(AgreementVersion, { id: envelope.versionId, ...scope } as FilterQuery<AgreementVersion>)
  if (!agreement || !version) return null

  const recipients = await findWithDecryption(
    em,
    AgreementRecipient,
    { envelopeId, ...scope } as FilterQuery<AgreementRecipient>,
    undefined,
    scope,
  )
  const recipientById = new Map(recipients.map((r) => [r.id, r]))

  const auditEvents = await findWithDecryption(
    em,
    AgreementAuditEvent,
    { envelopeId, ...scope } as FilterQuery<AgreementAuditEvent>,
    { orderBy: { occurredAt: 'asc' } },
    scope,
  )

  const driverFactory = new StorageDriverFactory(em)

  const sourcePdfBytes = version.sourceAttachmentId
    ? await readAttachmentBytes(em, driverFactory, version.sourceAttachmentId, scope)
    : null

  const signerEvidence: CertificateSignerEvidence[] = []
  for (const signature of signatures) {
    const recipient = recipientById.get(signature.recipientId)
    const signatureImageBytes = signature.signatureImageAttachmentId
      ? await readAttachmentBytes(em, driverFactory, signature.signatureImageAttachmentId, scope)
      : null
    signerEvidence.push({
      fullName: recipient?.fullName ?? 'Unknown recipient',
      email: recipient?.email ?? '',
      method: signature.signatureMethod,
      typedName: signature.typedName ?? null,
      signatureImageBytes,
      consentedAt: signature.consentedAt,
      signedAt: signature.signedAt,
      signerIp: signature.signerIp,
      consentTextVersion: signature.consentTextVersion,
    })
  }

  const auditTrail: CertificateAuditRow[] = auditEvents.map((e) => ({
    eventType: e.eventType,
    actorType: e.actorType,
    occurredAt: e.occurredAt,
  }))

  const pdfBytes = await composeCertificatePdf({
    agreementTitle: agreement.title,
    envelopeId: envelope.id,
    versionNumber: version.versionNumber,
    contentHash: version.contentHash,
    bodyHtml: version.bodyHtml ?? null,
    sourcePdfBytes,
    signers: signerEvidence,
    auditTrail,
    completedAt: envelope.completedAt ?? new Date(),
  })

  await ensureDefaultPartitions(em)
  const partitionCode = resolveDefaultPartitionCode(CERTIFICATE_ENTITY_ID)
  const partition = await em.findOne(AttachmentPartition, { code: partitionCode })
  const driver = await driverFactory.resolveForPartition(partitionCode, scope)

  const fileName = `certificate-${envelope.id}.pdf`
  const stored = await driver.store({
    partitionCode,
    orgId: scope.organizationId,
    tenantId: scope.tenantId,
    fileName,
    buffer: pdfBytes,
  })

  const attachmentId = randomUUID()
  assertAttachmentScopeInvariant(scope)
  const attachment = em.create(Attachment, {
    id: attachmentId,
    entityId: CERTIFICATE_ENTITY_ID,
    recordId: envelope.id,
    tenantId: scope.tenantId,
    organizationId: scope.organizationId,
    partitionCode,
    fileName,
    mimeType: 'application/pdf',
    fileSize: pdfBytes.length,
    storageDriver: partition?.storageDriver || 'local',
    storagePath: stored.storagePath,
    storageMetadata: stored.driverMeta ?? null,
    url: buildAttachmentFileUrl(attachmentId),
    content: null,
    createdAt: new Date(),
  })
  await em.persist(attachment).flush()

  for (const signature of signatures) signature.certificateAttachmentId = attachmentId
  await em.persist(signatures).flush()

  await emitAgreementsEvent('agreements.certificate.generated', {
    envelopeId: envelope.id,
    attachmentId,
    tenantId: scope.tenantId,
    organizationId: scope.organizationId,
  })

  logger.info('Certificate generated', { envelopeId: envelope.id, attachmentId, regenerated: !!opts.force })
  return { attachmentId, regenerated: !!opts.force }
}
