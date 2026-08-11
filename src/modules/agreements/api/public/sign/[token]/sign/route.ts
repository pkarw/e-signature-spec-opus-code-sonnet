import { z } from 'zod'
import type { EntityManager } from '@mikro-orm/postgresql'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { readJsonSafe } from '@open-mercato/shared/lib/http/readJsonSafe'
import { getCachedRateLimiterService } from '@open-mercato/core/bootstrap'
import { getClientIp } from '@open-mercato/shared/lib/ratelimit/helpers'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { resolveRecipientByToken, uniformNotAvailableResponse } from '../../../../../lib/publicToken'
import { verifySigningSessionCookie } from '../../../../../lib/signingSession'
import { checkPublicRateLimit, publicSignRateLimitConfig } from '../../../../../lib/publicRateLimit'
import { publicSignSchema } from '../../../../../data/validators'
import { dispatchPublicAgreementsCommand, commandRouteErrorResponse } from '../../../../../lib/commandRoute'
import type { SignRecipientInput, SignRecipientResult } from '../../../../../commands/signatures'
import { agreementsTag, agreementsErrorSchema } from '../../../../openapi'

export const metadata = {
  POST: { requireAuth: false },
}

const responseSchema = z.object({
  status: z.literal('signed'),
  signedAt: z.string(),
  envelopeStatus: z.string(),
})

export async function POST(req: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params

  const limited = await checkPublicRateLimit(req, publicSignRateLimitConfig(), token)
  if (limited) return limited

  const parsedBody = publicSignSchema.safeParse(await readJsonSafe(req))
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

  const rateLimiterService = getCachedRateLimiterService()
  const clientIp = rateLimiterService ? getClientIp(req, rateLimiterService.trustProxyDepth) : null

  const input: SignRecipientInput = {
    recipientId: recipient.id,
    envelopeId: envelope.id,
    tenantId: recipient.tenantId,
    organizationId: recipient.organizationId,
    consentAccepted: parsedBody.data.consentAccepted,
    consentTextVersion: parsedBody.data.consentTextVersion,
    method: parsedBody.data.method,
    typedName: parsedBody.data.typedName ?? null,
    signatureImage: parsedBody.data.signatureImage,
    renderedContentHash: parsedBody.data.renderedContentHash,
    signerIp: clientIp ?? 'unknown',
    signerUserAgent: req.headers.get('user-agent') ?? 'unknown',
  }

  try {
    const result = await dispatchPublicAgreementsCommand<SignRecipientResult>(req, {
      commandId: 'agreements.recipient.sign',
      input,
    })
    return Response.json({ status: result.status, signedAt: result.signedAt, envelopeStatus: result.envelopeStatus })
  } catch (error) {
    return commandRouteErrorResponse(error)
  }
}

const postDoc: OpenApiMethodDoc = {
  summary: 'Submit a signature for a recipient',
  description: 'Unauthenticated. Idempotent replay for an already-signed recipient; 409 on stale document hash or already-declined recipient.',
  tags: [agreementsTag],
  requestBody: { schema: publicSignSchema },
  responses: [{ status: 200, description: 'Signature recorded (or replayed).', schema: responseSchema }],
  errors: [
    { status: 400, description: 'Consent not accepted or invalid signature payload', schema: agreementsErrorSchema },
    { status: 401, description: 'Access code required', schema: agreementsErrorSchema },
    { status: 404, description: 'Token not available', schema: agreementsErrorSchema },
    { status: 409, description: 'Document changed since render, or recipient already declined', schema: agreementsErrorSchema },
    { status: 429, description: 'Rate limited', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Public signature submission',
  methods: { POST: postDoc },
}
