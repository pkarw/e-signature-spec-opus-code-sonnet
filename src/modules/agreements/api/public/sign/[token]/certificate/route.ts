import { z } from 'zod'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { Attachment, AttachmentPartition } from '@open-mercato/core/modules/attachments/data/entities'
import { StorageDriverFactory } from '@open-mercato/core/modules/attachments/lib/drivers'
import { buildAttachmentContentDisposition } from '@open-mercato/core/modules/attachments/lib/security'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AgreementSignature } from '../../../../../data/entities'
import { resolveRecipientByToken, uniformNotAvailableResponse } from '../../../../../lib/publicToken'
import { verifySigningSessionCookie } from '../../../../../lib/signingSession'
import { checkPublicRateLimit, publicReadRateLimitConfig } from '../../../../../lib/publicRateLimit'
import { agreementsTag, agreementsErrorSchema } from '../../../../openapi'

export const metadata = {
  GET: { requireAuth: false },
}

/**
 * Anonymous route, mirroring `/document`'s reasoning: `checkAttachmentAccess`
 * needs an `AuthContext` this request never has. Trust is established the
 * same way — `resolveRecipientByToken` proves the caller IS this recipient
 * — then the route confirms the certificate attachment's own scope matches
 * before streaming, exactly as `/document` does for the source PDF.
 */
export async function GET(req: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params

  const limited = await checkPublicRateLimit(req, publicReadRateLimitConfig(), token)
  if (limited) return limited

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager

  const resolved = await resolveRecipientByToken(em, token)
  if (!resolved) return uniformNotAvailableResponse()
  const { recipient, envelope } = resolved

  if (envelope.accessCodeHash) {
    const hasSession = verifySigningSessionCookie(req.headers.get('cookie'), recipient.tokenHash)
    if (!hasSession) return Response.json({ error: 'access_code_required' }, { status: 401 })
  }

  const scope = { tenantId: recipient.tenantId, organizationId: recipient.organizationId }
  const signature = await em.findOne(AgreementSignature, { recipientId: recipient.id, ...scope } as FilterQuery<AgreementSignature>)
  if (!signature?.certificateAttachmentId) {
    return Response.json({ error: 'agreements.errors.certificate_pending' }, { status: 409 })
  }

  const attachment = await em.findOne(Attachment, { id: signature.certificateAttachmentId, ...scope } as FilterQuery<Attachment>)
  if (!attachment || attachment.tenantId !== scope.tenantId || attachment.organizationId !== scope.organizationId) {
    return uniformNotAvailableResponse()
  }
  const partition = await em.findOne(AttachmentPartition, { code: attachment.partitionCode })
  if (!partition) return uniformNotAvailableResponse()

  const driverFactory = new StorageDriverFactory(em)
  const driver = await driverFactory.resolveForPartition(attachment.partitionCode, scope)
  const { buffer } = await driver.read(attachment.partitionCode, attachment.storagePath)

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': buildAttachmentContentDisposition(attachment.fileName, 'inline'),
      'Content-Length': String(attachment.fileSize),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

const getDoc: OpenApiMethodDoc = {
  summary: "Download the signer's own certificate of completion",
  description: 'Unauthenticated. Uniform 404 until the certificate exists; 409 while the envelope is not yet completed.',
  tags: [agreementsTag],
  responses: [{ status: 200, description: 'Certificate PDF stream.', schema: z.string() }],
  errors: [
    { status: 401, description: 'Access code required', schema: agreementsErrorSchema },
    { status: 404, description: 'Token not available', schema: agreementsErrorSchema },
    { status: 409, description: 'Certificate not generated yet', schema: agreementsErrorSchema },
    { status: 429, description: 'Rate limited', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Public certificate download',
  methods: { GET: getDoc },
}
