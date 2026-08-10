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
