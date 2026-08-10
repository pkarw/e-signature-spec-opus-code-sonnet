import { createModuleEvents } from '@open-mercato/shared/modules/events'

const events = [
  { id: 'agreements.agreement.created', label: 'Agreement Created', entity: 'agreement', category: 'crud' },
  { id: 'agreements.agreement.updated', label: 'Agreement Updated', entity: 'agreement', category: 'crud' },
  { id: 'agreements.agreement.deleted', label: 'Agreement Deleted', entity: 'agreement', category: 'crud' },
  { id: 'agreements.version.published', label: 'Agreement Version Published', entity: 'agreement_version', category: 'lifecycle' },
] as const

export const eventsConfig = createModuleEvents({
  moduleId: 'agreements',
  events,
})

export const emitAgreementsEvent = eventsConfig.emit

export type AgreementsEventId = typeof events[number]['id']

export default eventsConfig
