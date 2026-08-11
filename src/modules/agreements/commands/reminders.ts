import type { CommandHandler } from '@open-mercato/shared/lib/commands'
import { registerCommand } from '@open-mercato/shared/lib/commands'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { resolveTranslations } from '@open-mercato/shared/lib/i18n/server'
import { sendEmail } from '@open-mercato/shared/lib/email/send'
import { toAbsoluteUrl } from '@open-mercato/shared/lib/url'
import { createLogger } from '@open-mercato/shared/lib/logger'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { Agreement, AgreementEnvelope, AgreementRecipient, AgreementAuditEvent } from '../data/entities'
import { generateSigningToken, hashSigningToken } from '../lib/tokens'
import { buildSigningEmailCopy } from './envelopes'
import { SigningInviteEmail } from '../emails/SigningInviteEmail'

const logger = createLogger('agreements').child({ component: 'reminders' })

export const REMINDER_LIMIT = 3

export type RemindRecipientInput = {
  envelopeId: string
  recipientId: string
  tenantId: string
  organizationId: string
}

async function writeAuditEvent(em: EntityManager, fields: {
  tenantId: string
  organizationId: string
  envelopeId: string
  recipientId?: string | null
  eventType: string
  actorType: 'staff' | 'recipient' | 'system'
}): Promise<void> {
  const event = em.create(AgreementAuditEvent, {
    tenantId: fields.tenantId,
    organizationId: fields.organizationId,
    envelopeId: fields.envelopeId,
    recipientId: fields.recipientId ?? null,
    eventType: fields.eventType,
    actorType: fields.actorType,
    actorRef: null,
    ip: null,
    userAgent: null,
    metadata: null,
    occurredAt: new Date(),
  })
  await em.persist(event).flush()
}

/**
 * The write half of the scheduled reminder sweep (`workers/reminder.worker.ts`).
 * Trusted input, exactly like the Phase 3 sign/decline commands: the worker
 * resolves scope from its own scoped job payload, never from a staff
 * `ctx.auth` (there isn't one — this runs unattended). Distinct from
 * `agreements.recipient.resend` (a staff-initiated, uncapped action) so the
 * automated reminder cap (`REMINDER_LIMIT`) only ever governs this path.
 */
const remindRecipientCommand: CommandHandler<RemindRecipientInput, AgreementRecipient> = {
  id: 'agreements.recipient.remind',
  isUndoable: false,
  async execute(input, ctx) {
    const em = (ctx.container.resolve('em') as EntityManager)
    const scope = { tenantId: input.tenantId, organizationId: input.organizationId }

    const envelope = await em.findOne(AgreementEnvelope, { id: input.envelopeId, ...scope } as FilterQuery<AgreementEnvelope>)
    if (!envelope) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (envelope.status !== 'sent' && envelope.status !== 'partially_signed') {
      throw new CrudHttpError(409, { error: 'agreements.errors.not_remindable' })
    }

    const recipient = await em.findOne(AgreementRecipient, {
      id: input.recipientId,
      envelopeId: input.envelopeId,
      ...scope,
    } as FilterQuery<AgreementRecipient>)
    if (!recipient) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (recipient.status !== 'pending' && recipient.status !== 'opened' && recipient.status !== 'viewed') {
      throw new CrudHttpError(409, { error: 'agreements.errors.not_remindable' })
    }
    if (recipient.reminderCount >= REMINDER_LIMIT) {
      throw new CrudHttpError(409, { error: 'agreements.errors.reminder_limit_reached' })
    }

    const agreement = await em.findOne(Agreement, { id: envelope.agreementId } as FilterQuery<Agreement>)
    const { translate } = await resolveTranslations()
    const copy = buildSigningEmailCopy(translate, agreement?.title ?? '')
    const reminderCopy = {
      ...copy,
      title: translate('agreements.email.reminder.title', 'Reminder: {{title}}', { title: copy.title }),
    }

    const rawToken = generateSigningToken()
    recipient.tokenHash = hashSigningToken(rawToken)
    const signingUrl = toAbsoluteUrl(ctx.request ?? new Request('http://localhost'), `/sign/${rawToken}`)

    try {
      await sendEmail({ to: recipient.email, subject: reminderCopy.title, react: SigningInviteEmail({ signingUrl, copy: reminderCopy }) })
      recipient.lastSentAt = new Date()
      recipient.reminderCount += 1
      await writeAuditEvent(em, {
        tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
        recipientId: recipient.id, eventType: 'reminded', actorType: 'system',
      })
    } catch (err) {
      logger.warn('Failed to send reminder', { err, recipientId: recipient.id })
      recipient.status = 'send_failed'
      await writeAuditEvent(em, {
        tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id,
        recipientId: recipient.id, eventType: 'send_failed', actorType: 'system',
      })
    }

    await em.persist(recipient).flush()
    return recipient
  },
  buildLog: async ({ result }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.recipient.remind', 'Send reminder'),
      resourceKind: 'agreements:agreement_recipient',
      resourceId: result.id,
      tenantId: result.tenantId,
      organizationId: result.organizationId,
    }
  },
}

registerCommand(remindRecipientCommand)
