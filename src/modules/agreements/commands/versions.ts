import type { CommandHandler } from '@open-mercato/shared/lib/commands'
import { registerCommand } from '@open-mercato/shared/lib/commands'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { assertOptimisticLock } from '@open-mercato/shared/lib/crud/optimistic-lock-command'
import { withAtomicFlush } from '@open-mercato/shared/lib/commands/flush'
import { resolveTranslations } from '@open-mercato/shared/lib/i18n/server'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { Agreement, AgreementVersion } from '../data/entities'
import { Attachment } from '@open-mercato/core/modules/attachments/data/entities'
import { agreementPublishSchema } from '../data/validators'
import { computeAgreementContentHash } from '../lib/contentHash'
import { resolveSourcePdfHash } from '../lib/sourcePdf'
import { emitAgreementsEvent } from '../events'
import { ensureScope, requireActorUserId } from '../lib/scope'
import { AGREEMENT_ENTITY_ID } from './agreements'

const CONSENT_TEXT_VERSION = 'agreements.consent.v1'

export type PublishResult = {
  agreementId: string
  versionId: string
  versionNumber: number
  contentHash: string
}

/**
 * Freezes the agreement's current draft content into a new immutable
 * `AgreementVersion`. There is no corresponding update/delete command — see
 * `data/entities.ts` and the spec's "Domain Vocabulary" -> Version.
 */
const publishAgreementVersionCommand: CommandHandler<Record<string, unknown>, PublishResult> = {
  id: 'agreements.version.publish',
  isUndoable: false,
  async execute(rawInput, ctx) {
    const parsed = agreementPublishSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const userId = requireActorUserId(ctx)
    const em = (ctx.container.resolve('em') as EntityManager)

    const agreement = await em.findOne(Agreement, {
      id: parsed.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      deletedAt: null,
    } as FilterQuery<Agreement>)
    if (!agreement) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })

    assertOptimisticLock({
      resourceKind: AGREEMENT_ENTITY_ID,
      resourceId: parsed.id,
      expected: parsed.expected_updated_at,
      current: agreement.updatedAt,
    })

    const bodyHtml = agreement.bodyHtml ?? null
    // Auto-picks the most recently uploaded attachment on this record as the
    // source PDF. Good enough for a single-PDF-per-agreement Phase 1; an
    // explicit picker for multiple candidate uploads is future UI work.
    const sourceAttachment = await em.findOne(
      Attachment,
      {
        entityId: AGREEMENT_ENTITY_ID,
        recordId: parsed.id,
        tenantId: scope.tenantId,
        organizationId: scope.organizationId,
      } as FilterQuery<Attachment>,
      { orderBy: { createdAt: 'desc' } as never },
    )

    if (!bodyHtml && !sourceAttachment) {
      throw new CrudHttpError(400, { error: 'agreements.errors.agreement_empty' })
    }

    const sourcePdfSha256 = sourceAttachment
      ? await resolveSourcePdfHash(em, String(sourceAttachment.id), ctx.auth!, scope)
      : null

    const contentHash = computeAgreementContentHash({
      title: agreement.title,
      bodyHtml,
      sourcePdfSha256,
    })

    const lastVersion = await em.findOne(
      AgreementVersion,
      { agreementId: parsed.id, tenantId: scope.tenantId, organizationId: scope.organizationId } as FilterQuery<AgreementVersion>,
      { orderBy: { versionNumber: 'desc' } as never },
    )
    if (lastVersion && lastVersion.contentHash === contentHash) {
      throw new CrudHttpError(409, { error: 'agreements.errors.version_unchanged' })
    }

    const nextVersionNumber = (lastVersion?.versionNumber ?? 0) + 1
    const version = em.create(AgreementVersion, {
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      agreementId: parsed.id,
      versionNumber: nextVersionNumber,
      titleSnapshot: agreement.title,
      bodyHtml,
      sourceAttachmentId: sourceAttachment ? String(sourceAttachment.id) : null,
      sourcePdfSha256,
      contentHash,
      consentTextVersion: CONSENT_TEXT_VERSION,
      publishedAt: new Date(),
      publishedByUserId: userId,
    })

    await withAtomicFlush(em, [
      () => { em.persist(version) },
      () => {
        agreement.status = 'published'
        agreement.currentVersionId = version.id
      },
    ], { transaction: true })

    await emitAgreementsEvent('agreements.version.published', {
      agreementId: parsed.id,
      versionId: version.id,
      versionNumber: nextVersionNumber,
      contentHash,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    })

    return {
      agreementId: parsed.id,
      versionId: version.id,
      versionNumber: nextVersionNumber,
      contentHash,
    }
  },
  buildLog: async ({ input, result }) => {
    const { translate } = await resolveTranslations()
    const parsed = agreementPublishSchema.parse(input)
    return {
      actionLabel: translate('agreements.audit.version.publish', 'Publish agreement version'),
      resourceKind: AGREEMENT_ENTITY_ID,
      resourceId: parsed.id,
      snapshotAfter: result,
    }
  },
}

registerCommand(publishAgreementVersionCommand)
