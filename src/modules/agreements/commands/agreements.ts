import type { CommandHandler, CommandRuntimeContext } from '@open-mercato/shared/lib/commands'
import { registerCommand } from '@open-mercato/shared/lib/commands'
import { emitCrudSideEffects, emitCrudUndoSideEffects, buildChanges, requireId } from '@open-mercato/shared/lib/commands/helpers'
import type { CrudEmitContext, CrudEventsConfig, CrudIndexerConfig } from '@open-mercato/shared/lib/crud/types'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { assertOptimisticLock } from '@open-mercato/shared/lib/crud/optimistic-lock-command'
import type { DataEngine } from '@open-mercato/shared/lib/data/engine'
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { resolveTranslations } from '@open-mercato/shared/lib/i18n/server'
import { sanitizeRichTextHtml } from '@open-mercato/shared/lib/html/sanitizeRichText'
import { Agreement } from '../data/entities'
import { agreementCreateSchema, agreementUpdateSchema } from '../data/validators'

export const AGREEMENT_ENTITY_ID = 'agreements:agreement' as const

type SerializedAgreement = {
  id: string
  title: string
  description: string | null
  bodyHtml: string | null
  status: string
  currentVersionId: string | null
  tenantId: string | null
  organizationId: string | null
}

export const agreementCrudEvents: CrudEventsConfig<Agreement> = {
  module: 'agreements',
  entity: 'agreement',
  persistent: true,
  buildPayload: (ctx: CrudEmitContext<Agreement>) => ({
    id: ctx.identifiers.id,
    tenantId: ctx.identifiers.tenantId,
    organizationId: ctx.identifiers.organizationId,
    title: ctx.entity?.title ?? null,
    status: ctx.entity?.status ?? null,
  }),
}

export const agreementCrudIndexer: CrudIndexerConfig<Agreement> = {
  entityType: AGREEMENT_ENTITY_ID,
  buildUpsertPayload: (ctx: CrudEmitContext<Agreement>) => ({
    entityType: AGREEMENT_ENTITY_ID,
    recordId: ctx.identifiers.id,
    tenantId: ctx.identifiers.tenantId,
    organizationId: ctx.identifiers.organizationId,
  }),
  buildDeletePayload: (ctx: CrudEmitContext<Agreement>) => ({
    entityType: AGREEMENT_ENTITY_ID,
    recordId: ctx.identifiers.id,
    tenantId: ctx.identifiers.tenantId,
    organizationId: ctx.identifiers.organizationId,
  }),
}

