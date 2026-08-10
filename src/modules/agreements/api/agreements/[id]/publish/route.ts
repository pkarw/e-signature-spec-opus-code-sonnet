import { z } from 'zod'
import type { CommandBus, CommandRuntimeContext } from '@open-mercato/shared/lib/commands'
import { getAuthFromRequest } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { readJsonSafe } from '@open-mercato/shared/lib/http/readJsonSafe'
import { runRouteMutationGuards } from '@open-mercato/shared/lib/crud/route-mutation-guard'
import { createLogger } from '@open-mercato/shared/lib/logger'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AGREEMENT_ENTITY_ID } from '../../../../commands/agreements'
import type { PublishResult } from '../../../../commands/versions'
import { agreementsErrorSchema, agreementsTag } from '../../../openapi'

const logger = createLogger('agreements').child({ component: 'publish-route' })

export const metadata = {
  POST: { requireAuth: true, requireFeatures: ['agreements.manage'] },
}

const publishRequestSchema = z.object({
  expected_updated_at: z.string().min(1).optional(),
})

const publishResponseSchema = z.object({
  versionId: z.string().uuid(),
  versionNumber: z.number().int(),
  contentHash: z.string(),
})

function buildCommandContext(
  container: Awaited<ReturnType<typeof createRequestContainer>>,
  auth: NonNullable<Awaited<ReturnType<typeof getAuthFromRequest>>>,
  req: Request,
): CommandRuntimeContext {
  return {
    container,
    auth,
    organizationScope: null,
    selectedOrganizationId: auth.orgId ?? null,
    organizationIds: auth.orgId ? [auth.orgId] : null,
    request: req,
  }
}

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const auth = await getAuthFromRequest(req)
  if (!auth?.tenantId || !auth.sub) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!auth.orgId) {
    return Response.json({ error: 'Organization scope required' }, { status: 400 })
  }

  const parsedBody = publishRequestSchema.safeParse(await readJsonSafe(req))
  if (!parsedBody.success) {
    return Response.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const container = await createRequestContainer()

  const guardResult = await runRouteMutationGuards({
    container,
    req,
    auth: { userId: auth.sub, tenantId: auth.tenantId, organizationId: auth.orgId },
    input: {
      resourceKind: AGREEMENT_ENTITY_ID,
      resourceId: id,
      operation: 'custom',
      mutationPayload: parsedBody.data,
    },
  })
  if (!guardResult.ok) return guardResult.response

  const commandBus = container.resolve('commandBus') as CommandBus
  const ctx = buildCommandContext(container, auth, req)

  try {
    const { result } = await commandBus.execute<Record<string, unknown>, PublishResult>('agreements.version.publish', {
      input: { id, ...parsedBody.data, ...(guardResult.modifiedPayload ?? {}) },
      ctx,
    })
    await guardResult.runAfterSuccess()
    return Response.json(
      { versionId: result.versionId, versionNumber: result.versionNumber, contentHash: result.contentHash },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof CrudHttpError) {
      return Response.json(error.body, { status: error.status })
    }
    logger.error('Failed to publish agreement version', { err: error, id })
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}

const publishPostDoc: OpenApiMethodDoc = {
  summary: 'Publish an agreement version',
  description: 'Freezes the agreement draft into a new immutable, content-hashed version.',
  tags: [agreementsTag],
  requestBody: { schema: publishRequestSchema },
  responses: [
    { status: 201, description: 'Version published.', schema: publishResponseSchema },
  ],
  errors: [
    { status: 400, description: 'Invalid payload, empty agreement, or unchanged content', schema: agreementsErrorSchema },
    { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
    { status: 404, description: 'Agreement not found', schema: agreementsErrorSchema },
    { status: 409, description: 'Stale version or unchanged content', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Agreement version publish',
  methods: {
    POST: publishPostDoc,
  },
}
