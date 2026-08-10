import { resolveNotificationService } from '@open-mercato/core/modules/notifications/lib/notificationService'
import { buildNotificationFromType } from '@open-mercato/core/modules/notifications/lib/notificationBuilder'
import { createLogger } from '@open-mercato/shared/lib/logger'
import { notificationTypes } from '../notifications'

const logger = createLogger('agreements')

export const metadata = {
  event: 'agreements.recipient.declined',
  persistent: true,
  id: 'agreements:recipient-declined-notification',
}

type RecipientDeclinedPayload = {
  envelopeId: string
  recipientId: string
  createdByUserId?: string | null
  tenantId: string
  organizationId: string
}

type ResolverContext = {
  resolve: <T = unknown>(name: string) => T
}

export default async function handle(payload: RecipientDeclinedPayload, ctx: ResolverContext) {
  if (!payload.createdByUserId || !payload.tenantId) return

  try {
    const notificationService = resolveNotificationService(ctx)
    const typeDef = notificationTypes.find((t) => t.type === 'agreements.recipient.declined')
    if (!typeDef) return

    const notificationInput = buildNotificationFromType(typeDef, {
      recipientUserId: payload.createdByUserId,
      sourceEntityType: 'agreements:agreement_envelope',
      sourceEntityId: payload.envelopeId,
      linkHref: `/backend/agreements/envelopes/${payload.envelopeId}`,
    })

    await notificationService.create(notificationInput, {
      tenantId: payload.tenantId,
      organizationId: payload.organizationId ?? null,
    })
  } catch (err) {
    logger.error('Failed to create notification', { component: 'recipient-declined-notification', err })
  }
}