const createAgreementCommand: CommandHandler<Record<string, unknown>, Agreement> = {
  id: 'agreements.agreement.create',
  isUndoable: true,
  async execute(rawInput, ctx) {
    const parsed = agreementCreateSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const userId = requireActorUserId(ctx)
    const de = (ctx.container.resolve('dataEngine') as DataEngine)

    const agreement = await de.createOrmEntity({
      entity: Agreement,
      data: {
        title: parsed.title,
        description: parsed.description ?? null,
        bodyHtml: parsed.bodyHtml != null ? sanitizeRichTextHtml(parsed.bodyHtml) : null,
        status: 'draft',
        currentVersionId: null,
        createdByUserId: userId,
        tenantId: scope.tenantId,
        organizationId: scope.organizationId,
      },
    })

    await emitCrudSideEffects({
      dataEngine: de,
      action: 'created',
      entity: agreement,
      identifiers: { id: String(agreement.id), tenantId: scope.tenantId, organizationId: scope.organizationId },
      syncOrigin: ctx.syncOrigin,
      events: agreementCrudEvents,
      indexer: agreementCrudIndexer,
    })

    return agreement
  },
  captureAfter: (_input, result) => serializeAgreement(result),
  buildLog: async ({ result }) => {
    const { translate } = await resolveTranslations()
    return {
      actionLabel: translate('agreements.audit.agreement.create', 'Create agreement'),
      resourceKind: AGREEMENT_ENTITY_ID,
      resourceId: String(result.id),
      tenantId: result.tenantId ? String(result.tenantId) : null,
      organizationId: result.organizationId ? String(result.organizationId) : null,
      snapshotAfter: serializeAgreement(result),
    }
  },
  async undo({ logEntry, ctx }) {
    const payload = (logEntry?.commandPayload as { undo?: { after?: SerializedAgreement } } | undefined)?.undo
    const snapshot = (logEntry.snapshotAfter as SerializedAgreement | undefined) ?? payload?.after
    const id = snapshot?.id ?? logEntry.resourceId
    if (!id) throw new Error('[internal] Missing agreement id for undo')
    const scope = resolveUndoScope(ctx, snapshot)
    const de = (ctx.container.resolve('dataEngine') as DataEngine)
    const removed = await de.deleteOrmEntity({
      entity: Agreement,
      where: { id, tenantId: scope.tenantId, organizationId: scope.organizationId } as FilterQuery<Agreement>,
      soft: true,
      softDeleteField: 'deletedAt',
    })
    await emitCrudUndoSideEffects({
      dataEngine: de,
      action: 'deleted',
      entity: removed,
      identifiers: { id, tenantId: scope.tenantId, organizationId: scope.organizationId },
      syncOrigin: ctx.syncOrigin,
      events: agreementCrudEvents,
      indexer: agreementCrudIndexer,
    })
  },
}

const updateAgreementCommand: CommandHandler<Record<string, unknown>, Agreement> = {
  id: 'agreements.agreement.update',
  isUndoable: true,
  async prepare(rawInput, ctx) {
    const parsed = agreementUpdateSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const em = (ctx.container.resolve('em') as EntityManager)
    const existing = await em.findOne(Agreement, {
      id: parsed.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      deletedAt: null,
    } as FilterQuery<Agreement>)
    if (!existing) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })
    // Runs in `prepare`, which the command bus always awaits before `execute`, so a
    // stale version aborts the write instead of racing it.
    assertOptimisticLock({
      resourceKind: AGREEMENT_ENTITY_ID,
      resourceId: parsed.id,
      expected: parsed.expected_updated_at,
      current: existing.updatedAt,
    })
    return { before: serializeAgreement(existing) }
  },
  async execute(rawInput, ctx) {
    const parsed = agreementUpdateSchema.parse(rawInput)
    const scope = ensureScope(ctx)
    const de = (ctx.container.resolve('dataEngine') as DataEngine)
    const agreement = await de.updateOrmEntity({
      entity: Agreement,
      where: {
        id: parsed.id,
        tenantId: scope.tenantId,
        organizationId: scope.organizationId,
        deletedAt: null,
      } as FilterQuery<Agreement>,
      apply: (entity) => {
        if (parsed.title !== undefined) entity.title = parsed.title
        if (parsed.description !== undefined) entity.description = parsed.description ?? null
        if (parsed.bodyHtml !== undefined) entity.bodyHtml = parsed.bodyHtml != null ? sanitizeRichTextHtml(parsed.bodyHtml) : null
      },
    })
    if (!agreement) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })

    await emitCrudSideEffects({
      dataEngine: de,
      action: 'updated',
      entity: agreement,
      identifiers: { id: String(agreement.id), tenantId: scope.tenantId, organizationId: scope.organizationId },
      syncOrigin: ctx.syncOrigin,
      events: agreementCrudEvents,
      indexer: agreementCrudIndexer,
    })

    return agreement
  },
  captureAfter: (_input, result) => serializeAgreement(result),
  buildLog: async ({ result, snapshots }) => {
    const { translate } = await resolveTranslations()
    const before = snapshots.before as SerializedAgreement | undefined
    const after = serializeAgreement(result)
    const changes = buildChanges(before ?? null, after as unknown as Record<string, unknown>, ['title', 'description', 'bodyHtml', 'status'])
    return {
      actionLabel: translate('agreements.audit.agreement.update', 'Update agreement'),
      resourceKind: AGREEMENT_ENTITY_ID,
      resourceId: String(result.id),
      tenantId: result.tenantId ? String(result.tenantId) : null,
      organizationId: result.organizationId ? String(result.organizationId) : null,
      changes,
      snapshotBefore: before ?? null,
      snapshotAfter: after,
    }
  },
  async undo({ logEntry, ctx }) {
    const payload = (logEntry?.commandPayload as { undo?: { before?: SerializedAgreement } } | undefined)?.undo
    const before = (logEntry.snapshotBefore as SerializedAgreement | undefined) ?? payload?.before
    if (!before?.id) throw new Error('[internal] Missing previous snapshot for undo')
    const scope = resolveUndoScope(ctx, before)
    const de = (ctx.container.resolve('dataEngine') as DataEngine)
    const updated = await de.updateOrmEntity({
      entity: Agreement,
      where: {
        id: before.id,
        tenantId: scope.tenantId,
        organizationId: scope.organizationId,
        deletedAt: null,
      } as FilterQuery<Agreement>,
      apply: (entity) => {
        entity.title = before.title
        entity.description = before.description ?? null
        entity.bodyHtml = before.bodyHtml ?? null
        entity.status = before.status
        entity.tenantId = before.tenantId ?? scope.tenantId
        entity.organizationId = before.organizationId ?? scope.organizationId
      },
    })
    await emitCrudUndoSideEffects({
      dataEngine: de,
      action: 'updated',
      entity: updated,
      identifiers: { id: before.id, tenantId: scope.tenantId, organizationId: scope.organizationId },
      syncOrigin: ctx.syncOrigin,
      events: agreementCrudEvents,
      indexer: agreementCrudIndexer,
    })
  },
}

