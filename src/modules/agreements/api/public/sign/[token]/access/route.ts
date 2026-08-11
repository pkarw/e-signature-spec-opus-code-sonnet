import { z } from 'zod'
import type { EntityManager } from '@mikro-orm/postgresql'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { readJsonSafe } from '@open-mercato/shared/lib/http/readJsonSafe'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { resolveRecipientByToken, uniformNotAvailableResponse } from '../../../../../lib/publicToken'
import { hashAccessCode, constantTimeEqualHex } from '../../../../../lib/tokens'
import { buildSigningSessionCookie } from '../../../../../lib/signingSession'
import { checkPublicRateLimit, publicAccessCodeRateLimitConfig } from '../../../../../lib/publicRateLimit'
import { publicAccessCodeSchema } from '../../../../../data/validators'
import { agreementsTag, agreementsErrorSchema, agreementsOkSchema } from '../../../../openapi'

export const metadata = {
  POST: { requireAuth: false },
}

export async function POST(req: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params

  // Rate limited before token resolution: a bad token combined with a bad
  // code must consume the same budget as a valid token with a bad code, so
  // this bucket never leaks token validity through timing/limit behavior.
  const limited = await checkPublicRateLimit(req, publicAccessCodeRateLimitConfig(), token)
  if (limited) return limited

  const parsedBody = publicAccessCodeSchema.safeParse(await readJsonSafe(req))
  if (!parsedBody.success) return uniformNotAvailableResponse()

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager

  const resolved = await resolveRecipientByToken(em, token)
  if (!resolved) return uniformNotAvailableResponse()
  const { recipient, envelope } = resolved

  // No access code configured on this envelope: nothing to verify, but a
  // successful token resolution is enough to mint a session so the caller's
  // flow (call /access, then GET) does not need a special case.
  if (envelope.accessCodeHash) {
    const attemptHash = hashAccessCode(parsedBody.data.accessCode)
    if (!constantTimeEqualHex(attemptHash, envelope.accessCodeHash)) return uniformNotAvailableResponse()
  }

  const cookie = buildSigningSessionCookie(recipient.tokenHash)
  const res = Response.json({ ok: true })
  res.headers.append(
    'Set-Cookie',
    `${cookie.name}=${encodeURIComponent(cookie.value)}; Max-Age=${cookie.maxAgeSeconds}; Path=/; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`,
  )
  return res
}

const postDoc: OpenApiMethodDoc = {
  summary: 'Exchange an access code for a signing session',
  description: 'Unauthenticated. Constant-time compare; identical 404 on unknown token or wrong code.',
  tags: [agreementsTag],
  requestBody: { schema: publicAccessCodeSchema },
  responses: [{ status: 200, description: 'Session established.', schema: agreementsOkSchema }],
  errors: [
    { status: 404, description: 'Token not available or code incorrect', schema: agreementsErrorSchema },
    { status: 429, description: 'Rate limited', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Public signing access code',
  methods: { POST: postDoc },
}
