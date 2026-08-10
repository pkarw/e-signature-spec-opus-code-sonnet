import type { EntityManager } from '@mikro-orm/postgresql'
import { createLogger } from '@open-mercato/shared/lib/logger'
import type { generateCertificateForEnvelope } from '../lib/pdf/generateCertificate'

const logger = createLogger('agreements')

export const metadata = {
  event: 'agreements.envelope.completed',
  persistent: true,
  id: 'agreements:envelope-completed-certificate',
}

type EnvelopeCompletedPayload = {
  envelopeId: string
  tenantId: string
  organizationId: string
}

type ResolverContext = {
  resolve: <T = unknown>(name: string) => T
}

/**
 * Composes the Certificate of Completion once an envelope's last signer
 * signs. Idempotent (`generateCertificateForEnvelope` no-ops if every
 * signature already carries a `certificateAttachmentId`) and failure
 * tolerant — a PDF composition failure never unwinds the signature that
 * triggered it; the legal record (the signature rows) is already durable
 * and committed by the time this subscriber runs. The certificate stays
 * regenerable via the staff regenerate action.
 */
export default async function handle(payload: EnvelopeCompletedPayload, ctx: ResolverContext) {
  if (!payload.envelopeId || !payload.tenantId || !payload.organizationId) return
  try {
    const em = ctx.resolve<EntityManager>('em')
    const generate = ctx.resolve<typeof generateCertificateForEnvelope>('agreementsCertificateGenerator')
    await generate(em, payload.envelopeId, { tenantId: payload.tenantId, organizationId: payload.organizationId })
  } catch (err) {
    logger.error('Certificate generation failed', { component: 'envelope-completed-certificate', err, envelopeId: payload.envelopeId })
  }
}
