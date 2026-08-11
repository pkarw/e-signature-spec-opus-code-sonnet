import type { CommandBus, CommandRuntimeContext } from '@open-mercato/shared/lib/commands'
import { createRequestContainer } from '@open-mercato/shared/lib/di/container'
import { getAuthFromRequest, type AuthContext } from '@open-mercato/shared/lib/auth/server'
import { runRouteMutationGuards, type RouteMutationGuardInput } from '@open-mercato/shared/lib/crud/route-mutation-guard'
import { CrudHttpError } from '@open-mercato/shared/lib/crud/errors'
import { createLogger } from '@open-mercato/shared/lib/logger'

const logger = createLogger('agreements').child({ component: 'command-route' })

export function buildCommandContext(
  container: Awaited<ReturnType<typeof createRequestContainer>>,
  auth: NonNullable<AuthContext>,
  req: Request,
): CommandRuntimeContext {
  return {
    container,
    auth,
    organizationScope: null,
    selectedOrganizationId: auth.orgId ?? null,
    organizationIds: auth.orgId ? [auth.orgId] : null,
    request: req,
  }
}

/**
 * Shared "authenticate -> guard -> dispatch command -> map errors" path for
 * every staff-facing custom (non-`makeCrudRoute`) agreements action route
 * (publish, send, resend, void). Centralizing this once keeps the guard
 * wiring and `CrudHttpError` mapping identical across all of them.
 */
export async function dispatchAgreementsCommand<TResult>(
  req: Request,
  opts: {
    commandId: string
    resourceKind: string
    resourceId?: string | null
    operation?: RouteMutationGuardInput['operation']
    input: Record<string, unknown>
  },
): Promise<TResult> {
  const auth = await getAuthFromRequest(req)
  if (!auth?.tenantId || !auth.sub) throw new CrudHttpError(401, { error: 'Unauthorized' })
  if (!auth.orgId) throw new CrudHttpError(400, { error: 'Organization scope required' })

  const container = await createRequestContainer()

  const guardResult = await runRouteMutationGuards({
    container,
    req,
    auth: { userId: auth.sub, tenantId: auth.tenantId, organizationId: auth.orgId },
    input: {
      resourceKind: opts.resourceKind,
      resourceId: opts.resourceId ?? null,
      operation: opts.operation ?? 'custom',
      mutationPayload: opts.input,
    },
  })
  if (!guardResult.ok) throw new CrudHttpError(guardResult.errorStatus, guardResult.errorBody)

  const commandBus = container.resolve('commandBus') as CommandBus
  const ctx = buildCommandContext(container, auth, req)

  const { result } = await commandBus.execute<Record<string, unknown>, TResult>(opts.commandId, {
    input: { ...opts.input, ...(guardResult.modifiedPayload ?? {}) },
    ctx,
  })
  try {
    await guardResult.runAfterSuccess()
  } catch (err) {
    logger.warn('Mutation guard after-success callback failed', { err, commandId: opts.commandId })
  }
  return result
}

/**
 * "Dispatch command -> map errors" path for the module's anonymous public
 * routes (`/api/agreements/public/sign/[token]/sign|decline`). No staff auth,
 * no mutation guards — the trust boundary for these routes is the caller
 * already resolving the token via `resolveRecipientByToken` and building
 * `input` from that trusted result, not from unauthenticated request auth.
 */
export async function dispatchPublicAgreementsCommand<TResult>(
  req: Request,
  opts: { commandId: string; input: Record<string, unknown> },
): Promise<TResult> {
  const container = await createRequestContainer()
  const commandBus = container.resolve('commandBus') as CommandBus
  const ctx: CommandRuntimeContext = {
    container,
    auth: null,
    organizationScope: null,
    selectedOrganizationId: null,
    organizationIds: null,
    request: req,
  }
  const { result } = await commandBus.execute<Record<string, unknown>, TResult>(opts.commandId, {
    input: opts.input,
    ctx,
  })
  return result
}

export function commandRouteErrorResponse(error: unknown): Response {
  if (error instanceof CrudHttpError) {
    return Response.json(error.body, { status: error.status })
  }
  logger.error('Unhandled error in agreements command route', { err: error })
  return Response.json({ error: 'Internal server error' }, { status: 500 })
}
