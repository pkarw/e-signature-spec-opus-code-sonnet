import { z } from 'zod'
import { readJsonSafe } from '@open-mercato/shared/lib/http/readJsonSafe'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AGREEMENT_ENTITY_ID } from '../../../../commands/agreements'
import type { PublishResult } from '../../../../commands/versions'
import { dispatchAgreementsCommand, commandRouteErrorResponse } from '../../../../lib/commandRoute'
import { agreementsErrorSchema, agreementsTag } from '../../../openapi'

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

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const parsedBody = publishRequestSchema.safeParse(await readJsonSafe(req))
  if (!parsedBody.success) return Response.json({ error: 'Invalid payload' }, { status: 400 })

  try {
    const result = await dispatchAgreementsCommand<PublishResult>(req, {
      commandId: 'agreements.version.publish',
      resourceKind: AGREEMENT_ENTITY_ID,
      resourceId: id,
      input: { id, ...parsedBody.data },
    })
    return Response.json(
      { versionId: result.versionId, versionNumber: result.versionNumber, contentHash: result.contentHash },
      { status: 201 },
    )
  } catch (error) {
    return commandRouteErrorResponse(error)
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
