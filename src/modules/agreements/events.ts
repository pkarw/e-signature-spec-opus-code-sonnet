import { createModuleEvents } from '@open-mercato/shared/modules/events'

const events = [
  { id: 'agreements.agreement.created', label: 'Agreement Created', entity: 'agreement', category: 'crud' },
  { id: 'agreements.agreement.updated', label: 'Agreement Updated', entity: 'agreement', category: 'crud' },
  { id: 'agreements.agreement.deleted', label: 'Agreement Deleted', entity: 'agreement', category: 'crud' },
  { id: 'agreements.version.published', label: 'Agreement Version Published', entity: 'agreement_version', category: 'lifecycle' },
  { id: 'agreements.envelope.created', label: 'Agreement Envelope Created', entity: 'agreement_envelope', category: 'crud' },
  { id: 'agreements.envelope.sent', label: 'Agreement Envelope Sent', entity: 'agreement_envelope', category: 'lifecycle' },
  { id: 'agreements.envelope.voided', label: 'Agreement Envelope Voided', entity: 'agreement_envelope', category: 'lifecycle' },
  { id: 'agreements.recipient.signed', label: 'Agreement Recipient Signed', entity: 'agreement_recipient', category: 'lifecycle' },
  { id: 'agreements.recipient.declined', label: 'Agreement Recipient Declined', entity: 'agreement_recipient', category: 'lifecycle' },
  { id: 'agreements.envelope.completed', label: 'Agreement Envelope Completed', entity: 'agreement_envelope', category: 'lifecycle' },
  { id: 'agreements.certificate.generated', label: 'Agreement Certificate Generated', entity: 'agreement_signature', category: 'lifecycle' },
  { id: 'agreements.envelope.expired', label: 'Agreement Envelope Expired', entity: 'agreement_envelope', category: 'lifecycle' },
] as const

export const eventsConfig = createModuleEvents({
  moduleId: 'agreements',
  events,
})

export const emitAgreementsEvent = eventsConfig.emit

export type AgreementsEventId = typeof events[number]['id']

export default eventsConfig
