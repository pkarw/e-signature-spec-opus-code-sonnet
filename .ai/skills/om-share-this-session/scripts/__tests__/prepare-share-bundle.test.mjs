// Regression tests for the sanitizer bugs fixed alongside the automatic
// Claude Code session resolver. Run with: node --test .ai/skills/om-share-this-session/scripts/__tests__/
//
// Not wired into `yarn test` (Jest) — these are plain ESM scripts outside
// `src/`, with zero dependencies, so Node's built-in test runner is the
// right tool rather than extending the app's Jest config to reach into
// `.ai/skills/**`.

import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { sanitizeNode, withMarkersProtected, pseudonym, createResidualScanState } from '../prepare-share-bundle.mjs'

function freshState() {
  return {
    customLiterals: [],
    projectRootPattern: null,
    homePattern: null,
    pseudonymSalt: randomBytes(32),
    redactions: { secrets: 0, pii: 0, paths: 0, dangerous: 0, identifiers: 0, custom: 0 },
  }
}

test('two sibling UUID-shaped keys sanitize to distinct keys (no duplicate-key collision)', () => {
  const state = freshState()
  const input = {
    '11111111-1111-4111-8111-111111111111': { note: 'first' },
    '22222222-2222-4222-8222-222222222222': { note: 'second' },
  }
  // sanitizeNode throws ("Sanitization produced duplicate object keys.") if
  // this regresses back to a flat, non-unique marker per redaction category.
  const sanitized = sanitizeNode(input, '', state)
  assert.equal(Object.keys(sanitized).length, 2)
})

test('sanitization is idempotent even when a marker is produced mid-pass (no nested markers)', () => {
  const state = freshState()
  // A UUID immediately followed by a long digit run reproduces the bug
  // where the phone-number pattern, later in the chain, matched inside the
  // hex digest a prior pattern had just emitted.
  const input = { text: 'id 11111111-1111-4111-8111-111111111111 then 5551234567890 more text' }
  const pass1 = sanitizeNode(input, '', state)
  const scanState = createResidualScanState(state)
  const pass2 = sanitizeNode(pass1, '', scanState)
  assert.deepEqual(pass2, pass1, 'a second sanitize pass must not change already-sanitized output')
  assert.doesNotMatch(JSON.stringify(pass1), /«redacted:[a-z0-9-]*«/, 'no marker should be nested inside another marker')
})

test('generated-file-path sanitization does not flag ordinary multi-segment paths as high-entropy', () => {
  const state = freshState()
  const path = 'src/modules/agreements/__integration__/TC-AGREEMENTS-001.spec.ts'
  assert.equal(sanitizeNode(path, 'generated-file-path', state), path)
})

test('generated-file-path sanitization does not flag a timestamp-based filename as a phone number', () => {
  const state = freshState()
  const path = 'src/modules/agreements/migrations/Migration20260810133436_agreements.ts'
  assert.equal(sanitizeNode(path, 'generated-file-path', state), path)
})

test('file-content sanitization still catches a real embedded secret (heuristics stay active for content)', () => {
  const state = freshState()
  const content = 'const apiKey = not-a-real-secret-but-long-enough-to-match-1234567890\n'
  const sanitized = sanitizeNode(content, 'file-content', state)
  assert.notEqual(sanitized, content)
  assert.match(sanitized, /«redacted:secret:[a-f0-9]{12}»/)
})

test('withMarkersProtected never lets a transform see text inside an existing marker', () => {
  const marker = pseudonym('example-value', 'identifier', randomBytes(32))
  const value = `before ${marker} after`
  const seenBoundaryCrossing = withMarkersProtected(value, (segment) => segment.replace(/./g, () => 'X'))
  // Only the "before "/" after" segments should have been transformed; the
  // marker itself must survive completely untouched in the middle.
  assert.ok(seenBoundaryCrossing.includes(marker), 'the marker must pass through unmodified')
})
