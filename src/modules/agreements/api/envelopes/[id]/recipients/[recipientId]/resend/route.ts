import { z } from 'zod'
import { readJsonSafe } from '@open-mercato/shared/lib/http/readJsonSafe'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import type { AgreementRecipient } from '../../../../../../data/entities'
import { RECIPIENT_ENTITY_ID } from '../../../../../../commands/envelopes'
import { dispatchAgreementsCommand, commandRouteErrorResponse } from '../../../../../../lib/commandRoute'
import { agreementsErrorSchema, agreementsTag, agreementsOkSchema } from '../../../../../openapi'

export const metadata = {
  POST: { requireAuth: true, requireFeatures: ['agreements.send'] },
}

const resendRequestSchema = z.object({}).passthrough()

export async function POST(req: Request, context: { params: Promise<{ id: string; recipientId: string }> }) {
  const { id, recipientId } = await context.params
  const parsedBody = resendRequestSchema.safeParse(await readJsonSafe(req))
  if (!parsedBody.success) return Response.json({ error: 'Invalid payload' }, { status: 400 })

  try {
    const recipient = await dispatchAgreementsCommand<AgreementRecipient>(req, {
      commandId: 'agreements.recipient.resend',
      resourceKind: RECIPIENT_ENTITY_ID,
      resourceId: recipientId,
      input: { id, recipientId },
    })
    return Response.json({ ok: true, status: recipient.status }, { status: 200 })
  } catch (error) {
    return commandRouteErrorResponse(error)
  }
}

const resendPostDoc: OpenApiMethodDoc = {
  summary: 'Resend a signing invitation',
  description: 'Rotates the recipient signing token and re-sends the invitation email.',
  tags: [agreementsTag],
  responses: [{ status: 200, description: 'Resent.', schema: agreementsOkSchema }],
  errors: [
    { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
    { status: 404, description: 'Envelope or recipient not found', schema: agreementsErrorSchema },
    { status: 409, description: 'Recipient already signed or declined', schema: agreementsErrorSchema },
    { status: 502, description: 'Email delivery failed', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Recipient resend',
  methods: { POST: resendPostDoc },
}
