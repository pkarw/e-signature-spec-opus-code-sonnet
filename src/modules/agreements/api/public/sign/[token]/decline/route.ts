import { z } from 'zod'
import type { EntityManager } from '@mikro-orm/postgresql'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { readJsonSafe } from '@open-mercato/shared/lib/http/readJsonSafe'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { resolveRecipientByToken, uniformNotAvailableResponse } from '../../../../../lib/publicToken'
import { verifySigningSessionCookie } from '../../../../../lib/signingSession'
import { checkPublicRateLimit, publicSignRateLimitConfig } from '../../../../../lib/publicRateLimit'
import { publicDeclineSchema } from '../../../../../data/validators'
import { dispatchPublicAgreementsCommand, commandRouteErrorResponse } from '../../../../../lib/commandRoute'
import type { DeclineRecipientInput } from '../../../../../commands/signatures'
import { agreementsTag, agreementsErrorSchema } from '../../../../openapi'

export const metadata = {
  POST: { requireAuth: false },
}

const responseSchema = z.object({
  status: z.literal('declined'),
})

export async function POST(req: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params

  const limited = await checkPublicRateLimit(req, publicSignRateLimitConfig(), token)
  if (limited) return limited

  const parsedBody = publicDeclineSchema.safeParse(await readJsonSafe(req))
  if (!parsedBody.success) return uniformNotAvailableResponse()

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager

  const resolved = await resolveRecipientByToken(em, token)
  if (!resolved) return uniformNotAvailableResponse()
  const { recipient, envelope } = resolved

  if (envelope.accessCodeHash) {
    const hasSession = verifySigningSessionCookie(req.headers.get('cookie'), recipient.tokenHash)
    if (!hasSession) return Response.json({ error: 'access_code_required' }, { status: 401 })
  }

  const input: DeclineRecipientInput = {
    recipientId: recipient.id,
    envelopeId: envelope.id,
    tenantId: recipient.tenantId,
    organizationId: recipient.organizationId,
    reason: parsedBody.data.reason ?? null,
  }

  try {
    const result = await dispatchPublicAgreementsCommand<{ status: 'declined'; replay: boolean }>(req, {
      commandId: 'agreements.recipient.decline',
      input,
    })
    return Response.json({ status: result.status })
  } catch (error) {
    return commandRouteErrorResponse(error)
  }
}

const postDoc: OpenApiMethodDoc = {
  summary: 'Decline to sign as a recipient',
  description: 'Unauthenticated. Idempotent for an already-declined recipient; 409 if already signed.',
  tags: [agreementsTag],
  requestBody: { schema: publicDeclineSchema },
  responses: [{ status: 200, description: 'Decline recorded (or replayed).', schema: responseSchema }],
  errors: [
    { status: 401, description: 'Access code required', schema: agreementsErrorSchema },
    { status: 404, description: 'Token not available', schema: agreementsErrorSchema },
    { status: 409, description: 'Recipient already signed', schema: agreementsErrorSchema },
    { status: 429, description: 'Rate limited', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Public signing decline',
  methods: { POST: postDoc },
}
