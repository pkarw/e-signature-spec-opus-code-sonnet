// Regression tests for resolve-harness-session.mjs. Run with:
// node --test .ai/skills/om-share-this-session/scripts/__tests__/
//
// Not wired into `yarn test` (Jest) — see prepare-share-bundle.test.mjs for why.

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  shrinkToFit,
  collectLargeStringLeaves,
  resolveClaudeCodeTranscriptPath,
  parseJsonl,
} from '../resolve-harness-session.mjs'

test('shrinkToFit redacts an oversized string embedded directly as an array element', () => {
  // Regression test for a real shape some tool-result/message content
  // arrays use (`content: ["<huge blob>"]`) — the array branch of
  // collectLargeStringLeaves originally omitted `originalRef`, so
  // shrinkToFit's `continue` guard silently skipped every array-embedded
  // candidate and the function failed even when shrinking was possible.
  const bigString = 'x'.repeat(50_000)
  const entries = [
    { type: 'user', message: { role: 'user', content: [bigString] } },
    { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'short reply' }] } },
  ]
  const result = shrinkToFit(entries, 1000)
  assert.equal(result.shrunk, 1)
  assert.ok(result.finalBytes <= 1000)
  assert.notEqual(entries[0].message.content[0], bigString)
  assert.match(entries[0].message.content[0], /«size-limited:50000b:[a-f0-9]{12}»/)
  // The rule this whole mechanism exists to satisfy: shrink payloads, never drop turns.
  assert.equal(entries.length, 2)
})

test('shrinkToFit is a no-op when already under the ceiling', () => {
  const entries = [{ type: 'user', message: { role: 'user', content: 'hi' } }]
  const result = shrinkToFit(entries, 10_000)
  assert.equal(result.shrunk, 0)
  assert.equal(entries[0].message.content, 'hi')
})

test('shrinkToFit never removes an entry, even when it cannot shrink enough', () => {
  const entries = [{ type: 'user', message: { role: 'user', content: 'short, unshrinkable' } }]
  assert.throws(() => shrinkToFit(entries, 5), /still exceeds/)
  // The entry must remain exactly as it was — a failure must never look like a silent drop.
  assert.equal(entries.length, 1)
  assert.equal(entries[0].message.content, 'short, unshrinkable')
})

test('collectLargeStringLeaves finds candidates in both array elements and object properties', () => {
  const candidates = []
  collectLargeStringLeaves(
    { a: 'y'.repeat(3000), list: ['z'.repeat(3000), 'short'] },
    candidates,
  )
  assert.equal(candidates.length, 2)
  assert.ok(candidates.every((c) => typeof c.originalRef === 'function'), 'every candidate must provide originalRef')
})

test('resolveClaudeCodeTranscriptPath rejects a malformed session id instead of deriving a path from it', () => {
  const original = process.env.CLAUDE_CODE_SESSION_ID
  try {
    process.env.CLAUDE_CODE_SESSION_ID = '../../etc/passwd'
    assert.throws(() => resolveClaudeCodeTranscriptPath('/some/project'), /unexpected shape/)
  } finally {
    if (original === undefined) delete process.env.CLAUDE_CODE_SESSION_ID
    else process.env.CLAUDE_CODE_SESSION_ID = original
  }
})

test('resolveClaudeCodeTranscriptPath derives the documented path shape for a valid session id', () => {
  const original = process.env.CLAUDE_CODE_SESSION_ID
  try {
    process.env.CLAUDE_CODE_SESSION_ID = '62d80836-60a4-4d76-8f64-d5ab80c9aff3'
    const path = resolveClaudeCodeTranscriptPath('/Users/example/project')
    assert.match(path, /\.claude\/projects\/-Users-example-project\/62d80836-60a4-4d76-8f64-d5ab80c9aff3\.jsonl$/)
  } finally {
    if (original === undefined) delete process.env.CLAUDE_CODE_SESSION_ID
    else process.env.CLAUDE_CODE_SESSION_ID = original
  }
})

test('parseJsonl fails loudly on an unparsable line instead of silently dropping it', () => {
  const buffer = Buffer.from('{"type":"user"}\nnot json\n{"type":"assistant"}\n', 'utf8')
  assert.throws(() => parseJsonl(buffer), /line 2 is not valid JSON/)
})

test('parseJsonl tolerates a trailing blank line without losing real entries', () => {
  const buffer = Buffer.from('{"type":"user"}\n{"type":"assistant"}\n\n', 'utf8')
  const entries = parseJsonl(buffer)
  assert.equal(entries.length, 2)
})
