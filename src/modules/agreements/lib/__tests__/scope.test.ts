import { describe, it, expect } from '@jest/globals'
import type { CommandRuntimeContext } from '@open-mercato/shared/lib/commands'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { ensureScope, requireActorUserId, resolveUndoScope } from '../scope'

function buildCtx(overrides: Partial<CommandRuntimeContext> = {}): CommandRuntimeContext {
  return {
    container: {} as CommandRuntimeContext['container'],
    auth: null,
    organizationScope: null,
    selectedOrganizationId: null,
    organizationIds: null,
    ...overrides,
  } as CommandRuntimeContext
}

describe('ensureScope', () => {
  it('returns tenantId/organizationId from a fully-scoped context', () => {
    const ctx = buildCtx({
      auth: { tenantId: 'tenant-1', orgId: 'org-1' } as any,
      selectedOrganizationId: 'org-1',
    })
    expect(ensureScope(ctx)).toEqual({ tenantId: 'tenant-1', organizationId: 'org-1' })
  })

  it('falls back to auth.orgId when selectedOrganizationId is absent', () => {
    const ctx = buildCtx({ auth: { tenantId: 'tenant-1', orgId: 'org-fallback' } as any })
    expect(ensureScope(ctx)).toEqual({ tenantId: 'tenant-1', organizationId: 'org-fallback' })
  })

  it('rejects a request with no tenant in trusted context (never trusts payload scope)', () => {
    const ctx = buildCtx({ auth: null })
    expect(() => ensureScope(ctx)).toThrow(CrudHttpError)
    try {
      ensureScope(ctx)
    } catch (err) {
      expect((err as CrudHttpError).status).toBe(400)
    }
  })

  it('rejects a request with a tenant but no organization', () => {
    const ctx = buildCtx({ auth: { tenantId: 'tenant-1', orgId: null } as any })
    expect(() => ensureScope(ctx)).toThrow(CrudHttpError)
  })
})

describe('requireActorUserId', () => {
  it('reads sub first', () => {
    const ctx = buildCtx({ auth: { sub: 'user-1', userId: 'user-2' } as any })
    expect(requireActorUserId(ctx)).toBe('user-1')
  })

  it('falls back to userId when sub is absent', () => {
    const ctx = buildCtx({ auth: { userId: 'user-2' } as any })
    expect(requireActorUserId(ctx)).toBe('user-2')
  })

  it('rejects an unauthenticated context', () => {
    const ctx = buildCtx({ auth: null })
    expect(() => requireActorUserId(ctx)).toThrow(CrudHttpError)
  })
})

describe('resolveUndoScope', () => {
  it('keeps the current tenant/organization when the snapshot has none', () => {
    const ctx = buildCtx({ auth: { tenantId: 'tenant-1', orgId: 'org-1' } as any, selectedOrganizationId: 'org-1' })
    expect(resolveUndoScope(ctx)).toEqual({ tenantId: 'tenant-1', organizationId: 'org-1' })
  })

  it('rejects an undo whose snapshot tenant does not match the caller tenant', () => {
    const ctx = buildCtx({ auth: { tenantId: 'tenant-1', orgId: 'org-1' } as any, selectedOrganizationId: 'org-1' })
    expect(() => resolveUndoScope(ctx, { tenantId: 'tenant-OTHER', organizationId: 'org-1' })).toThrow(CrudHttpError)
  })

  it('rejects an undo into an organization the caller is not permitted for', () => {
    const ctx = buildCtx({
      auth: { tenantId: 'tenant-1', orgId: 'org-1' } as any,
      selectedOrganizationId: 'org-1',
      organizationIds: ['org-1'],
    })
    expect(() => resolveUndoScope(ctx, { tenantId: 'tenant-1', organizationId: 'org-OTHER' })).toThrow(CrudHttpError)
  })
})
