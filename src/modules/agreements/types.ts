// Shared UI/API types for the Agreements module

export type AgreementStatus = 'draft' | 'published' | 'archived'

// Item shape returned by the agreements list API (via CRUD factory transform)
export type AgreementListItem = {
  id: string
  title: string
  description: string | null
  status: AgreementStatus
  bodyHtml: string | null
  currentVersionId: string | null
  tenant_id?: string | null
  organization_id?: string | null
  // Optimistic-lock version token. `CrudForm` auto-derives the expected-version
  // header from `initialValues.updatedAt`; list-row mutations build it directly.
  updatedAt?: string | null
}

export type AgreementPublishResponse = {
  versionId: string
  versionNumber: number
  contentHash: string
}

export type EnvelopeStatus = 'draft' | 'sent' | 'partially_signed' | 'completed' | 'declined' | 'voided' | 'expired'

export type EnvelopeListItem = {
  id: string
  agreementId: string
  versionId: string
  subject: string | null
  status: EnvelopeStatus
  expiresAt: string | null
  completedAt: string | null
  voidedAt: string | null
  voidReason: string | null
  updatedAt: string | null
}

export type RecipientStatus = 'pending' | 'opened' | 'viewed' | 'signed' | 'declined' | 'expired' | 'send_failed'

export type RecipientItem = {
  id: string
  fullName: string
  email: string
  status: RecipientStatus
  lastSentAt: string | null
  reminderCount: number
  updatedAt: string | null
}

export type AuditEventItem = {
  id: string
  recipientId: string | null
  eventType: string
  actorType: string
  actorRef: string | null
  ip: string | null
  occurredAt: string
}

export type SignatureItem = {
  id: string
  recipientId: string
  signatureMethod: 'typed' | 'drawn'
  typedName: string | null
  signatureImageAttachmentId: string | null
  signedDocumentHash: string
  consentTextVersion: string
  consentedAt: string
  signedAt: string
  signerIp: string
  signerUserAgent: string
  certificateAttachmentId: string | null
}

export type PublicSigningDocument = {
  title: string
  bodyHtml: string | null
  hasSourcePdf: boolean
  contentHash: string
  consentText: string
  consentTextVersion: string
  recipientName: string
  status: string
  expiresAt: string
  requiresAccessCode: boolean
}

export type EnvelopeCreateResponse = {
  envelope: { id: string; agreementId: string; versionId: string; status: string; expiresAt: string | null }
  recipients: Array<{ id: string; fullName: string; email: string }>
  signingLinks: Array<{ recipientId: string; url: string }>
}
