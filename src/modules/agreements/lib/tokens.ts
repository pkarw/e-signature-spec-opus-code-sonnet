import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { createLogger } from '@open-mercato/shared/lib/logger'

/**
 * Q-012 resolution (see spec "Open Questions"): the installed `auth` module's
 * `generateAuthToken`/`hashAuthToken` (auth/lib/tokenHash.ts) are not an
 * established cross-module import — no other module reaches into
 * `auth/lib/*`, and contracts.md bans cross-module internals reuse without a
 * declared seam. This module owns an equivalent, independent implementation
 * instead, mirroring the same security posture (256-bit random token, HMAC
 * keyed on the app secret rather than a bare hash, same env fallback chain).
 */

const logger = createLogger('agreements').child({ component: 'tokens' })

const DEV_ONLY_SECRET = 'om-agreements-token-dev-only-secret'
let missingSecretWarned = false

function resolveTokenSecret(): string {
  const secret =
    process.env.AUTH_TOKEN_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.JWT_SECRET
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        '[internal] No AUTH_TOKEN_SECRET/AUTH_SECRET/NEXTAUTH_SECRET/JWT_SECRET set. ' +
        'Refusing to start in production without a signing-request token secret.',
      )
    }
    if (!missingSecretWarned) {
      missingSecretWarned = true
      logger.warn('No token secret set — using insecure dev-only default. Set one before deploying to production.')
    }
    return DEV_ONLY_SECRET
  }
  return secret
}

/** 256 bits of entropy, hex-encoded. Never persisted — only its hash is stored. */
export function generateSigningToken(): string {
  return randomBytes(32).toString('hex')
}

export function hashSigningToken(rawToken: string): string {
  return createHmac('sha256', resolveTokenSecret()).update(rawToken).digest('hex')
}

/** Shared per-envelope access code: shorter, human-typeable, still hashed at rest. */
export function generateAccessCode(): string {
  return randomBytes(4).toString('hex').toUpperCase()
}

export function hashAccessCode(code: string): string {
  return createHmac('sha256', resolveTokenSecret()).update(code.trim().toUpperCase()).digest('hex')
}

/** Constant-time comparison of two fixed-length hex digests. */
export function constantTimeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}
