import { z } from 'zod'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { sanitizeRichTextHtml } from '@open-mercato/shared/lib/html/sanitizeRichText'
import { findOneWithDecryption } from '@open-mercato/shared/lib/encryption/find'
import { createLogger } from '@open-mercato/shared/lib/logger'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AgreementRecipient, AgreementAuditEvent } from '../../../../data/entities'
import { resolveRecipientByToken, uniformNotAvailableResponse } from '../../../../lib/publicToken'
import { verifySigningSessionCookie } from '../../../../lib/signingSession'
import { checkPublicRateLimit, publicReadRateLimitConfig } from '../../../../lib/publicRateLimit'
import { agreementsTag, agreementsErrorSchema } from '../../../openapi'

const logger = createLogger('agreements').child({ component: 'public-sign-route' })

// Static in this phase; revisited when Phase 3 wires the sign action to it.
export const CONSENT_TEXT = 'By checking this box, you agree to use electronic records and signatures for this transaction, and consent to sign this document electronically.'

export const metadata = {
  GET: { requireAuth: false },
}

const responseSchema = z.object({
  title: z.string(),
  bodyHtml: z.string().nullable(),
  hasSourcePdf: z.boolean(),
  contentHash: z.string(),
  consentText: z.string(),
  consentTextVersion: z.string(),
  recipientName: z.string(),
  status: z.string(),
  expiresAt: z.string(),
  requiresAccessCode: z.boolean(),
})

export async function GET(req: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params

  const limited = await checkPublicRateLimit(req, publicReadRateLimitConfig(), token)
  if (limited) return limited

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager

  const resolved = await resolveRecipientByToken(em, token)
  if (!resolved) return uniformNotAvailableResponse()
  const { recipient, envelope, agreement, version } = resolved
  const tokenHash = recipient.tokenHash

  if (envelope.accessCodeHash) {
    const hasSession = verifySigningSessionCookie(req.headers.get('cookie'), tokenHash)
    if (!hasSession) {
      return Response.json({ error: 'access_code_required' }, { status: 401 })
    }
  }

  // First view only — a repeat GET (status already advanced past `pending`)
  // writes no further audit rows. See spec "Events" table.
  if (recipient.status === 'pending') {
    recipient.status = 'opened'
    await em.persist(recipient).flush()
    const now = new Date()
    await em.persist([
      em.create(AgreementAuditEvent, {
        tenantId: recipient.tenantId, organizationId: recipient.organizationId, envelopeId: envelope.id,
        recipientId: recipient.id, eventType: 'opened', actorType: 'recipient', actorRef: recipient.id,
        ip: null, userAgent: null, metadata: null, occurredAt: now,
      }),
      em.create(AgreementAuditEvent, {
        tenantId: recipient.tenantId, organizationId: recipient.organizationId, envelopeId: envelope.id,
        recipientId: recipient.id, eventType: 'viewed', actorType: 'recipient', actorRef: recipient.id,
        ip: null, userAgent: null, metadata: null, occurredAt: now,
      }),
    ]).flush()
  }

  const decryptedRecipient = await findOneWithDecryption(
    em,
    AgreementRecipient,
    { id: recipient.id, tenantId: recipient.tenantId, organizationId: recipient.organizationId } as FilterQuery<AgreementRecipient>,
    undefined,
    { tenantId: recipient.tenantId, organizationId: recipient.organizationId },
  )
  if (!decryptedRecipient) {
    logger.error('Recipient vanished between resolve and decrypt', { recipientId: recipient.id })
    return uniformNotAvailableResponse()
  }

  return Response.json({
    title: agreement.title,
    // Re-sanitized on render even though it was sanitized at publish time —
    // defense in depth against a future sanitizer-bypass regression, see
    // spec "Abuse and failure modes" -> XSS on the public page.
    bodyHtml: version.bodyHtml ? sanitizeRichTextHtml(version.bodyHtml) : null,
    hasSourcePdf: !!version.sourceAttachmentId,
    contentHash: version.contentHash,
    consentText: CONSENT_TEXT,
    consentTextVersion: version.consentTextVersion,
    recipientName: decryptedRecipient.fullName,
    status: recipient.status,
    expiresAt: envelope.expiresAt.toISOString(),
    requiresAccessCode: !!envelope.accessCodeHash,
  })
}

const getDoc: OpenApiMethodDoc = {
  summary: 'Resolve a signing token and return the frozen document',
  description: 'Unauthenticated. Returns an identical 404 for unknown, expired, or voided tokens.',
  tags: [agreementsTag],
  responses: [{ status: 200, description: 'Document and consent disclosure.', schema: responseSchema }],
  errors: [
    { status: 401, description: 'Access code required', schema: agreementsErrorSchema },
    { status: 404, description: 'Token not available', schema: agreementsErrorSchema },
    { status: 429, description: 'Rate limited', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Public signing document',
  methods: { GET: getDoc },
}
