import { z } from 'zod'
import type { EntityManager } from '@mikro-orm/postgresql'
import { getAuthFromRequest } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { findWithDecryption } from '@open-mercato/shared/lib/encryption/find'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AgreementRecipient } from '../../data/entities'
import { agreementsTag, agreementsErrorSchema, createAgreementsPagedListResponseSchema } from '../openapi'

export const metadata = {
  GET: { requireAuth: true, requireFeatures: ['agreements.view'] },
}

const querySchema = z.object({ envelopeId: z.string().uuid() })

const recipientItemSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  email: z.string(),
  status: z.string(),
  lastSentAt: z.string().nullable(),
  reminderCount: z.number(),
  updatedAt: z.string().nullable(),
})
type RecipientItem = z.infer<typeof recipientItemSchema>

function toIso(value: unknown): string | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString()
  return null
}

export async function GET(req: Request) {
  const auth = await getAuthFromRequest(req)
  if (!auth?.tenantId || !auth.sub) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (!auth.orgId) return Response.json({ error: 'Organization scope required' }, { status: 400 })

  const url = new URL(req.url)
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams))
  if (!parsed.success) return Response.json({ error: 'Invalid query' }, { status: 400 })

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager
  const scope = { tenantId: auth.tenantId, organizationId: auth.orgId }

  const recipients = await findWithDecryption(
    em,
    AgreementRecipient,
    { envelopeId: parsed.data.envelopeId, tenantId: scope.tenantId, organizationId: scope.organizationId },
    { orderBy: { createdAt: 'asc' } },
    scope,
  )

  const items: RecipientItem[] = recipients.map((r) => ({
    id: String(r.id),
    fullName: r.fullName,
    email: r.email,
    status: r.status,
    lastSentAt: toIso(r.lastSentAt),
    reminderCount: r.reminderCount,
    updatedAt: toIso(r.updatedAt),
  }))

  return Response.json({ items, total: items.length, page: 1, pageSize: items.length })
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Envelope recipients',
  methods: {
    GET: {
      summary: 'List recipients for one envelope',
      description: 'Decrypted name/email for staff review. Never returns a token or its hash.',
      tags: [agreementsTag],
      query: querySchema,
      responses: [
        { status: 200, description: 'Recipients.', schema: createAgreementsPagedListResponseSchema(recipientItemSchema) },
      ],
      errors: [
        { status: 400, description: 'Invalid query', schema: agreementsErrorSchema },
        { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
      ],
    },
  },
}
