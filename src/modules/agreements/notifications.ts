import type { NotificationTypeDefinition } from '@open-mercato/shared/modules/notifications/types'

export const notificationTypes: NotificationTypeDefinition[] = [
  {
    type: 'agreements.envelope.completed',
    module: 'agreements',
    titleKey: 'agreements.notifications.envelopeCompleted.title',
    bodyKey: 'agreements.notifications.envelopeCompleted.body',
    icon: 'file-check',
    severity: 'success',
    actions: [
      { id: 'dismiss', labelKey: 'notifications.actions.dismiss', variant: 'ghost' },
    ],
  },
  {
    type: 'agreements.recipient.declined',
    module: 'agreements',
    titleKey: 'agreements.notifications.recipientDeclined.title',
    bodyKey: 'agreements.notifications.recipientDeclined.body',
    icon: 'file-x',
    severity: 'warning',
    actions: [
      { id: 'dismiss', labelKey: 'notifications.actions.dismiss', variant: 'ghost' },
    ],
  },
  {
    type: 'agreements.envelope.expired',
    module: 'agreements',
    titleKey: 'agreements.notifications.envelopeExpired.title',
    bodyKey: 'agreements.notifications.envelopeExpired.body',
    icon: 'clock-alert',
    severity: 'warning',
    actions: [
      { id: 'dismiss', labelKey: 'notifications.actions.dismiss', variant: 'ghost' },
    ],
  },
]

export default notificationTypes
