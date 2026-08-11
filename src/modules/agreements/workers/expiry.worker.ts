import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import type { JobContext, QueuedJob, WorkerMeta } from '@open-mercato/queue'
import type { CommandBus } from '@open-mercato/shared/lib/commands/command-bus'
import type { CommandRuntimeContext } from '@open-mercato/shared/lib/commands/types'
import { createLogger } from '@open-mercato/shared/lib/logger'
import { AgreementEnvelope } from '../data/entities'

const logger = createLogger('agreements').child({ component: 'expiry-worker' })

export const AGREEMENTS_EXPIRY_QUEUE = 'agreements-expiry'

export type AgreementsExpiryJob = {
  batchSize?: number
  tenantId: string
  organizationId: string
}

export const metadata: WorkerMeta = {
  queue: AGREEMENTS_EXPIRY_QUEUE,
  id: 'agreements:expiry',
  concurrency: 1,
}

type HandlerContext = JobContext & { resolve: <T = unknown>(name: string) => T }

/**
 * Hourly sweep (scheduler target registered in `setup.ts`). Moves envelopes
 * past their `expiresAt` — plus their still-unsigned recipients — to
 * `expired` via `agreements.envelope.expire`, one command dispatch per
 * envelope so a single failure never blocks the rest of the batch.
 */
export default async function handle(job: QueuedJob<AgreementsExpiryJob>, ctx: HandlerContext): Promise<void> {
  if (!job.payload?.tenantId || !job.payload?.organizationId) {
    throw new Error('[internal] tenantId and organizationId are required in AgreementsExpiryJob')
  }
  const { tenantId, organizationId } = job.payload
  const batchSize = job.payload.batchSize ?? 100

  const em = (ctx.resolve('em') as EntityManager).fork()
  const commandBus = ctx.resolve('commandBus') as CommandBus

  const overdue = await em.find(AgreementEnvelope, {
    tenantId,
    organizationId,
    status: { $in: ['draft', 'sent', 'partially_signed'] },
    expiresAt: { $lt: new Date() },
  } as FilterQuery<AgreementEnvelope>, { limit: batchSize, orderBy: { expiresAt: 'ASC' } })

  for (const envelope of overdue) {
    try {
      const commandCtx: CommandRuntimeContext = {
        container: { resolve: ctx.resolve } as unknown as CommandRuntimeContext['container'],
        auth: null,
        organizationScope: null,
        selectedOrganizationId: envelope.organizationId,
        organizationIds: [envelope.organizationId],
      }
      await commandBus.execute('agreements.envelope.expire', {
        input: { envelopeId: envelope.id, tenantId: envelope.tenantId, organizationId: envelope.organizationId },
        ctx: commandCtx,
      })
    } catch (error) {
      logger.error('Failed to expire envelope', { envelopeId: envelope.id, err: error })
    }
  }
}
