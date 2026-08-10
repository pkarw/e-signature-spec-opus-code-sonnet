import { createHmac } from 'node:crypto'
import { constantTimeEqualHex } from './tokens'

const COOKIE_NAME = 'om_agsess'
const SESSION_TTL_MS = 30 * 60 * 1000

const DEV_ONLY_SECRET = 'om-agreements-session-dev-only-secret'

function resolveSessionSecret(): string {
  return (
    process.env.AUTH_TOKEN_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.JWT_SECRET ||
    DEV_ONLY_SECRET
  )
}

function sign(tokenHash: string, expMs: number): string {
  return createHmac('sha256', resolveSessionSecret()).update(`${tokenHash}.${expMs}`).digest('hex')
}

/**
 * Value carries the token it authorizes plus its own expiry + signature, so
 * one cookie name is enough regardless of which recipient link the browser
 * last unlocked with an access code.
 */
export function buildSigningSessionCookie(tokenHash: string): { name: string; value: string; maxAgeSeconds: number } {
  const expMs = Date.now() + SESSION_TTL_MS
  const value = `${tokenHash}.${expMs}.${sign(tokenHash, expMs)}`
  return { name: COOKIE_NAME, value, maxAgeSeconds: Math.floor(SESSION_TTL_MS / 1000) }
}

export function verifySigningSessionCookie(cookieHeader: string | null, tokenHash: string): boolean {
  if (!cookieHeader) return false
  const match = cookieHeader.split(';').map((p) => p.trim()).find((p) => p.startsWith(`${COOKIE_NAME}=`))
  if (!match) return false
  const raw = decodeURIComponent(match.slice(COOKIE_NAME.length + 1))
  const parts = raw.split('.')
  if (parts.length !== 3) return false
  const [cookieTokenHash, expMsRaw, sig] = parts
  if (cookieTokenHash !== tokenHash) return false
  const expMs = Number(expMsRaw)
  if (!Number.isFinite(expMs) || Date.now() > expMs) return false
  return constantTimeEqualHex(sig, sign(tokenHash, expMs))
}

export const SIGNING_SESSION_COOKIE_NAME = COOKIE_NAME
