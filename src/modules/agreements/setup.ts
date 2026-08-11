import type { ModuleSetupConfig } from '@open-mercato/shared/modules/setup'
import { createHash } from 'node:crypto'
import { AGREEMENTS_REMINDER_QUEUE } from './workers/reminder.worker'
import { AGREEMENTS_EXPIRY_QUEUE } from './workers/expiry.worker'

function stableUuidFromString(input: string): string {
  const bytes = createHash('sha256').update(input).digest().subarray(0, 16)
  bytes[6] = (bytes[6] & 0x0f) | 0x50
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Buffer.from(bytes).toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

type SchedulerServiceLike = {
  register: (registration: {
    id: string
    name: string
    description?: string
    scopeType: 'organization'
    organizationId: string
    tenantId: string
    scheduleType: 'cron' | 'interval'
    scheduleValue: string
    timezone?: string
    targetType: 'queue'
    targetQueue: string
    targetPayload?: Record<string, unknown>
    sourceType: 'module'
    sourceModule: string
    isEnabled?: boolean
  }) => Promise<void>
}

export const setup: ModuleSetupConfig = {
  defaultRoleFeatures: {
    superadmin: ['agreements.*'],
    admin: ['agreements.*'],
    employee: ['agreements.view'],
  },

  async seedDefaults(ctx) {
    const cradle = ctx.container as { hasRegistration?: (name: string) => boolean }
    if (typeof cradle.hasRegistration !== 'function' || !cradle.hasRegistration('schedulerService')) return

    const schedulerService = ctx.container.resolve('schedulerService') as SchedulerServiceLike

    await schedulerService.register({
      id: stableUuidFromString(`agreements:reminders:${ctx.tenantId}:${ctx.organizationId}`),
      name: 'Agreements signing reminders',
      description: 'Reminds unsigned recipients on envelopes expiring within 7 days.',
      scopeType: 'organization',
      organizationId: ctx.organizationId,
      tenantId: ctx.tenantId,
      scheduleType: 'cron',
      scheduleValue: '0 8 * * *',
      timezone: 'UTC',
      targetType: 'queue',
      targetQueue: AGREEMENTS_REMINDER_QUEUE,
      sourceType: 'module',
      sourceModule: 'agreements',
      isEnabled: true,
    })

    await schedulerService.register({
      id: stableUuidFromString(`agreements:expiry:${ctx.tenantId}:${ctx.organizationId}`),
      name: 'Agreements envelope expiry',
      description: 'Moves overdue envelopes and their unsigned recipients to expired.',
      scopeType: 'organization',
      organizationId: ctx.organizationId,
      tenantId: ctx.tenantId,
      scheduleType: 'interval',
      scheduleValue: '60m',
      timezone: 'UTC',
      targetType: 'queue',
      targetQueue: AGREEMENTS_EXPIRY_QUEUE,
      sourceType: 'module',
      sourceModule: 'agreements',
      isEnabled: true,
    })
  },
}

export default setup
