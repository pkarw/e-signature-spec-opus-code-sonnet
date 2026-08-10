import { randomUUID } from 'node:crypto'
import type { CommandHandler } from '@open-mercato/shared/lib/commands'
import { registerCommand } from '@open-mercato/shared/lib/commands'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { withAtomicFlush } from '@open-mercato/shared/lib/commands/flush'
import { resolveTranslations } from '@open-mercato/shared/lib/i18n/server'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { AgreementEnvelope, AgreementRecipient, AgreementSignature, AgreementAuditEvent, AgreementVersion } from '../data/entities'
import { storeSignatureImage } from '../lib/signatureStorage'
import { emitAgreementsEvent } from '../events'

export const SIGNATURE_ENTITY_ID = 'agreements:agreement_signature' as const

type TrustedScope = { tenantId: string; organizationId: string }

export type SignRecipientInput = {
  recipientId: string
  envelopeId: string
  tenantId: string
  organizationId: string
  consentAccepted: boolean
  consentTextVersion: string
  method: 'typed' | 'drawn'
  typedName?: string | null
  /** Required for `method: 'drawn'` only — a typed signature has no image. */
  signatureImage?: string | null
  renderedContentHash: string
  signerIp: string
  signerUserAgent: string
}

export type SignRecipientResult = {
  status: 'signed'
  signedAt: string
  certificateStatus: 'pending'
  envelopeStatus: string
  replay: boolean
}

/**
 * A concurrent double-submit for the same recipient (two tabs, a client
 * retry racing the original request) can both pass the `recipient.status
 * === 'signed'` pre-check before either commits — the `Unique(recipientId)`
 * DB constraint is what actually prevents two signature rows, not this
 * application-level check. Mirrors `wms/commands/inventory-actions.ts`'s
 * `isUniqueConstraintError`.
 */
function isUniqueConstraintError(error: unknown): boolean {
  const code = (error as { code?: string }).code
  if (code === '23505') return true
  const name = (error as { name?: string }).name
  return name === 'UniqueConstraintViolationException'
}

async function buildSignReplayResult(
  em: EntityManager,
  recipient: AgreementRecipient,
  envelopeStatus: string,
): Promise<SignRecipientResult> {
  const existing = await em.findOne(AgreementSignature, { recipientId: recipient.id } as FilterQuery<AgreementSignature>)
  return {
    status: 'signed',
    signedAt: (existing?.signedAt ?? new Date()).toISOString(),
    certificateStatus: 'pending',
    envelopeStatus,
    replay: true,
  }
}

async function writeAuditEvent(em: EntityManager, fields: {
  tenantId: string
  organizationId: string
  envelopeId: string
  recipientId?: string | null
  eventType: string
  actorType: 'staff' | 'recipient' | 'system'
  actorRef?: string | null
  ip?: string | null
  userAgent?: string | null
  metadata?: Record<string, unknown> | null
  occurredAt?: Date
}): Promise<void> {
  const event = em.create(AgreementAuditEvent, {
    tenantId: fields.tenantId,
    organizationId: fields.organizationId,
    envelopeId: fields.envelopeId,
    recipientId: fields.recipientId ?? null,
    eventType: fields.eventType,
    actorType: fields.actorType,
    actorRef: fields.actorRef ?? null,
    ip: fields.ip ?? null,
    userAgent: fields.userAgent ?? null,
    metadata: fields.metadata ?? null,
    occurredAt: fields.occurredAt ?? new Date(),
  })
  await em.persist(event).flush()
}

/**
 * Recomputes envelope completion inside the same transaction as the
 * triggering write — never by a background sweep — per spec "Domain
 * Vocabulary" -> Completion rule. Returns the envelope's status after the
 * recompute.
 */
