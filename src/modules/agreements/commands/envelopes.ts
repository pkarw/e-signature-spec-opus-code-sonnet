import { randomUUID } from 'node:crypto'
import type { CommandHandler } from '@open-mercato/shared/lib/commands'
import { registerCommand } from '@open-mercato/shared/lib/commands'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { assertOptimisticLock } from '@open-mercato/shared/lib/crud/optimistic-lock-command'
import { withAtomicFlush } from '@open-mercato/shared/lib/commands/flush'
import { resolveTranslations } from '@open-mercato/shared/lib/i18n/server'
import { sendEmail } from '@open-mercato/shared/lib/email/send'
import { toAbsoluteUrl } from '@open-mercato/shared/lib/url'
import { createLogger } from '@open-mercato/shared/lib/logger'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { Agreement, AgreementVersion, AgreementEnvelope, AgreementRecipient, AgreementAuditEvent } from '../data/entities'
import {
  envelopeCreateSchema,
  envelopeSendSchema,
  envelopeVoidSchema,
  envelopeResendSchema,
} from '../data/validators'
import { generateSigningToken, hashSigningToken, hashAccessCode } from '../lib/tokens'
import { computeAgreementContentHash } from '../lib/contentHash'
import { emitAgreementsEvent } from '../events'
import { ensureScope, requireActorUserId } from '../lib/scope'
import { SigningInviteEmail } from '../emails/SigningInviteEmail'

export const ENVELOPE_ENTITY_ID = 'agreements:agreement_envelope' as const
export const RECIPIENT_ENTITY_ID = 'agreements:agreement_recipient' as const

const logger = createLogger('agreements').child({ component: 'envelopes' })

const DAY_MS = 24 * 60 * 60 * 1000

export type CreatedRecipient = {
  id: string
  fullName: string
  email: string
  signingUrl: string
}

export type CreateEnvelopeResult = {
  envelope: AgreementEnvelope
  recipients: CreatedRecipient[]
}

async function writeAuditEvent(em: EntityManager, fields: {
  tenantId: string
  organizationId: string
  envelopeId: string
  recipientId?: string | null
  eventType: string
  actorType: 'staff' | 'recipient' | 'system'
  actorRef?: string | null
  metadata?: Record<string, unknown> | null
}): Promise<void> {
  const event = em.create(AgreementAuditEvent, {
    tenantId: fields.tenantId,
    organizationId: fields.organizationId,
    envelopeId: fields.envelopeId,
    recipientId: fields.recipientId ?? null,
    eventType: fields.eventType,
    actorType: fields.actorType,
    actorRef: fields.actorRef ?? null,
    ip: null,
    userAgent: null,
    metadata: fields.metadata ?? null,
    occurredAt: new Date(),
  })
  await em.persist(event).flush()
}

export function buildSigningEmailCopy(translate: (key: string, fallback: string) => string, agreementTitle: string) {
  return {
    preview: translate('agreements.email.invite.preview', 'You have a document to sign'),
    title: translate('agreements.email.invite.title', 'Please review and sign'),
    body: `${translate('agreements.email.invite.bodyPrefix', "You've been asked to sign")}: ${agreementTitle}`,
    cta: translate('agreements.email.invite.cta', 'Review and sign'),
    hint: translate('agreements.email.invite.hint', 'If you were not expecting this, you can safely ignore this email.'),
  }
}

/**
 * Creates the envelope and its recipients, minting one signing token per
 * recipient. The raw tokens exist only in this function's scope and in the
 * command result — never persisted (`token_hash` is what's stored) — so this
 * is the ONLY place a usable signing link can ever be produced from a fresh
 * token. See `commands/__tests__` note in `sendEnvelope`/`resendRecipient`
 * for why those rotate instead of reusing this one.
 */
