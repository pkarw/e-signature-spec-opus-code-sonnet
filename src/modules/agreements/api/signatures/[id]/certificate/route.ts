import { z } from 'zod'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { getAuthFromRequest } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { Attachment, AttachmentPartition } from '@open-mercato/core/modules/attachments/data/entities'
import { checkAttachmentAccess } from '@open-mercato/core/modules/attachments/lib/access'
import { StorageDriverFactory } from '@open-mercato/core/modules/attachments/lib/drivers'
import { buildAttachmentContentDisposition } from '@open-mercato/core/modules/attachments/lib/security'
import type { OpenApiMethodDoc, OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AgreementSignature } from '../../../../data/entities'
import { dispatchAgreementsCommand, commandRouteErrorResponse } from '../../../../lib/commandRoute'
import type { CertificateGenerateResult } from '../../../../commands/certificate'
import { agreementsTag, agreementsErrorSchema } from '../../../openapi'

export const metadata = {
  GET: { requireAuth: true, requireFeatures: ['agreements.signatures.view'] },
  POST: { requireAuth: true, requireFeatures: ['agreements.signatures.view'] },
}

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const auth = await getAuthFromRequest(req)
  if (!auth?.tenantId || !auth.sub) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (!auth.orgId) return Response.json({ error: 'Organization scope required' }, { status: 400 })

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager
  const scope = { tenantId: auth.tenantId, organizationId: auth.orgId }

  const signature = await em.findOne(AgreementSignature, { id, ...scope } as FilterQuery<AgreementSignature>)
  if (!signature) return Response.json({ error: 'agreements.errors.not_found' }, { status: 404 })
  if (!signature.certificateAttachmentId) {
    return Response.json({ error: 'agreements.errors.certificate_pending' }, { status: 409 })
  }

  const attachment = await em.findOne(Attachment, { id: signature.certificateAttachmentId, ...scope } as FilterQuery<Attachment>)
  if (!attachment) return Response.json({ error: 'agreements.errors.not_found' }, { status: 404 })
  const partition = await em.findOne(AttachmentPartition, { code: attachment.partitionCode })
  if (!partition) return Response.json({ error: 'agreements.errors.not_found' }, { status: 404 })

  const access = checkAttachmentAccess(auth, attachment, partition)
  if (!access.ok) return Response.json({ error: 'Forbidden' }, { status: access.status })

  const driverFactory = new StorageDriverFactory(em)
  const driver = await driverFactory.resolveForPartition(attachment.partitionCode, scope)
  const { buffer } = await driver.read(attachment.partitionCode, attachment.storagePath)

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': buildAttachmentContentDisposition(attachment.fileName, 'inline'),
      'Content-Length': String(attachment.fileSize),
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const auth = await getAuthFromRequest(req)
  if (!auth?.tenantId || !auth.sub) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (!auth.orgId) return Response.json({ error: 'Organization scope required' }, { status: 400 })

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager
  const scope = { tenantId: auth.tenantId, organizationId: auth.orgId }

  const signature = await em.findOne(AgreementSignature, { id, ...scope } as FilterQuery<AgreementSignature>)
  if (!signature) return Response.json({ error: 'agreements.errors.not_found' }, { status: 404 })

  try {
    const result = await dispatchAgreementsCommand<CertificateGenerateResult>(req, {
      commandId: 'agreements.certificate.generate',
      resourceKind: 'agreements:agreement_certificate',
      resourceId: signature.envelopeId,
      operation: 'update',
      input: { envelopeId: signature.envelopeId },
    })
    return Response.json({ ok: true, ...result })
  } catch (error) {
    return commandRouteErrorResponse(error)
  }
}

const responseSchema = z.object({ ok: z.literal(true), attachmentId: z.string().uuid(), regenerated: z.boolean() })

const getDoc: OpenApiMethodDoc = {
  summary: 'Download a signature evidence certificate',
  tags: [agreementsTag],
  responses: [{ status: 200, description: 'Certificate PDF stream.', schema: z.string() }],
  errors: [
    { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
    { status: 403, description: 'Forbidden', schema: agreementsErrorSchema },
    { status: 404, description: 'Not found', schema: agreementsErrorSchema },
    { status: 409, description: 'Certificate not generated yet', schema: agreementsErrorSchema },
  ],
}

const postDoc: OpenApiMethodDoc = {
  summary: 'Regenerate a certificate for the signature\'s envelope',
  tags: [agreementsTag],
  responses: [{ status: 200, description: 'Regenerated.', schema: responseSchema }],
  errors: [
    { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
    { status: 404, description: 'Not found', schema: agreementsErrorSchema },
    { status: 409, description: 'Envelope not completed', schema: agreementsErrorSchema },
  ],
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Signature certificate',
  methods: { GET: getDoc, POST: postDoc },
}
