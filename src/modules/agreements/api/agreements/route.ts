import { z } from 'zod'
import { makeCrudRoute, type CrudCtx } from '@open-mercato/shared/lib/crud/factory'
import { escapeLikePattern } from '@open-mercato/shared/lib/db/escapeLikePattern'
import type { Where, WhereValue } from '@open-mercato/shared/lib/query/types'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { Agreement } from '../../data/entities'
import { AGREEMENT_ENTITY_ID } from '../../commands/agreements'
import {
  createAgreementsCrudOpenApi,
  createAgreementsPagedListResponseSchema,
  agreementsCreatedSchema,
  agreementsOkSchema,
} from '../openapi'

const querySchema = z.object({
  id: z.string().uuid().optional(),
  ids: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(50),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  title: z.string().optional(),
  sortField: z.enum(['title', 'status', 'created_at', 'updated_at']).optional().default('updated_at'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
})

type Query = z.infer<typeof querySchema>

const rawBodySchema = z.object({}).passthrough()

const id = 'id'
const title = 'title'
const description = 'description'
const status = 'status'
const body_html = 'body_html'
const current_version_id = 'current_version_id'
const tenant_id = 'tenant_id'
const organization_id = 'organization_id'
const created_at = 'created_at'
const updated_at = 'updated_at'

const listFields = [id, title, description, status, body_html, current_version_id, tenant_id, organization_id, created_at, updated_at]

const sortFieldMap: Record<string, string> = {
  title,
  status,
  created_at,
  updated_at,
  updatedAt: updated_at,
}

type BaseFields = {
  id: string
  title: string
  description: string | null
  status: string
  body_html: string | null
  current_version_id: string | null
  tenant_id: string | null
  organization_id: string | null
  created_at: Date
  updated_at: Date | string | null
}

type AgreementListItem = {
  id: string
  title: string
  description: string | null
  status: string
  bodyHtml: string | null
  currentVersionId: string | null
  tenant_id: string | null
  organization_id: string | null
  updatedAt: string | null
}

const agreementListItemSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  status: z.enum(['draft', 'published', 'archived']),
  bodyHtml: z.string().nullable(),
  currentVersionId: z.string().uuid().nullable(),
  tenant_id: z.string().uuid().nullable(),
  organization_id: z.string().uuid().nullable(),
  updatedAt: z.string().nullable(),
})

function toIsoTimestamp(value: unknown): string | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString()
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
  }
  return null
}

export const { metadata, GET, POST, PUT, DELETE } = makeCrudRoute({
  metadata: {
    GET: { requireAuth: true, requireFeatures: ['agreements.view'] },
    POST: { requireAuth: true, requireFeatures: ['agreements.manage'] },
    PUT: { requireAuth: true, requireFeatures: ['agreements.manage'] },
    DELETE: { requireAuth: true, requireFeatures: ['agreements.manage'] },
  },
  orm: {
    entity: Agreement,
    idField: 'id',
    orgField: 'organizationId',
    tenantField: 'tenantId',
    softDeleteField: 'deletedAt',
  },
  events: { module: 'agreements', entity: 'agreement', persistent: true },
  indexer: { entityType: AGREEMENT_ENTITY_ID },
  list: {
    schema: querySchema,
    entityId: AGREEMENT_ENTITY_ID,
    fields: listFields,
    sortFieldMap,
    buildFilters: async (q: Query, _ctx: CrudCtx): Promise<Where<BaseFields>> => {
      const filters: Where<BaseFields> = {}
      const F = filters as Record<string, WhereValue>
      if (q.ids) {
        const ids = q.ids.split(',').map((value) => value.trim()).filter((value) => value.length > 0)
        if (ids.length > 0) F.id = { $in: ids }
      }
      if (q.id) F.id = q.id
      if (q.status) F.status = q.status
      if (q.title) F.title = { $ilike: `%${escapeLikePattern(q.title)}%` }
      return filters
    },
    transformItem: (item: BaseFields): AgreementListItem => ({
      id: String(item.id),
      title: String(item.title),
      description: item.description ?? null,
      status: String(item.status),
      bodyHtml: item.body_html ?? null,
      currentVersionId: item.current_version_id ?? null,
      tenant_id: item.tenant_id ?? null,
      organization_id: item.organization_id ?? null,
      updatedAt: toIsoTimestamp(item.updated_at),
    }),
  },
  actions: {
    create: {
      commandId: 'agreements.agreement.create',
      schema: rawBodySchema,
      mapInput: ({ parsed }) => parsed,
      response: ({ result }) => ({ id: String(result.id) }),
      status: 201,
    },
    update: {
      commandId: 'agreements.agreement.update',
      schema: rawBodySchema,
      mapInput: ({ parsed }) => parsed,
      response: () => ({ ok: true }),
    },
    delete: {
      commandId: 'agreements.agreement.delete',
      response: () => ({ ok: true }),
    },
  },
})

const agreementCreateBodySchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  bodyHtml: z.string().max(200_000).nullable().optional(),
})

const agreementUpdateBodySchema = agreementCreateBodySchema.partial().extend({
  id: z.string().uuid(),
  expected_updated_at: z.string().min(1).optional(),
})

const agreementDeleteBodySchema = z.object({ id: z.string().uuid() })

export const openApi: OpenApiRouteDoc = createAgreementsCrudOpenApi({
  resourceName: 'Agreement',
  pluralName: 'Agreements',
  querySchema,
  listResponseSchema: createAgreementsPagedListResponseSchema(agreementListItemSchema),
  create: {
    schema: agreementCreateBodySchema,
    description: 'Creates a draft agreement with optional rich-text body.',
    responseSchema: agreementsCreatedSchema,
  },
  update: {
    schema: agreementUpdateBodySchema,
    description: 'Updates a draft agreement. Optimistic-locked via `expected_updated_at`.',
    responseSchema: agreementsOkSchema,
  },
  del: {
    schema: agreementDeleteBodySchema,
    description: 'Soft-deletes an agreement by id.',
    responseSchema: agreementsOkSchema,
  },
})
