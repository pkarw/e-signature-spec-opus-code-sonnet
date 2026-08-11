import type { CommandHandler } from '@open-mercato/shared/lib/commands'
import { registerCommand } from '@open-mercato/shared/lib/commands'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { resolveTranslations } from '@open-mercato/shared/lib/i18n/server'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { z } from 'zod'
import { AgreementEnvelope, AgreementAuditEvent } from '../data/entities'
import { generateCertificateForEnvelope } from '../lib/pdf/generateCertificate'
import { ensureScope, requireActorUserId } from '../lib/scope'

export const certificateGenerateSchema = z.object({
  envelopeId: z.string().uuid(),
})

export type CertificateGenerateResult = {
  attachmentId: string
  regenerated: boolean
}

/**
 * Staff-triggered (re)generation. The automatic path — the same
 * `generateCertificateForEnvelope` call — runs from
 * `subscribers/envelope-completed-certificate.ts` on
 * `agreements.envelope.completed`; this command exists for the explicit
 * "regenerate" action, always forcing a fresh compose even if a
 * certificate already exists (a version/evidence review might want a
 * clean re-render without waiting for another completion event, which
 * can only ever fire once per envelope).
 */
const generateCertificateCommand: CommandHandler<Record<string, unknown>, CertificateGenerateResult> = {
  id: 'agreements.certificate.generate',
  isUndoable: false,
  async execute(rawInput, ctx) {
    const parsed = certificateGenerateSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const userId = requireActorUserId(ctx)
    const em = (ctx.container.resolve('em') as EntityManager)

    const envelope = await em.findOne(AgreementEnvelope, {
      id: parsed.envelopeId,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    } as FilterQuery<AgreementEnvelope>)
    if (!envelope) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    if (envelope.status !== 'completed') throw new CrudHttpError(409, { error: 'agreements.errors.certificate_pending' })

    const result = await generateCertificateForEnvelope(em, envelope.id, scope, { force: true })
    if (!result) throw new CrudHttpError(409, { error: 'agreements.errors.certificate_pending' })

    await em.persist(em.create(AgreementAuditEvent, {
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      envelopeId: envelope.id,
      recipientId: null,
      eventType: 'certificate_generated',
      actorType: 'staff',
      actorRef: userId,
      ip: null,
      userAgent: null,
      metadata: { regenerated: result.regenerated },
      occurredAt: new Date(),
    })).flush()

    return result
  },
  buildLog: async ({ result, input }) => {
    const { translate } = await resolveTranslations()
    const parsed = certificateGenerateSchema.parse(input)
    return {
      actionLabel: translate('agreements.audit.certificate.generate', 'Regenerate certificate'),
      resourceKind: 'agreements:agreement_certificate',
      resourceId: parsed.envelopeId,
      snapshotAfter: result,
    }
  },
}

registerCommand(generateCertificateCommand)
