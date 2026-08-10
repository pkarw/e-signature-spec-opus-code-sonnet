import { Entity, PrimaryKey, Property, Index, Unique, Check } from '@mikro-orm/decorators/legacy'

/**
 * Mutable authoring record. Content lives in `AgreementVersion` snapshots —
 * this row is the draft workspace plus pointer to the currently published one.
 */
@Entity({ tableName: 'agreements' })
@Index({ name: 'agreements_tenant_org_status_idx', properties: ['tenantId', 'organizationId', 'status'] })
export class Agreement {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string

  @Property({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string

  @Property({ name: 'organization_id', type: 'uuid' })
  organizationId!: string

  @Property({ type: 'text' })
  title!: string

  @Property({ type: 'text', nullable: true })
  description?: string | null

  /** 'draft' | 'published' | 'archived' */
  @Property({ type: 'text', default: 'draft' })
  status: string = 'draft'

  /** Draft body, sanitized on every write. Snapshotted into a version on publish. */
  @Property({ name: 'body_html', type: 'text', nullable: true })
  bodyHtml?: string | null

  @Property({ name: 'current_version_id', type: 'uuid', nullable: true })
  currentVersionId?: string | null

  @Property({ name: 'created_by_user_id', type: 'uuid' })
  createdByUserId!: string

  @Property({ name: 'created_at', type: Date, onCreate: () => new Date() })
  createdAt: Date = new Date()

  @Property({ name: 'updated_at', type: Date, onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  @Property({ name: 'deleted_at', type: Date, nullable: true })
  deletedAt?: Date | null
}

/**
 * Immutable, append-only snapshot frozen at publish time. No update or delete
 * command exists for this entity anywhere in the module — see
 * `commands/versions.ts` and `.ai/specs/2026-08-10-agreements-e-signature.md`
 * ("Data Models" -> AgreementVersion). A signature (added in a later phase)
 * binds to one version forever, so editing history here would invalidate
 * evidence already collected against it.
 */
@Entity({ tableName: 'agreement_versions' })
@Index({
  name: 'agreement_versions_tenant_org_agreement_idx',
  properties: ['tenantId', 'organizationId', 'agreementId'],
})
@Unique({
  name: 'agreement_versions_agreement_version_number_unique',
  properties: ['agreementId', 'versionNumber'],
})
export class AgreementVersion {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string

  @Property({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string

  @Property({ name: 'organization_id', type: 'uuid' })
  organizationId!: string

  @Property({ name: 'agreement_id', type: 'uuid' })
  agreementId!: string

  @Property({ name: 'version_number', type: 'integer' })
  versionNumber!: number

  @Property({ name: 'title_snapshot', type: 'text' })
  titleSnapshot!: string

  @Property({ name: 'body_html', type: 'text', nullable: true })
  bodyHtml?: string | null

  @Property({ name: 'source_attachment_id', type: 'uuid', nullable: true })
  sourceAttachmentId?: string | null

  @Property({ name: 'source_pdf_sha256', type: 'text', nullable: true })
  sourcePdfSha256?: string | null

  /** `SHA-256(JSON.stringify({ title, bodyHtml, sourcePdfSha256 }))`; see `lib/contentHash.ts`. */
  @Property({ name: 'content_hash', type: 'text' })
  contentHash!: string

  @Property({ name: 'consent_text_version', type: 'text' })
  consentTextVersion!: string

  @Property({ name: 'published_at', type: Date, onCreate: () => new Date() })
  publishedAt: Date = new Date()

  @Property({ name: 'published_by_user_id', type: 'uuid' })
  publishedByUserId!: string
}

/**
 * One send of one published version to one or more recipients. Owns the
 * aggregate completion status; see `commands/envelopes.ts`.
 */
@Entity({ tableName: 'agreement_envelopes' })
@Index({
  name: 'agreement_envelopes_tenant_org_status_idx',
  properties: ['tenantId', 'organizationId', 'status'],
})
@Index({
  name: 'agreement_envelopes_status_expires_idx',
  properties: ['status', 'expiresAt'],
})
export class AgreementEnvelope {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string

  @Property({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string

  @Property({ name: 'organization_id', type: 'uuid' })
  organizationId!: string

  @Property({ name: 'agreement_id', type: 'uuid' })
  agreementId!: string

  @Property({ name: 'version_id', type: 'uuid' })
  versionId!: string

  @Property({ type: 'text', nullable: true })
  subject?: string | null

  @Property({ type: 'text', nullable: true })
  message?: string | null

  /** 'draft' | 'sent' | 'partially_signed' | 'completed' | 'declined' | 'voided' | 'expired' */
  @Property({ type: 'text', default: 'draft' })
  status: string = 'draft'

  @Property({ name: 'expires_at', type: Date })
  expiresAt!: Date

  /** Shared per-envelope access code, hashed. Never returned by any API. */
  @Property({ name: 'access_code_hash', type: 'text', nullable: true })
  accessCodeHash?: string | null

  @Property({ name: 'completed_at', type: Date, nullable: true })
  completedAt?: Date | null

  @Property({ name: 'voided_at', type: Date, nullable: true })
  voidedAt?: Date | null

  @Property({ name: 'void_reason', type: 'text', nullable: true })
  voidReason?: string | null

  @Property({ name: 'created_by_user_id', type: 'uuid' })
  createdByUserId!: string

  @Property({ name: 'created_at', type: Date, onCreate: () => new Date() })
  createdAt: Date = new Date()

  @Property({ name: 'updated_at', type: Date, onUpdate: () => new Date() })
  updatedAt: Date = new Date()
}

/**
 * One named signer on one envelope, holding exactly one signing token.
 * `fullName`/`email`/`declineReason` are encrypted at rest — see `encryption.ts`.
 */
@Entity({ tableName: 'agreement_recipients' })
@Index({
  name: 'agreement_recipients_tenant_org_envelope_idx',
  properties: ['tenantId', 'organizationId', 'envelopeId'],
})
@Unique({
  name: 'agreement_recipients_envelope_email_hash_unique',
  properties: ['envelopeId', 'emailHash'],
})
@Unique({
  name: 'agreement_recipients_token_hash_unique',
  properties: ['tokenHash'],
})
export class AgreementRecipient {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string

  @Property({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string

  @Property({ name: 'organization_id', type: 'uuid' })
  organizationId!: string

  @Property({ name: 'envelope_id', type: 'uuid' })
  envelopeId!: string

  @Property({ name: 'full_name', type: 'text' })
  fullName!: string

  @Property({ type: 'text' })
  email!: string

  /** Deterministic hash sibling of `email` — see `encryption.ts` `hashField`. */
  @Property({ name: 'email_hash', type: 'text' })
  emailHash!: string

  @Property({ name: 'customer_id', type: 'uuid', nullable: true })
  customerId?: string | null

  /** 'signer' only in v1; column exists so adding 'cc' later is additive. */
  @Property({ type: 'text', default: 'signer' })
  role: string = 'signer'

  /** `hashSigningToken(raw)` — the raw token is never persisted. */
  @Property({ name: 'token_hash', type: 'text' })
  tokenHash!: string

  /** 'pending' | 'opened' | 'viewed' | 'signed' | 'declined' | 'expired' | 'send_failed' */
  @Property({ type: 'text', default: 'pending' })
  status: string = 'pending'

  @Property({ name: 'decline_reason', type: 'text', nullable: true })
  declineReason?: string | null

  @Property({ name: 'last_sent_at', type: Date, nullable: true })
  lastSentAt?: Date | null

  @Property({ name: 'reminder_count', type: 'integer', default: 0 })
  reminderCount: number = 0

  @Property({ name: 'created_at', type: Date, onCreate: () => new Date() })
  createdAt: Date = new Date()

  @Property({ name: 'updated_at', type: Date, onUpdate: () => new Date() })
  updatedAt: Date = new Date()
}

/**
 * Append-only recipient-side audit trail. No update or delete command exists
 * for this entity — see spec "Domain Vocabulary" -> Audit trail.
 */
@Entity({ tableName: 'agreement_audit_events' })
@Index({
  name: 'agreement_audit_events_tenant_org_envelope_idx',
  properties: ['tenantId', 'organizationId', 'envelopeId', 'occurredAt'],
})
export class AgreementAuditEvent {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string

  @Property({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string

  @Property({ name: 'organization_id', type: 'uuid' })
  organizationId!: string

  @Property({ name: 'envelope_id', type: 'uuid' })
  envelopeId!: string

  @Property({ name: 'recipient_id', type: 'uuid', nullable: true })
  recipientId?: string | null

  /** 'created'|'sent'|'delivered'|'send_failed'|'opened'|'viewed'|'consented'|'signed'|'declined'|'reminded'|'expired'|'voided'|'certificate_generated' */
  @Property({ name: 'event_type', type: 'text' })
  eventType!: string

  /** 'staff' | 'recipient' | 'system' */
  @Property({ name: 'actor_type', type: 'text' })
  actorType!: string

  /** A user ID or recipient ID — never a raw token. */
  @Property({ name: 'actor_ref', type: 'text', nullable: true })
  actorRef?: string | null

  @Property({ type: 'text', nullable: true })
  ip?: string | null

  @Property({ name: 'user_agent', type: 'text', nullable: true })
  userAgent?: string | null

  @Property({ type: 'json', nullable: true })
  metadata?: Record<string, unknown> | null

  @Property({ name: 'occurred_at', type: Date, onCreate: () => new Date() })
  occurredAt: Date = new Date()
}

/**
 * Append-only signature evidence. `Unique(recipientId)` makes a duplicate
 * signature impossible even under a race (two near-simultaneous submits for
 * the same recipient); the `Check` constraint enforces the "consent strictly
 * before signing" invariant at the database level, not only in application
 * code. No update or delete command exists for this entity — see
 * spec "Data Models" -> AgreementSignature and AC-005.
 */
@Entity({ tableName: 'agreement_signatures' })
@Index({
  name: 'agreement_signatures_tenant_org_envelope_idx',
  properties: ['tenantId', 'organizationId', 'envelopeId'],
})
@Unique({
  name: 'agreement_signatures_recipient_unique',
  properties: ['recipientId'],
})
@Check({
  name: 'agreement_signatures_consent_before_signing_chk',
  expression: '"consented_at" < "signed_at"',
})
export class AgreementSignature {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string

  @Property({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string

  @Property({ name: 'organization_id', type: 'uuid' })
  organizationId!: string

  @Property({ name: 'envelope_id', type: 'uuid' })
  envelopeId!: string

  @Property({ name: 'version_id', type: 'uuid' })
  versionId!: string

  @Property({ name: 'recipient_id', type: 'uuid' })
  recipientId!: string

  /** 'typed' | 'drawn' */
  @Property({ name: 'signature_method', type: 'text' })
  signatureMethod!: string

  @Property({ name: 'typed_name', type: 'text', nullable: true })
  typedName?: string | null

  @Property({ name: 'signature_image_attachment_id', type: 'uuid', nullable: true })
  signatureImageAttachmentId?: string | null

  /** Must equal `version.content_hash` at signing time — the echo the signer's browser confirmed. */
  @Property({ name: 'signed_document_hash', type: 'text' })
  signedDocumentHash!: string

  @Property({ name: 'consent_text_version', type: 'text' })
  consentTextVersion!: string

  @Property({ name: 'consented_at', type: Date })
  consentedAt!: Date

  @Property({ name: 'signed_at', type: Date })
  signedAt!: Date

  @Property({ name: 'signer_ip', type: 'text' })
  signerIp!: string

  @Property({ name: 'signer_user_agent', type: 'text' })
  signerUserAgent!: string

  @Property({ name: 'certificate_attachment_id', type: 'uuid', nullable: true })
  certificateAttachmentId?: string | null

  @Property({ name: 'created_at', type: Date, onCreate: () => new Date() })
  createdAt: Date = new Date()
}
