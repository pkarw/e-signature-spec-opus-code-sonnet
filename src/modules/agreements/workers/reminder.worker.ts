import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import type { JobContext, QueuedJob, WorkerMeta } from '@open-mercato/queue'
import type { CommandBus } from '@open-mercato/shared/lib/commands/command-bus'
import type { CommandRuntimeContext } from '@open-mercato/shared/lib/commands/types'
import { createLogger } from '@open-mercato/shared/lib/logger'
import { AgreementEnvelope, AgreementRecipient } from '../data/entities'
import { REMINDER_LIMIT } from '../commands/reminders'

const logger = createLogger('agreements').child({ component: 'reminder-worker' })

export const AGREEMENTS_REMINDER_QUEUE = 'agreements-reminders'

const REMIND_WINDOW_MS = 7 * 24 * 60 * 60 * 1000 // envelopes expiring within 7 days
const REMIND_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000 // at most once every 3 days per recipient

export type AgreementsReminderJob = {
  batchSize?: number
  tenantId: string
  organizationId: string
}

export const metadata: WorkerMeta = {
  queue: AGREEMENTS_REMINDER_QUEUE,
  id: 'agreements:reminders',
  concurrency: 1,
}

type HandlerContext = JobContext & { resolve: <T = unknown>(name: string) => T }

/**
 * Daily sweep (scheduler target registered in `setup.ts`). Finds envelopes
 * expiring within the next 7 days that still have unsigned recipients due
 * for a reminder, and dispatches `agreements.recipient.remind` once per
 * recipient — capped at `REMINDER_LIMIT` and at most once every 3 days,
 * both enforced by this query so a re-run of the sweep the same day is a
 * no-op (nothing newly eligible), not a duplicate send.
 */
export default async function handle(job: QueuedJob<AgreementsReminderJob>, ctx: HandlerContext): Promise<void> {
  if (!job.payload?.tenantId || !job.payload?.organizationId) {
    throw new Error('[internal] tenantId and organizationId are required in AgreementsReminderJob')
  }
  const { tenantId, organizationId } = job.payload
  const batchSize = job.payload.batchSize ?? 100

  const em = (ctx.resolve('em') as EntityManager).fork()
  const commandBus = ctx.resolve('commandBus') as CommandBus

  const now = new Date()
  const expiringSoon = new Date(now.getTime() + REMIND_WINDOW_MS)

  const eligibleEnvelopes = await em.find(AgreementEnvelope, {
    tenantId,
    organizationId,
    status: { $in: ['sent', 'partially_signed'] },
    expiresAt: { $gt: now, $lte: expiringSoon },
  } as FilterQuery<AgreementEnvelope>, { limit: batchSize })
  if (!eligibleEnvelopes.length) return
  const envelopeIds = eligibleEnvelopes.map((e) => e.id)

  const cooldownCutoff = new Date(now.getTime() - REMIND_COOLDOWN_MS)
  const recipients = await em.find(AgreementRecipient, {
    tenantId,
    organizationId,
    envelopeId: { $in: envelopeIds },
    status: { $in: ['pending', 'opened', 'viewed'] },
    reminderCount: { $lt: REMINDER_LIMIT },
    $or: [{ lastSentAt: null }, { lastSentAt: { $lte: cooldownCutoff } }],
  } as FilterQuery<AgreementRecipient>, { limit: batchSize })

  for (const recipient of recipients) {
    try {
      const commandCtx: CommandRuntimeContext = {
        container: { resolve: ctx.resolve } as unknown as CommandRuntimeContext['container'],
        auth: null,
        organizationScope: null,
        selectedOrganizationId: recipient.organizationId,
        organizationIds: [recipient.organizationId],
      }
      await commandBus.execute('agreements.recipient.remind', {
        input: {
          envelopeId: recipient.envelopeId,
          recipientId: recipient.id,
          tenantId: recipient.tenantId,
          organizationId: recipient.organizationId,
        },
        ctx: commandCtx,
      })
    } catch (error) {
      logger.error('Failed to send reminder', { recipientId: recipient.id, err: error })
    }
  }
}