const deleteAgreementCommand: CommandHandler<{ body?: Record<string, unknown>; query?: Record<string, unknown> }, Agreement> = {
  id: 'agreements.agreement.delete',
  isUndoable: true,
  async prepare(input, ctx) {
    const id = requireId(input, 'agreements.errors.id_required')
    const scope = ensureScope(ctx)
    const em = (ctx.container.resolve('em') as EntityManager)
    const existing = await em.findOne(Agreement, {
      id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
      deletedAt: null,
    } as FilterQuery<Agreement>)
    if (!existing) return {}
    return { before: serializeAgreement(existing) }
  },
  async execute(input, ctx) {
    const id = requireId(input, 'agreements.errors.id_required')
    const scope = ensureScope(ctx)
    const de = (ctx.container.resolve('dataEngine') as DataEngine)
    const agreement = await de.deleteOrmEntity({
      entity: Agreement,
      where: {
        id,
        tenantId: scope.tenantId,
        organizationId: scope.organizationId,
        deletedAt: null,
      } as FilterQuery<Agreement>,
      soft: true,
      softDeleteField: 'deletedAt',
    })
    if (!agreement) throw new CrudHttpError(404, { error: 'agreements.errors.not_found' })

    await emitCrudSideEffects({
      dataEngine: de,
      action: 'deleted',
      entity: agreement,
      identifiers: { id, tenantId: scope.tenantId, organizationId: scope.organizationId },
      syncOrigin: ctx.syncOrigin,
      events: agreementCrudEvents,
      indexer: agreementCrudIndexer,
    })

    return agreement
  },
  buildLog: async ({ snapshots, input }) => {
    const { translate } = await resolveTranslations()
    const before = snapshots.before as SerializedAgreement | undefined
    const id = requireId(input, 'agreements.errors.id_required')
    return {
      actionLabel: translate('agreements.audit.agreement.delete', 'Delete agreement'),
      resourceKind: AGREEMENT_ENTITY_ID,
      resourceId: id,
      tenantId: before?.tenantId ?? null,
      organizationId: before?.organizationId ?? null,
      snapshotBefore: before ?? null,
    }
  },
  async undo({ logEntry, ctx }) {
    const before = logEntry.snapshotBefore as SerializedAgreement | undefined
    if (!before?.id) throw new Error('[internal] Missing snapshot for undo')
    const scope = resolveUndoScope(ctx, before)
    const de = (ctx.container.resolve('dataEngine') as DataEngine)
    const em = (ctx.container.resolve('em') as EntityManager)
    let restored = await em.findOne(Agreement, {
      id: before.id,
      tenantId: scope.tenantId,
      organizationId: scope.organizationId,
    } as FilterQuery<Agreement>)
    if (restored) {
      restored.deletedAt = null
      restored.title = before.title
      restored.description = before.description ?? null
      restored.bodyHtml = before.bodyHtml ?? null
      restored.status = before.status
      restored.tenantId = before.tenantId ?? scope.tenantId
      restored.organizationId = before.organizationId ?? scope.organizationId
      await em.persist(restored).flush()
    } else {
      throw new Error('[internal] Cannot redo-restore a hard-deleted agreement')
    }
    await emitCrudUndoSideEffects({
      dataEngine: de,
      action: 'updated',
      entity: restored,
      identifiers: { id: before.id, tenantId: scope.tenantId, organizationId: scope.organizationId },
      syncOrigin: ctx.syncOrigin,
      events: agreementCrudEvents,
      indexer: agreementCrudIndexer,
    })
  },
}

