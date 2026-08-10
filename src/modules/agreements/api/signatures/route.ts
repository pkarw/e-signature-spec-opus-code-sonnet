import { z } from 'zod'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { getAuthFromRequest } from '@open-mercato/shared/lib/auth/server'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { findWithDecryption } from '@open-mercato/shared/lib/encryption/find'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import { AgreementSignature } from '../../data/entities'
import { agreementsTag, agreementsErrorSchema, createAgreementsPagedListResponseSchema } from '../openapi'

export const metadata = {
  GET: { requireAuth: true, requireFeatures: ['agreements.signatures.view'] },
}

const querySchema = z.object({ envelopeId: z.string().uuid() })

const signatureItemSchema = z.object({
  id: z.string().uuid(),
  recipientId: z.string().uuid(),
  signatureMethod: z.string(),
  typedName: z.string().nullable(),
  signatureImageAttachmentId: z.string().uuid().nullable(),
  signedDocumentHash: z.string(),
  consentTextVersion: z.string(),
  consentedAt: z.string(),
  signedAt: z.string(),
  signerIp: z.string(),
  signerUserAgent: z.string(),
  certificateAttachmentId: z.string().uuid().nullable(),
})
type SignatureItem = z.infer<typeof signatureItemSchema>

export async function GET(req: Request) {
  const auth = await getAuthFromRequest(req)
  if (!auth?.tenantId || !auth.sub) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (!auth.orgId) return Response.json({ error: 'Organization scope required' }, { status: 400 })

  const url = new URL(req.url)
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams))
  if (!parsed.success) return Response.json({ error: 'Invalid query' }, { status: 400 })

  const container = await createRequestContainer()
  const em = container.resolve('em') as EntityManager
  const scope = { tenantId: auth.tenantId, organizationId: auth.orgId }

  const signatures = await findWithDecryption(
    em,
    AgreementSignature,
    { envelopeId: parsed.data.envelopeId, tenantId: scope.tenantId, organizationId: scope.organizationId } as FilterQuery<AgreementSignature>,
    { orderBy: { signedAt: 'asc' } },
    scope,
  )

  const items: SignatureItem[] = signatures.map((s) => ({
    id: String(s.id),
    recipientId: s.recipientId,
    signatureMethod: s.signatureMethod,
    typedName: s.typedName ?? null,
    signatureImageAttachmentId: s.signatureImageAttachmentId ?? null,
    signedDocumentHash: s.signedDocumentHash,
    consentTextVersion: s.consentTextVersion,
    consentedAt: s.consentedAt.toISOString(),
    signedAt: s.signedAt.toISOString(),
    signerIp: s.signerIp,
    signerUserAgent: s.signerUserAgent,
    certificateAttachmentId: s.certificateAttachmentId ?? null,
  }))

  return Response.json({ items, total: items.length, page: 1, pageSize: items.length })
}

export const openApi: OpenApiRouteDoc = {
  tag: agreementsTag,
  summary: 'Envelope signature evidence',
  methods: {
    GET: {
      summary: 'List captured signatures for one envelope',
      description: 'Decrypted evidence for staff review, including signer IP and typed name.',
      tags: [agreementsTag],
      query: querySchema,
      responses: [
        { status: 200, description: 'Signatures.', schema: createAgreementsPagedListResponseSchema(signatureItemSchema) },
      ],
      errors: [
        { status: 400, description: 'Invalid query', schema: agreementsErrorSchema },
        { status: 401, description: 'Authentication required', schema: agreementsErrorSchema },
      ],
    },
  },
}
