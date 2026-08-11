import { z } from 'zod'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { getAuthFromRequest } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { findWithDecryption } from '@open-mercato/shared/lib/encryption/find'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AgreementAuditEvent } from '../../../../data/entities'
import { agreementsTag, agreementsErrorSchema, createAgreementsPagedListResponseSchema } from '../../../openapi'

export const metadata = {
  GET: { requireAuth: true, requireFeatures: ['agreements.signatures.view'] },
}

const auditItemSchema = z.object({
  id: z.string().uuid(),
  recipientId: z.string().uuid().nullable(),
  eventType: z.string(),
  actorType: z.string(),
  actorRef: z.string().nullable(),
  ip: z.string().nullable(),
  occurredAt: z.string(),
})
type AuditItem = z.infer<typeof auditItemSchema>

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const auth = await getAuthFromRequest(req)
  if (!auth?.tenantId || !auth.sub) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (!auth.orgId) return Response.json({ error: 'Organization scope required' }, { status: 400 })

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager
  const scope = { tenantId: auth.tenantId, organizationId: auth.orgId }

  const events = await findWithDecryption(
    em,
    AgreementAuditEvent,
    { envelopeId: id, tenantId: scope.tenantId, organizationId: scope.organizationId } as FilterQuery<AgreementAuditEvent>,
    { orderBy: { occurredAt: 'asc' } },
    scope,
  )

  const items: AuditItem[] = events.map((e) => ({
    id: String(e.id),
    recipientId: e.recipientId ?? null,
    eventType: e.eventType,
    actorType: e.actorType,
    actorRef: e.actorRef ?? null,
    ip: e.ip ?? null,
    occurredAt: e.occurredAt.toISOString(),
  }))

  return Response.json({ items, total: items.length, page: 1, pageSize: items.length })
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Envelope audit trail',
  methods: {
    GET: {
      summary: 'List the append-only audit trail for one envelope',
      tags: [agreementsTag],
      responses: [
        { status: 200, description: 'Audit events, time-ordered.', schema: createAgreementsPagedListResponseSchema(auditItemSchema) },
      ],
      errors: [
        { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
      ],
    },
  },
}
