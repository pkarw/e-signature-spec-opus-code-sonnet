import { createModuleEvents } from '@open-mercato/shared/modules/events'

const events = [
  { id: 'agreements.agreement.created', label: 'Agreement Created', entity: 'agreement', category: 'crud' },
  { id: 'agreements.agreement.updated', label: 'Agreement Updated', entity: 'agreement', category: 'crud' },
  { id: 'agreements.agreement.deleted', label: 'Agreement Deleted', entity: 'agreement', category: 'crud' },
  { id: 'agreements.version.published', label: 'Agreement Version Published', entity: 'agreement_version', category: 'lifecycle' },
  { id: 'agreements.envelope.created', label: 'Agreement Envelope Created', entity: 'agreement_envelope', category: 'crud' },
  { id: 'agreements.envelope.sent', label: 'Agreement Envelope Sent', entity: 'agreement_envelope', category: 'lifecycle' },
  { id: 'agreements.envelope.voided', label: 'Agreement Envelope Voided', entity: 'agreement_envelope', category: 'lifecycle' },
] as const

export const eventsConfig = createModuleEvents({
  moduleId: 'agreements',
  events,
})

export const emitAgreementsEvent = eventsConfig.emit

export type AgreementsEventId = typeof events[number]['id']

export default eventsConfig
