import type { CommandRuntimeContext } from '@open-mercato/shared/lib/commands'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'

/**
 * Kept dependency-free of `@mikro-orm/*` on purpose: these are the only pieces
 * of command logic worth unit-testing in isolation (see
 * `commands/__tests__/agreements.scope.test.ts`), and importing the command
 * module directly pulls in MikroORM's ESM-only `import.meta.resolve`, which
 * `ts-jest`'s CommonJS transform cannot parse.
 */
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
