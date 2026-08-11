import { z } from 'zod'
import { readJsonSafe } from '@open-mercato/shared/lib/http/readJsonSafe'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import type { AgreementEnvelope } from '../../../../data/entities'
import { ENVELOPE_ENTITY_ID } from '../../../../commands/envelopes'
import { dispatchAgreementsCommand, commandRouteErrorResponse } from '../../../../lib/commandRoute'
import { agreementsErrorSchema, agreementsTag, agreementsOkSchema } from '../../../openapi'

export const metadata = {
  POST: { requireAuth: true, requireFeatures: ['agreements.void'] },
}

const voidRequestSchema = z.object({
  reason: z.string().min(1).max(500),
  expected_updated_at: z.string().min(1).optional(),
})

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const parsedBody = voidRequestSchema.safeParse(await readJsonSafe(req))
  if (!parsedBody.success) return Response.json({ error: 'agreements.errors.reason_required' }, { status: 400 })

  try {
    const envelope = await dispatchAgreementsCommand<AgreementEnvelope>(req, {
      commandId: 'agreements.envelope.void',
      resourceKind: ENVELOPE_ENTITY_ID,
      resourceId: id,
      input: { id, ...parsedBody.data },
    })
    return Response.json({ ok: true, status: envelope.status }, { status: 200 })
  } catch (error) {
    return commandRouteErrorResponse(error)
  }
}

const voidPostDoc: OpenApiMethodDoc = {
  summary: 'Void an envelope',
  description: 'Terminates an envelope with a required reason. Existing signatures remain valid evidence.',
  tags: [agreementsTag],
  requestBody: { schema: voidRequestSchema },
  responses: [{ status: 200, description: 'Envelope voided.', schema: agreementsOkSchema }],
  errors: [
    { status: 400, description: 'Reason required', schema: agreementsErrorSchema },
    { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
    { status: 404, description: 'Envelope not found', schema: agreementsErrorSchema },
    { status: 409, description: 'Envelope already completed, or stale version', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Envelope void',
  methods: { POST: voidPostDoc },
}
