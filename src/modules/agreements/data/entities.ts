import { Entity, PrimaryKey, Property, Index, Unique } from '@mikro-orm/decorators/legacy'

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
