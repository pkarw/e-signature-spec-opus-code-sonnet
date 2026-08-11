import { getCachedRateLimiterService } from '@open-mercato/core/bootstrap'
import { checkRateLimit, getClientIp } from '@open-mercato/shared/lib/ratelimit/helpers'
import { readEndpointRateLimitConfig } from '@open-mercato/shared/lib/ratelimit/config'
import type { RateLimitConfig } from '@open-mercato/shared/lib/ratelimit/types'

/**
 * Public-route rate limiting for `/api/agreements/public/sign/*`. Fails open
 * (never blocks a legitimate signer) when the rate limiter service itself is
 * unavailable — matching `auth/lib/rateLimitCheck.ts`'s precedent — but every
 * call site here is on the module's ONLY unauthenticated write/read surface,
 * so the limiter is otherwise always consulted.
 */
export async function checkPublicRateLimit(
  req: Request,
  config: RateLimitConfig,
  keySuffix: string,
) {
  const rateLimiterService = getCachedRateLimiterService()
  if (!rateLimiterService) return null

  const clientIp = getClientIp(req, rateLimiterService.trustProxyDepth)
  const key = `${clientIp ?? 'unknown'}:${keySuffix}`
  return checkRateLimit(rateLimiterService, config, key, 'Too many requests. Please try again later.')
}

export const publicReadRateLimitConfig = () =>
  readEndpointRateLimitConfig('AGREEMENTS_PUBLIC_READ', { points: 60, duration: 60, keyPrefix: 'agreements-read' })

export const publicAccessCodeRateLimitConfig = () =>
  readEndpointRateLimitConfig('AGREEMENTS_PUBLIC_ACCESS', { points: 5, duration: 3600, blockDuration: 3600, keyPrefix: 'agreements-access' })

export const publicSignRateLimitConfig = () =>
  readEndpointRateLimitConfig('AGREEMENTS_PUBLIC_SIGN', { points: 10, duration: 3600, keyPrefix: 'agreements-sign' })
