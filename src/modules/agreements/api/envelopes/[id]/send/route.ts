import { z } from 'zod'
import { readJsonSafe } from '@open-mercato/shared/lib/http/readJsonSafe'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import type { AgreementEnvelope } from '../../../../data/entities'
import { ENVELOPE_ENTITY_ID } from '../../../../commands/envelopes'
import { dispatchAgreementsCommand, commandRouteErrorResponse } from '../../../../lib/commandRoute'
import { agreementsErrorSchema, agreementsTag, agreementsOkSchema } from '../../../openapi'

export const metadata = {
  POST: { requireAuth: true, requireFeatures: ['agreements.send'] },
}

const sendRequestSchema = z.object({
  recipientIds: z.array(z.string().uuid()).optional(),
})

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const parsedBody = sendRequestSchema.safeParse(await readJsonSafe(req))
  if (!parsedBody.success) return Response.json({ error: 'Invalid payload' }, { status: 400 })

  try {
    const envelope = await dispatchAgreementsCommand<AgreementEnvelope>(req, {
      commandId: 'agreements.envelope.send',
      resourceKind: ENVELOPE_ENTITY_ID,
      resourceId: id,
      input: { id, ...parsedBody.data },
    })
    return Response.json({ ok: true, status: envelope.status }, { status: 200 })
  } catch (error) {
    return commandRouteErrorResponse(error)
  }
}

const sendPostDoc: OpenApiMethodDoc = {
  summary: 'Send envelope invitations',
  description: 'Emails a fresh signing link to every targeted recipient who has not yet been sent one.',
  tags: [agreementsTag],
  requestBody: { schema: sendRequestSchema },
  responses: [{ status: 200, description: 'Send attempted.', schema: agreementsOkSchema }],
  errors: [
    { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
    { status: 404, description: 'Envelope not found', schema: agreementsErrorSchema },
    { status: 409, description: 'Envelope is voided or already completed', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Envelope send',
  methods: { POST: sendPostDoc },
}