const createEnvelopeCommand: CommandHandler<Record<string, unknown>, CreateEnvelopeResult> = {
  id: 'agreements.envelope.create',
  isUndoable: false,
  async execute(rawInput, ctx) {
    const parsed = envelopeCreateSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const userId = requireActorUserId(ctx)
    const em = (ctx.container.resolve('em') as EntityManager)

    const agreement = await em.findOne(Agreement, {
      id: parsed.agreementId,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      deletedAt: null,
    } as FilterQuery<Agreement>)
    if (!agreement) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (!agreement.currentVersionId) throw new CrudHttpError(400, { error: 'agreements.errors.version_not_published' })

    const currentVersion = await em.findOne(AgreementVersion, {
      id: agreement.currentVersionId,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    } as FilterQuery<AgreementVersion>)
    if (!currentVersion) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    // Defense in depth against DB-level tampering (outside the app's own
    // write path — the immutable version has no update command at all):
    // recompute the hash from the version's own stored fields and refuse
    // to bind a new envelope to content that no longer matches what was
    // published. See spec "Risks" -> content hash tamper detection.
    const recomputedHash = computeAgreementContentHash({
      title: currentVersion.titleSnapshot,
      bodyHtml: currentVersion.bodyHtml ?? null,
      sourcePdfSha256: currentVersion.sourcePdfSha256 ?? null,
    })
    if (recomputedHash !== currentVersion.contentHash) {
      logger.error('Version content hash mismatch — refusing to create envelope', {
        versionId: currentVersion.id,
        storedHash: currentVersion.contentHash,
        recomputedHash,
      })
      throw new CrudHttpError(409, { error: 'agreements.errors.content_tampered' })
    }

    const seenEmails = new Set<string>()
    for (const recipient of parsed.recipients) {
      const key = recipient.email.trim().toLowerCase()
      if (seenEmails.has(key)) throw new CrudHttpError(400, { error: 'agreements.errors.duplicate_recipient' })
      seenEmails.add(key)
    }

    const expiresAt = new Date(Date.now() + parsed.expiresInDays * DAY_MS)

    // Generated up front (rather than left to the column's DB default) so
    // recipient rows built below can reference it — `envelope.id` would
    // otherwise stay `undefined` until after the insert actually runs.
    const envelopeId = randomUUID()

    const envelope = em.create(AgreementEnvelope, {
      id: envelopeId,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      agreementId: agreement.id,
      versionId: agreement.currentVersionId,
      subject: parsed.subject ?? null,
      message: parsed.message ?? null,
      status: 'draft',
      expiresAt,
      accessCodeHash: parsed.accessCode ? hashAccessCode(parsed.accessCode) : null,
      completedAt: null,
      voidedAt: null,
      voidReason: null,
      createdByUserId: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const created: Array<{ entity: AgreementRecipient; rawToken: string }> = parsed.recipients.map((r) => {
      const rawToken = generateSigningToken()
      const entity = em.create(AgreementRecipient, {
        tenantId: scope.tenantId,
        organizationId: scope.organizationId,
        envelopeId,
        fullName: r.fullName,
        email: r.email,
        // `emailHash` is filled in by the encryption-on-write hook from `encryption.ts`.
        emailHash: '',
        customerId: r.customerId ?? null,
        role: 'signer',
        tokenHash: hashSigningToken(rawToken),
        status: 'pending',
        declineReason: null,
        lastSentAt: null,
        reminderCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      return { entity, rawToken }
    })

    await withAtomicFlush(em, [
      () => { em.persist(envelope) },
      () => { for (const c of created) em.persist(c.entity) },
    ], { transaction: true, label: 'agreements.envelope.create' })

    await writeAuditEvent(em, {
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      envelopeId: envelope.id,
      eventType: 'created',
      actorType: 'staff',
      actorRef: userId,
    })

    const recipients: CreatedRecipient[] = created.map((c) => ({
      id: c.entity.id,
      fullName: c.entity.fullName,
      email: c.entity.email,
      signingUrl: toAbsoluteUrl(ctx.request ?? new Request('http://localhost'), `/sign/${c.rawToken}`),
    }))

    await emitAgreementsEvent('agreements.envelope.created', {
      envelopeId: envelope.id,
      agreementId: agreement.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      recipientCount: recipients.length,
    })

    if (parsed.sendImmediately) {
      const { translate } = await resolveTranslations()
      const copy = buildSigningEmailCopy(translate, agreement.title)
      let anySent = false
      for (const c of created) {
        const signingUrl = toAbsoluteUrl(ctx.request ?? new Request('http://localhost'), `/sign/${c.rawToken}`)
        try {
          await sendEmail({ to: c.entity.email, subject: copy.title, react: SigningInviteEmail({ signingUrl, copy }) })
          c.entity.status = 'pending'
          c.entity.lastSentAt = new Date()
          anySent = true
          await writeAuditEvent(em, {
            tenantId: scope.tenantId,
            organizationId: scope.organizationId,
            envelopeId: envelope.id,
            recipientId: c.entity.id,
            eventType: 'sent',
            actorType: 'staff',
            actorRef: userId,
          })
        } catch (err) {
          logger.warn('Failed to send signing invitation', { err, recipientId: c.entity.id })
          c.entity.status = 'send_failed'
          await writeAuditEvent(em, {
            tenantId: scope.tenantId,
            organizationId: scope.organizationId,
            envelopeId: envelope.id,
            recipientId: c.entity.id,
            eventType: 'send_failed',
            actorType: 'system',
          })
        }
        await em.persist(c.entity).flush()
      }
      if (anySent) {
        envelope.status = 'sent'
        await em.persist(envelope).flush()
        await emitAgreementsEvent('agreements.envelope.sent', {
          envelopeId: envelope.id,
          agreementId: agreement.id,
          tenantId: scope.tenantId,
          organizationId: scope.organizationId,
        })
      }
    }

    return { envelope, recipients }
  },
  buildLog: async ({ result }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.envelope.create', 'Create envelope'),
      resourceKind: ENVELOPE_ENTITY_ID,
      resourceId: result.envelope.id,
      tenantId: result.envelope.tenantId,
      organizationId: result.envelope.organizationId,
    }
  },
}

/**
 * Sends the first invitation to every targeted recipient who has never been
 * emailed (`lastSentAt` is null). The token minted at creation was never
 * persisted in raw form, so there is nothing to "resend" as-is — this
 * mints a fresh token per recipient, which is the FIRST email that
 * recipient receives, not a rotation of one they already have. Re-emailing
 * someone who already received a link is `agreements.recipient.resend`,
 * a distinct, explicitly-labelled action so staff aren't surprised by a
 * silently-invalidated link.
 */
const sendEnvelopeCommand: CommandHandler<Record<string, unknown>, AgreementEnvelope> = {
  id: 'agreements.envelope.send',
  isUndoable: false,
  async execute(rawInput, ctx) {
    const parsed = envelopeSendSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const userId = requireActorUserId(ctx)
    const em = (ctx.container.resolve('em') as EntityManager)

    const envelope = await em.findOne(AgreementEnvelope, {
      id: parsed.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    } as FilterQuery<AgreementEnvelope>)
    if (!envelope) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (envelope.status === 'voided' || envelope.status === 'completed') {
      throw new CrudHttpError(409, { error: 'agreements.errors.not_sendable' })
    }

    const where: FilterQuery<AgreementRecipient> = {
      envelopeId: envelope.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      lastSentAt: null,
    } as FilterQuery<AgreementRecipient>
    if (parsed.recipientIds?.length) (where as Record<string, unknown>).id = { $in: parsed.recipientIds }

    const agreement = await em.findOne(Agreement, { id: envelope.agreementId } as FilterQuery<Agreement>)
    const targets = await em.find(AgreementRecipient, where)

    const { translate } = await resolveTranslations()
    const copy = buildSigningEmailCopy(translate, agreement?.title ?? '')
    let anySent = false
    for (const recipient of targets) {
      const rawToken = generateSigningToken()
      recipient.tokenHash = hashSigningToken(rawToken)
      const signingUrl = toAbsoluteUrl(ctx.request ?? new Request('http://localhost'), `/sign/${rawToken}`)
      try {
        await sendEmail({ to: recipient.email, subject: copy.title, react: SigningInviteEmail({ signingUrl, copy }) })
        recipient.lastSentAt = new Date()
        anySent = true
        await writeAuditEvent(em, {
          tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
          recipientId: recipient.id, eventType: 'sent', actorType: 'staff', actorRef: userId,
        })
      } catch (err) {
        logger.warn('Failed to send signing invitation', { err, recipientId: recipient.id })
        recipient.status = 'send_failed'
        await writeAuditEvent(em, {
          tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
          recipientId: recipient.id, eventType: 'send_failed', actorType: 'system',
        })
      }
      await em.persist(recipient).flush()
    }

    if (anySent && envelope.status === 'draft') {
      envelope.status = 'sent'
      await em.persist(envelope).flush()
    }

    if (anySent) {
      await emitAgreementsEvent('agreements.envelope.sent', {
        envelopeId: envelope.id,
        agreementId: envelope.agreementId,
        tenantId: scope.tenantId,
        organizationId: scope.organizationId,
      })
    }

    return envelope
  },
  buildLog: async ({ result }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.envelope.send', 'Send envelope'),
      resourceKind: ENVELOPE_ENTITY_ID,
      resourceId: result.id,
      tenantId: result.tenantId,
      organizationId: result.organizationId,
    }
  },
}

const resendRecipientCommand: CommandHandler<Record<string, unknown>, AgreementRecipient> = {
  id: 'agreements.recipient.resend',
  isUndoable: false,
  async execute(rawInput, ctx) {
    const parsed = envelopeResendSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const userId = requireActorUserId(ctx)
    const em = (ctx.container.resolve('em') as EntityManager)

    const envelope = await em.findOne(AgreementEnvelope, {
      id: parsed.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    } as FilterQuery<AgreementEnvelope>)
    if (!envelope) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })

    const recipient = await em.findOne(AgreementRecipient, {
      id: parsed.recipientId,
      envelopeId: envelope.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    } as FilterQuery<AgreementRecipient>)
    if (!recipient) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (recipient.status === 'signed' || recipient.status === 'declined') {
      throw new CrudHttpError(409, { error: 'agreements.errors.already_signed' })
    }

    const agreement = await em.findOne(Agreement, { id: envelope.agreementId } as FilterQuery<Agreement>)
    const { translate } = await resolveTranslations()
    const copy = buildSigningEmailCopy(translate, agreement?.title ?? '')

    const rawToken = generateSigningToken()
    recipient.tokenHash = hashSigningToken(rawToken)
    const signingUrl = toAbsoluteUrl(ctx.request ?? new Request('http://localhost'), `/sign/${rawToken}`)

    try {
      await sendEmail({ to: recipient.email, subject: copy.title, react: SigningInviteEmail({ signingUrl, copy }) })
      recipient.status = recipient.status === 'send_failed' ? 'pending' : recipient.status
      recipient.lastSentAt = new Date()
      await writeAuditEvent(em, {
        tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
        recipientId: recipient.id, eventType: 'sent', actorType: 'staff', actorRef: userId,
      })
    } catch (err) {
      logger.warn('Failed to resend signing invitation', { err, recipientId: recipient.id })
      recipient.status = 'send_failed'
      await writeAuditEvent(em, {
        tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
        recipientId: recipient.id, eventType: 'send_failed', actorType: 'system',
      })
      await em.persist(recipient).flush()
      throw new CrudHttpError(502, { error: 'agreements.errors.send_failed' })
    }

    await em.persist(recipient).flush()
    return recipient
  },
  buildLog: async ({ result }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.recipient.resend', 'Resend signing invitation'),
      resourceKind: RECIPIENT_ENTITY_ID,
      resourceId: result.id,
      tenantId: result.tenantId,
      organizationId: result.organizationId,
    }
  },
}

