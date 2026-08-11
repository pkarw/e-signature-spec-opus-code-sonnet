import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { Attachment } from '@open-mercato/core/modules/attachments/data/entities'
import { StorageDriverFactory } from '@open-mercato/core/modules/attachments/lib/drivers'
import { createLogger } from '@open-mercato/shared/lib/logger'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { resolveRecipientByToken, uniformNotAvailableResponse } from '../../../../../lib/publicToken'
import { verifySigningSessionCookie } from '../../../../../lib/signingSession'
import { checkPublicRateLimit, publicReadRateLimitConfig } from '../../../../../lib/publicRateLimit'
import { agreementsTag, agreementsErrorSchema } from '../../../../openapi'

const logger = createLogger('agreements').child({ component: 'public-document-route' })

export const metadata = {
  GET: { requireAuth: false },
}

export async function GET(req: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params

  const limited = await checkPublicRateLimit(req, publicReadRateLimitConfig(), token)
  if (limited) return limited

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager

  const resolved = await resolveRecipientByToken(em, token)
  if (!resolved) return uniformNotAvailableResponse()
  const { recipient, envelope, version } = resolved

  if (envelope.accessCodeHash && !verifySigningSessionCookie(req.headers.get('cookie'), recipient.tokenHash)) {
    return Response.json({ error: 'access_code_required' }, { status: 401 })
  }
  if (!version.sourceAttachmentId) return uniformNotAvailableResponse()

  // Token-guarded, not `checkAttachmentAccess` (that gate is for authenticated
  // staff/partition-public reads). The token already proved the caller may
  // see this exact version; confirm the attachment belongs to the same
  // tenant/organization as the resolved recipient and stream it directly —
  // the source PDF itself is never placed on a public attachment partition.
  const attachment = await em.findOne(Attachment, {
    id: version.sourceAttachmentId,
    tenantId: recipient.tenantId,
    organizationId: recipient.organizationId,
  } as FilterQuery<Attachment>)
  if (!attachment) return uniformNotAvailableResponse()

  const driverFactory = new StorageDriverFactory(em)
  const driver = await driverFactory.resolveForPartition(attachment.partitionCode, {
    tenantId: recipient.tenantId,
    organizationId: recipient.organizationId,
  })
  let buffer: Buffer
  try {
    const result = await driver.read(attachment.partitionCode, attachment.storagePath)
    buffer = result.buffer
  } catch (err) {
    logger.error('Failed to read source PDF for public signing view', { err, attachmentId: attachment.id })
    return uniformNotAvailableResponse()
  }

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  })
}

const getDoc: OpenApiMethodDoc = {
  summary: 'Stream the frozen source PDF for a signing token',
  description: 'Unauthenticated, token-guarded. Never served from a public attachment partition.',
  tags: [agreementsTag],
  responses: [{ status: 200, description: 'PDF bytes.' }],
  errors: [
    { status: 401, description: 'Access code required', schema: agreementsErrorSchema },
    { status: 404, description: 'Token not available or no source PDF', schema: agreementsErrorSchema },
    { status: 429, description: 'Rate limited', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Public signing document PDF',
  methods: { GET: getDoc },
}