async function recomputeEnvelopeCompletion(em: EntityManager, envelope: AgreementEnvelope): Promise<string> {
  if (envelope.status === 'voided' || envelope.status === 'completed') return envelope.status
  const signers = await em.find(AgreementRecipient, {
    envelopeId: envelope.id,
    role: 'signer',
  } as FilterQuery<AgreementRecipient>)
  const allSigned = signers.length > 0 && signers.every((r) => r.status === 'signed')
  if (allSigned) {
    envelope.status = 'completed'
    envelope.completedAt = new Date()
  } else if (signers.some((r) => r.status === 'signed')) {
    envelope.status = 'partially_signed'
  }
  await em.persist(envelope).flush()
  return envelope.status
}

/**
 * The write half of the public signing surface. Input is trusted (built by
 * the calling public route from an already-resolved token — see
 * `lib/publicToken.ts`), never taken from an authenticated staff context, so
 * this command does not call `ensureScope`/ctx.auth like the staff commands.
 */
const signRecipientCommand: CommandHandler<SignRecipientInput, SignRecipientResult> = {
  id: 'agreements.recipient.sign',
  isUndoable: false,
  async execute(input, ctx) {
    const em = (ctx.container.resolve('em') as EntityManager)
    const scope: TrustedScope = { tenantId: input.tenantId, organizationId: input.organizationId }

    const recipient = await em.findOne(AgreementRecipient, {
      id: input.recipientId,
      envelopeId: input.envelopeId,
      ...scope,
    } as FilterQuery<AgreementRecipient>)
    if (!recipient) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })

    const envelope = await em.findOne(AgreementEnvelope, { id: input.envelopeId, ...scope } as FilterQuery<AgreementEnvelope>)
    if (!envelope) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (envelope.status === 'voided') throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })

    // Idempotent replay: a double-submit (network retry, double-click) returns
    // the existing result instead of erroring or creating a second signature —
    // the DB unique index on recipient_id is the actual guarantee underneath.
    if (recipient.status === 'signed') {
      return buildSignReplayResult(em, recipient, envelope.status)
    }
    if (recipient.status === 'declined') throw new CrudHttpError(409, { error: 'agreements.errors.already_signed' })

    if (!input.consentAccepted) throw new CrudHttpError(400, { error: 'agreements.errors.consent_required' })
    if (input.method !== 'typed' && input.method !== 'drawn') throw new CrudHttpError(400, { error: 'agreements.errors.invalid_signature' })
    if (input.method === 'typed' && !input.typedName?.trim()) throw new CrudHttpError(400, { error: 'agreements.errors.invalid_signature' })
    if (input.method === 'drawn' && !input.signatureImage) throw new CrudHttpError(400, { error: 'agreements.errors.invalid_signature' })

    const version = await em.findOne(AgreementVersion, { id: envelope.versionId, ...scope } as FilterQuery<AgreementVersion>)
    if (!version) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (input.renderedContentHash !== version.contentHash) {
      throw new CrudHttpError(409, { error: 'agreements.errors.document_changed' })
    }

    const stored = input.method === 'drawn'
      ? await storeSignatureImage(em, {
          base64Png: input.signatureImage as string,
          tenantId: scope.tenantId,
          organizationId: scope.organizationId,
          recipientId: recipient.id,
        })
      : null

    const consentedAt = new Date()
    const signedAt = new Date(consentedAt.getTime() + 1)

    const signature = em.create(AgreementSignature, {
      id: randomUUID(),
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      envelopeId: envelope.id,
      versionId: envelope.versionId,
      recipientId: recipient.id,
      signatureMethod: input.method,
      typedName: input.method === 'typed' ? (input.typedName ?? null) : null,
      signatureImageAttachmentId: stored?.attachmentId ?? null,
      signedDocumentHash: version.contentHash,
      consentTextVersion: input.consentTextVersion,
      consentedAt,
      signedAt,
      signerIp: input.signerIp,
      signerUserAgent: input.signerUserAgent.slice(0, 512),
      certificateAttachmentId: null,
      createdAt: new Date(),
    })

    try {
      await withAtomicFlush(em, [
        () => { em.persist(signature) },
        () => { recipient.status = 'signed' },
      ], { transaction: true, label: 'agreements.recipient.sign' })
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error
      // Lost the race: another concurrent submit for this recipient committed
      // first. Report its result as a replay instead of a raw 500.
      const freshEnvelope = await em.findOne(AgreementEnvelope, { id: envelope.id, ...scope } as FilterQuery<AgreementEnvelope>)
      return buildSignReplayResult(em, recipient, freshEnvelope?.status ?? envelope.status)
    }

    await writeAuditEvent(em, {
      tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
      recipientId: recipient.id, eventType: 'consented', actorType: 'recipient', actorRef: recipient.id,
      ip: input.signerIp, userAgent: input.signerUserAgent, occurredAt: consentedAt,
    })
    await writeAuditEvent(em, {
      tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
      recipientId: recipient.id, eventType: 'signed', actorType: 'recipient', actorRef: recipient.id,
      ip: input.signerIp, userAgent: input.signerUserAgent, occurredAt: signedAt,
      metadata: { signatureMethod: input.method },
    })

    const envelopeStatus = await recomputeEnvelopeCompletion(em, envelope)

    await emitAgreementsEvent('agreements.recipient.signed', {
      envelopeId: envelope.id,
      recipientId: recipient.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    })
    if (envelopeStatus === 'completed') {
      await emitAgreementsEvent('agreements.envelope.completed', {
        envelopeId: envelope.id,
        agreementId: envelope.agreementId,
        createdByUserId: envelope.createdByUserId,
        tenantId: scope.tenantId,
        organizationId: scope.organizationId,
      })
    }

    return {
      status: 'signed',
      signedAt: signedAt.toISOString(),
      certificateStatus: 'pending',
      envelopeStatus,
      replay: false,
    }
  },
  buildLog: async ({ result, input }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.recipient.sign', 'Sign agreement'),
      resourceKind: SIGNATURE_ENTITY_ID,
      resourceId: input.recipientId,
      tenantId: input.tenantId,
      organizationId: input.organizationId,
      snapshotAfter: result,
    }
  },
}