registerCommand(createAgreementCommand)
registerCommand(updateAgreementCommand)
registerCommand(deleteAgreementCommand)

export function resolveUndoScope(
  ctx: CommandRuntimeContext,
  snapshot?: { tenantId: string | null; organizationId: string | null },
): { tenantId: string; organizationId: string } {
  const scope = ensureScope(ctx)
  const tenantId = snapshot?.tenantId ?? scope.tenantId
  if (tenantId !== scope.tenantId) {
    throw new CrudHttpError(403, { error: 'agreements.errors.undo_scope_mismatch' })
  }
  let organizationId = scope.organizationId
  if (snapshot?.organizationId) {
    const allowed = Array.isArray(ctx.organizationIds) ? ctx.organizationIds : null
    if (allowed && allowed.length > 0 && !allowed.includes(snapshot.organizationId)) {
      throw new CrudHttpError(403, { error: 'agreements.errors.undo_scope_forbidden' })
    }
    organizationId = snapshot.organizationId
  }
  return { tenantId, organizationId }
}

function serializeAgreement(agreement: Agreement): SerializedAgreement {
  return {
    id: String(agreement.id),
    title: String(agreement.title),
    description: agreement.description ?? null,
    bodyHtml: agreement.bodyHtml ?? null,
    status: String(agreement.status),
    currentVersionId: agreement.currentVersionId ?? null,
    tenantId: agreement.tenantId ? String(agreement.tenantId) : null,
    organizationId: agreement.organizationId ? String(agreement.organizationId) : null,
  }
}

export function ensureScope(ctx: CommandRuntimeContext): { tenantId: string; organizationId: string } {
  const tenantId = ctx.auth?.tenantId ?? null
  if (!tenantId) throw new CrudHttpError(400, { error: 'agreements.errors.tenant_required' })
  const organizationId = ctx.selectedOrganizationId ?? ctx.auth?.orgId ?? null
  if (!organizationId) throw new CrudHttpError(400, { error: 'agreements.errors.organization_required' })
  return { tenantId, organizationId }
}

export function requireActorUserId(ctx: CommandRuntimeContext): string {
  const auth = ctx.auth as { sub?: string | null; userId?: string | null } | null
  const id = auth?.sub || auth?.userId
  if (!id) throw new CrudHttpError(401, { error: 'agreements.errors.actor_required' })
  return id
}