const voidEnvelopeCommand: CommandHandler<Record<string, unknown>, AgreementEnvelope> = {
  id: 'agreements.envelope.void',
  isUndoable: false,
  async execute(rawInput, ctx) {
    const parsed = envelopeVoidSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const userId = requireActorUserId(ctx)
    const em = (ctx.container.resolve('em') as EntityManager)

    const envelope = await em.findOne(AgreementEnvelope, {
      id: parsed.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    } as FilterQuery<AgreementEnvelope>)
    if (!envelope) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (envelope.status === 'completed') throw new CrudHttpError(409, { error: 'agreements.errors.envelope_completed' })

    assertOptimisticLock({
      resourceKind: ENVELOPE_ENTITY_ID,
      resourceId: parsed.id,
      expected: parsed.expected_updated_at,
      current: envelope.updatedAt,
    })

    envelope.status = 'voided'
    envelope.voidedAt = new Date()
    envelope.voidReason = parsed.reason
    await em.persist(envelope).flush()

    await writeAuditEvent(em, {
      tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
      eventType: 'voided', actorType: 'staff', actorRef: userId, metadata: { reason: parsed.reason },
    })

    await emitAgreementsEvent('agreements.envelope.voided', {
      envelopeId: envelope.id,
      agreementId: envelope.agreementId,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    })

    return envelope
  },
  buildLog: async ({ result }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.envelope.void', 'Void envelope'),
      resourceKind: ENVELOPE_ENTITY_ID,
      resourceId: result.id,
      tenantId: result.tenantId,
      organizationId: result.organizationId,
    }
  },
}

registerCommand(createEnvelopeCommand)
registerCommand(sendEnvelopeCommand)
registerCommand(resendRecipientCommand)
registerCommand(voidEnvelopeCommand)
