import { z } from 'zod'
import { makeCrudRoute, type CrudCtx } from '@open-mercato/shared/lib/crud/factory'
import type { Where, WhereValue } from '@open-mercato/shared/lib/query/types'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AgreementEnvelope } from '../../data/entities'
import { ENVELOPE_ENTITY_ID, type CreateEnvelopeResult } from '../../commands/envelopes'
import { envelopeCreateSchema, envelopeListSchema } from '../../data/validators'
import {
  createAgreementsCrudOpenApi,
  createAgreementsPagedListResponseSchema,
} from '../openapi'

type Query = z.infer<typeof envelopeListSchema>

const id = 'id'
const agreement_id = 'agreement_id'
const version_id = 'version_id'
const subject = 'subject'
const status = 'status'
const expires_at = 'expires_at'
const completed_at = 'completed_at'
const voided_at = 'voided_at'
const void_reason = 'void_reason'
const tenant_id = 'tenant_id'
const organization_id = 'organization_id'
const created_by_user_id = 'created_by_user_id'
const created_at = 'created_at'
const updated_at = 'updated_at'

// `access_code_hash` and any token are deliberately absent from this
// projection — never returned by any API. See spec "Public (unauthenticated)"
// invariant table and AC-002.
const listFields = [
  id, agreement_id, version_id, subject, status, expires_at, completed_at, voided_at, void_reason,
  tenant_id, organization_id, created_by_user_id, created_at, updated_at,
]

const sortFieldMap: Record<string, string> = { created_at, updated_at, expires_at }

type BaseFields = {
  id: string
  agreement_id: string
  version_id: string
  subject: string | null
  status: string
  expires_at: Date
  completed_at: Date | null
  voided_at: Date | null
  void_reason: string | null
  tenant_id: string | null
  organization_id: string | null
  created_by_user_id: string
  created_at: Date
  updated_at: Date | string | null
}

type EnvelopeListItem = {
  id: string
  agreementId: string
  versionId: string
  subject: string | null
  status: string
  expiresAt: string | null
  completedAt: string | null
  voidedAt: string | null
  voidReason: string | null
  updatedAt: string | null
}

const envelopeListItemSchema = z.object({
  id: z.string().uuid(),
  agreementId: z.string().uuid(),
  versionId: z.string().uuid(),
  subject: z.string().nullable(),
  status: z.string(),
  expiresAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  voidedAt: z.string().nullable(),
  voidReason: z.string().nullable(),
  updatedAt: z.string().nullable(),
})

function toIso(value: unknown): string | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString()
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
  }
  return null
}

export const { metadata, GET, POST } = makeCrudRoute({
  metadata: {
    GET: { requireAuth: true, requireFeatures: ['agreements.view'] },
    POST: { requireAuth: true, requireFeatures: ['agreements.send'] },
  },
  orm: {
    entity: AgreementEnvelope,
    idField: 'id',
    orgField: 'organizationId',
    tenantField: 'tenantId',
    softDeleteField: null,
  },
  events: { module: 'agreements', entity: 'envelope', persistent: true },
  indexer: { entityType: ENVELOPE_ENTITY_ID },
  list: {
    schema: envelopeListSchema,
    entityId: ENVELOPE_ENTITY_ID,
    fields: listFields,
    sortFieldMap,
    buildFilters: async (q: Query, _ctx: CrudCtx): Promise<Where<BaseFields>> => {
      const filters: Where<BaseFields> = {}
      const F = filters as Record<string, WhereValue>
      if (q.id) F.id = q.id
      if (q.agreementId) F.agreement_id = q.agreementId
      if (q.status) F.status = q.status
      return filters
    },
    transformItem: (item: BaseFields): EnvelopeListItem => ({
      id: String(item.id),
      agreementId: String(item.agreement_id),
      versionId: String(item.version_id),
      subject: item.subject ?? null,
      status: String(item.status),
      expiresAt: toIso(item.expires_at),
      completedAt: toIso(item.completed_at),
      voidedAt: toIso(item.voided_at),
      voidReason: item.void_reason ?? null,
      updatedAt: toIso(item.updated_at),
    }),
  },
  actions: {
    create: {
      commandId: 'agreements.envelope.create',
      schema: envelopeCreateSchema,
      mapInput: ({ parsed }) => parsed,
      response: ({ result }: { result: CreateEnvelopeResult }) => ({
        envelope: {
          id: result.envelope.id,
          agreementId: result.envelope.agreementId,
          versionId: result.envelope.versionId,
          status: result.envelope.status,
          expiresAt: toIso(result.envelope.expiresAt),
        },
        recipients: result.recipients.map((r) => ({ id: r.id, fullName: r.fullName, email: r.email })),
        // Raw signing links — returned exactly once, in this response only.
        signingLinks: result.recipients.map((r) => ({ recipientId: r.id, url: r.signingUrl })),
      }),
      status: 201,
    },
  },
})

const envelopeCreateResponseSchema = z.object({
  envelope: z.object({
    id: z.string().uuid(),
    agreementId: z.string().uuid(),
    versionId: z.string().uuid(),
    status: z.string(),
    expiresAt: z.string().nullable(),
  }),
  recipients: z.array(z.object({ id: z.string().uuid(), fullName: z.string(), email: z.string() })),
  signingLinks: z.array(z.object({ recipientId: z.string().uuid(), url: z.string() })),
})

export const openApi: OpenApiRouteDoc = createAgreementsCrudOpenApi({
  resourceName: 'Envelope',
  pluralName: 'Envelopes',
  querySchema: envelopeListSchema,
  listResponseSchema: createAgreementsPagedListResponseSchema(envelopeListItemSchema),
  create: {
    schema: envelopeCreateSchema,
    description: 'Creates a signing envelope with one tokenized link per recipient. Raw links are returned once, in this response only.',
    responseSchema: envelopeCreateResponseSchema,
  },
})