export type DeclineRecipientInput = {
  recipientId: string
  envelopeId: string
  tenantId: string
  organizationId: string
  reason?: string | null
}

const declineRecipientCommand: CommandHandler<DeclineRecipientInput, { status: 'declined'; replay: boolean }> = {
  id: 'agreements.recipient.decline',
  isUndoable: false,
  async execute(input, ctx) {
    const em = (ctx.container.resolve('em') as EntityManager)
    const scope: TrustedScope = { tenantId: input.tenantId, organizationId: input.organizationId }

    const recipient = await em.findOne(AgreementRecipient, {
      id: input.recipientId,
      envelopeId: input.envelopeId,
      ...scope,
    } as FilterQuery<AgreementRecipient>)
    if (!recipient) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (recipient.status === 'declined') return { status: 'declined', replay: true }
    if (recipient.status === 'signed') throw new CrudHttpError(409, { error: 'agreements.errors.already_signed' })

    const envelope = await em.findOne(AgreementEnvelope, { id: input.envelopeId, ...scope } as FilterQuery<AgreementEnvelope>)
    if (!envelope) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })

    recipient.status = 'declined'
    recipient.declineReason = input.reason ?? null
    await em.persist(recipient).flush()

    await writeAuditEvent(em, {
      tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
      recipientId: recipient.id, eventType: 'declined', actorType: 'recipient', actorRef: recipient.id,
      metadata: input.reason ? { hasReason: true } : null,
    })

    await emitAgreementsEvent('agreements.recipient.declined', {
      envelopeId: envelope.id,
      recipientId: recipient.id,
      createdByUserId: envelope.createdByUserId,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    })

    return { status: 'declined', replay: false }
  },
  buildLog: async ({ result, input }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.recipient.decline', 'Decline agreement'),
      resourceKind: 'agreements:agreement_recipient',
      resourceId: input.recipientId,
      tenantId: input.tenantId,
      organizationId: input.organizationId,
      snapshotAfter: result,
    }
  },
}

registerCommand(signRecipientCommand)
registerCommand(declineRecipientCommand)
