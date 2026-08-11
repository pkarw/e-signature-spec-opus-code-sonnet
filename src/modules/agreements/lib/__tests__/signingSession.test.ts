import { describe, it, expect } from '@jest/globals'
import { buildSigningSessionCookie, verifySigningSessionCookie, SIGNING_SESSION_COOKIE_NAME } from '../signingSession'
import { hashSigningToken, generateSigningToken } from '../tokens'

function cookieHeaderFor(value: string): string {
  return `${SIGNING_SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`
}

describe('signing session cookie', () => {
  it('round-trips: a cookie built for a token verifies against that same token', () => {
    const tokenHash = hashSigningToken(generateSigningToken())
    const cookie = buildSigningSessionCookie(tokenHash)
    expect(verifySigningSessionCookie(cookieHeaderFor(cookie.value), tokenHash)).toBe(true)
  })

  it('rejects a cookie presented for a different token', () => {
    const tokenHashA = hashSigningToken(generateSigningToken())
    const tokenHashB = hashSigningToken(generateSigningToken())
    const cookie = buildSigningSessionCookie(tokenHashA)
    expect(verifySigningSessionCookie(cookieHeaderFor(cookie.value), tokenHashB)).toBe(false)
  })

  it('rejects a tampered signature', () => {
    const tokenHash = hashSigningToken(generateSigningToken())
    const cookie = buildSigningSessionCookie(tokenHash)
    const [hash, exp] = cookie.value.split('.')
    const tampered = `${hash}.${exp}.deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef`
    expect(verifySigningSessionCookie(cookieHeaderFor(tampered), tokenHash)).toBe(false)
  })

  it('rejects an expired session', () => {
    const tokenHash = hashSigningToken(generateSigningToken())
    const cookie = buildSigningSessionCookie(tokenHash)
    const [hash] = cookie.value.split('.')
    const expiredValue = `${hash}.${Date.now() - 1000}.forcedsignaturewonteververifyanyway000000000000000000000000000`
    expect(verifySigningSessionCookie(cookieHeaderFor(expiredValue), tokenHash)).toBe(false)
  })

  it('returns false when no cookie header is present', () => {
    expect(verifySigningSessionCookie(null, hashSigningToken(generateSigningToken()))).toBe(false)
  })

  it('returns false when the cookie is absent from a header carrying other cookies', () => {
    expect(verifySigningSessionCookie('other_cookie=abc; another=xyz', hashSigningToken(generateSigningToken()))).toBe(false)
  })
})
