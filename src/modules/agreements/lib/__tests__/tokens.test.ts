import { describe, it, expect } from '@jest/globals'
import {
  generateSigningToken,
  hashSigningToken,
  generateAccessCode,
  hashAccessCode,
  constantTimeEqualHex,
} from '../tokens'

describe('generateSigningToken', () => {
  it('produces 64 hex characters (256 bits)', () => {
    expect(generateSigningToken()).toMatch(/^[0-9a-f]{64}$/)
  })

  it('is unique across calls', () => {
    const seen = new Set(Array.from({ length: 20 }, () => generateSigningToken()))
    expect(seen.size).toBe(20)
  })
})

describe('hashSigningToken', () => {
  it('is deterministic for the same raw token', () => {
    const raw = generateSigningToken()
    expect(hashSigningToken(raw)).toBe(hashSigningToken(raw))
  })

  it('produces different hashes for different tokens', () => {
    expect(hashSigningToken(generateSigningToken())).not.toBe(hashSigningToken(generateSigningToken()))
  })

  it('never returns the raw token as its own hash', () => {
    const raw = generateSigningToken()
    expect(hashSigningToken(raw)).not.toBe(raw)
  })
})

describe('generateAccessCode / hashAccessCode', () => {
  it('generates an 8-character uppercase hex code', () => {
    expect(generateAccessCode()).toMatch(/^[0-9A-F]{8}$/)
  })

  it('hashes case-insensitively (matches DocuSign-style access-code UX)', () => {
    expect(hashAccessCode('ab12cd34')).toBe(hashAccessCode('AB12CD34'))
  })

  it('hashes surrounding whitespace away', () => {
    expect(hashAccessCode('  AB12CD34  ')).toBe(hashAccessCode('AB12CD34'))
  })

  it('produces different hashes for different codes', () => {
    expect(hashAccessCode('AAAAAAAA')).not.toBe(hashAccessCode('BBBBBBBB'))
  })
})

describe('constantTimeEqualHex', () => {
  it('returns true for identical digests', () => {
    const hash = hashSigningToken(generateSigningToken())
    expect(constantTimeEqualHex(hash, hash)).toBe(true)
  })

  it('returns false for different digests', () => {
    expect(constantTimeEqualHex(hashSigningToken('a'), hashSigningToken('b'))).toBe(false)
  })

  it('returns false rather than throwing on length mismatch', () => {
    expect(constantTimeEqualHex('short', hashSigningToken('x'))).toBe(false)
  })
})
