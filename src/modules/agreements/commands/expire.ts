import type { CommandHandler } from '@open-mercato/shared/lib/commands'
import { registerCommand } from '@open-mercato/shared/lib/commands'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { withAtomicFlush } from '@open-mercato/shared/lib/commands/flush'
import { resolveTranslations } from '@open-mercato/shared/lib/i18n/server'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { AgreementEnvelope, AgreementRecipient, AgreementAuditEvent } from '../data/entities'
import { emitAgreementsEvent } from '../events'

export type ExpireEnvelopeInput = {
  envelopeId: string
  tenantId: string
  organizationId: string
}

export type ExpireEnvelopeResult = {
  status: 'expired'
  alreadyExpired: boolean
}

async function writeAuditEvent(em: EntityManager, fields: {
  tenantId: string
  organizationId: string
  envelopeId: string
  eventType: string
}): Promise<void> {
  const event = em.create(AgreementAuditEvent, {
    tenantId: fields.tenantId,
    organizationId: fields.organizationId,
    envelopeId: fields.envelopeId,
    recipientId: null,
    eventType: fields.eventType,
    actorType: 'system',
    actorRef: null,
    ip: null,
    userAgent: null,
    metadata: null,
    occurredAt: new Date(),
  })
  await em.persist(event).flush()
}

/**
 * The write half of the scheduled expiry sweep (`workers/expiry.worker.ts`).
 * Public reads already enforce expiry at read time
 * (`resolveRecipientByToken` rejects a token once `expiresAt` has passed) —
 * this command only materializes that into `status: 'expired'` on the
 * envelope and its still-unsigned recipients, so staff-facing surfaces
 * (list/detail, ACL-gated) show accurate state without needing their own
 * expiry-aware date comparison. Idempotent: re-running the sweep against an
 * already-expired envelope (a retry, or two overlapping sweep runs) is a
 * no-op, not an error.
 */
const expireEnvelopeCommand: CommandHandler<ExpireEnvelopeInput, ExpireEnvelopeResult> = {
  id: 'agreements.envelope.expire',
  isUndoable: false,
  async execute(input, ctx) {
    const em = (ctx.container.resolve('em') as EntityManager)
    const scope = { tenantId: input.tenantId, organizationId: input.organizationId }

    const envelope = await em.findOne(AgreementEnvelope, { id: input.envelopeId, ...scope } as FilterQuery<AgreementEnvelope>)
    if (!envelope) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (envelope.status === 'expired') return { status: 'expired', alreadyExpired: true }
    if (envelope.status === 'completed' || envelope.status === 'voided') {
      // Already terminal via a different, legitimate path — the sweep
      // simply has nothing to do here (not an error: this is exactly the
      // idempotent-replay shape a retried/overlapping sweep run needs).
      return { status: 'expired', alreadyExpired: true }
    }
    if (envelope.expiresAt.getTime() >= Date.now()) {
      throw new CrudHttpError(409, { error: 'agreements.errors.not_expired' })
    }

    const recipients = await em.find(AgreementRecipient, { envelopeId: envelope.id, ...scope } as FilterQuery<AgreementRecipient>)
    const unsigned = recipients.filter((r) => r.status !== 'signed' && r.status !== 'declined')

    await withAtomicFlush(em, [
      () => { envelope.status = 'expired' },
      () => { for (const r of unsigned) r.status = 'expired' },
    ], { transaction: true, label: 'agreements.envelope.expire' })

    await writeAuditEvent(em, {
      tenantId: scope.tenantId, organizationId: scope.organizationId, envelopeId: envelope.id, eventType: 'expired',
    })

    await emitAgreementsEvent('agreements.envelope.expired', {
      envelopeId: envelope.id,
      agreementId: envelope.agreementId,
      createdByUserId: envelope.createdByUserId,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    })

    return { status: 'expired', alreadyExpired: false }
  },
  buildLog: async ({ result, input }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.envelope.expire', 'Expire envelope'),
      resourceKind: 'agreements:agreement_envelope',
      resourceId: input.envelopeId,
      tenantId: input.tenantId,
      organizationId: input.organizationId,
      snapshotAfter: result,
    }
  },
}

registerCommand(expireEnvelopeCommand)
