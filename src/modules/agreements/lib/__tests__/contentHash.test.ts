import { describe, it, expect } from '@jest/globals'
import { computeAgreementContentHash } from '../contentHash'

describe('computeAgreementContentHash', () => {
  it('produces a 64-character lowercase hex SHA-256 digest', () => {
    const hash = computeAgreementContentHash({ title: 'Contractor NDA', bodyHtml: '<p>Body</p>', sourcePdfSha256: null })
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('is deterministic for identical input', () => {
    const input = { title: 'Contractor NDA', bodyHtml: '<p>Body</p>', sourcePdfSha256: null }
    expect(computeAgreementContentHash(input)).toBe(computeAgreementContentHash({ ...input }))
  })

  it('changes when the title changes', () => {
    const base = { title: 'Contractor NDA', bodyHtml: '<p>Body</p>', sourcePdfSha256: null }
    const changed = { ...base, title: 'Contractor NDA v2' }
    expect(computeAgreementContentHash(base)).not.toBe(computeAgreementContentHash(changed))
  })

  it('changes when the body changes', () => {
    const base = { title: 'Contractor NDA', bodyHtml: '<p>Body</p>', sourcePdfSha256: null }
    const changed = { ...base, bodyHtml: '<p>Different body</p>' }
    expect(computeAgreementContentHash(base)).not.toBe(computeAgreementContentHash(changed))
  })

  it('changes when the source PDF hash changes', () => {
    const base = { title: 'Contractor NDA', bodyHtml: null, sourcePdfSha256: 'a'.repeat(64) }
    const changed = { ...base, sourcePdfSha256: 'b'.repeat(64) }
    expect(computeAgreementContentHash(base)).not.toBe(computeAgreementContentHash(changed))
  })

  it('is independent of caller object-literal key order', () => {
    const a = computeAgreementContentHash({ title: 'X', bodyHtml: 'Y', sourcePdfSha256: null })
    const b = computeAgreementContentHash({ sourcePdfSha256: null, bodyHtml: 'Y', title: 'X' } as any)
    expect(a).toBe(b)
  })
})
