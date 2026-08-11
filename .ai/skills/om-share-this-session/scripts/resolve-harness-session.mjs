#!/usr/bin/env node

// Resolves the active session's native transcript into the single-JSON-array
// export `prepare-share-bundle.mjs` expects, using only harness-provided
// identifiers (env vars set by the harness itself) — never directory
// crawling. See references/bundle-preparation.md for the workflow this
// script is step 1 of.
//
// Currently implemented: Claude Code, whose CLI sets CLAUDE_CODE_SESSION_ID
// and stores each session as a newline-delimited JSON transcript at a path
// deterministic from that id and the project root. Other harnesses (e.g.
// Codex) are not yet implemented here — resolveHarnessSession() below is the
// extension point; until a harness is added, callers must fall back to an
// explicit --session path or ask the user for a native export.

import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { TextDecoder } from 'node:util'

const DEFAULT_CEILING_BYTES = 10 * 1024 * 1024 // conservative: leaves headroom for prepare-share-bundle.mjs's pretty-printed re-serialization against its own 25MB/30MB artifact limits
const LARGE_STRING_CANDIDATE_BYTES = 2000 // only strings at least this big are considered for size-limiting
const textDecoder = new TextDecoder('utf-8', { fatal: true })

function fail(message) {
  throw new Error(message)
}

function parseArguments(argv) {
  const allowed = new Set(['out', 'project-root', 'ceiling-bytes'])
  const values = new Map()
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (!argument.startsWith('--')) fail('Every argument must use a named --flag.')
    const key = argument.slice(2)
    if (!allowed.has(key)) fail(`Unknown argument: --${key}`)
    if (values.has(key)) fail(`Duplicate argument: --${key}`)
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) fail(`Missing value for --${key}.`)
    values.set(key, value)
    index += 1
  }
  if (!values.has('out')) fail('Missing required argument: --out.')
  return Object.fromEntries(values)
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex')
}

// Deterministic path derivation matching Claude Code's own storage
// convention: ~/.claude/projects/<absolute-project-root-with-/-replaced-by-->/<session-id>.jsonl
function resolveClaudeCodeTranscriptPath(projectRoot) {
  const sessionId = process.env.CLAUDE_CODE_SESSION_ID
  if (!sessionId) return null
  if (!/^[a-z0-9-]{8,64}$/i.test(sessionId)) fail('CLAUDE_CODE_SESSION_ID has an unexpected shape; refusing to derive a path from it.')
  const home = homedir()
  const slug = projectRoot.replaceAll('/', '-')
  const transcriptPath = resolve(home, '.claude', 'projects', slug, `${sessionId}.jsonl`)
  const projectsRoot = resolve(home, '.claude', 'projects')
  if (!transcriptPath.startsWith(`${projectsRoot}/`)) fail('Derived transcript path escapes the expected Claude Code projects directory.')
  return transcriptPath
}

// Extension point for additional harnesses. Each resolver either returns an
// absolute transcript path (already verified to exist as a regular,
// non-symlink file under a harness-owned directory) or null when that
// harness is not the active one / has no session id available.
function resolveHarnessSession(projectRoot) {
  if (process.env.CLAUDECODE || process.env.CLAUDE_CODE_SESSION_ID) {
    const path = resolveClaudeCodeTranscriptPath(projectRoot)
    if (path) return { harness: 'claude-code', transcriptPath: path, format: 'jsonl' }
  }
  // Codex: not yet implemented. Add a resolver here once Codex's
  // harness-provided session-id env var and on-disk transcript path
  // convention are confirmed — do not guess at one.
  return null
}

function readTranscriptFile(path) {
  const stat = lstatSync(path)
  if (!stat.isFile()) fail('Resolved transcript path is not a regular file.')
  if (stat.isSymbolicLink()) fail('Resolved transcript path must not be a symlink.')
  const realPath = realpathSync(path)
  if (realPath !== path) fail('Resolved transcript path must not traverse a symlink.')
  return readFileSync(path)
}

function parseJsonl(buffer) {
  let text
  try {
    text = textDecoder.decode(buffer)
  } catch {
    fail('Transcript is not valid UTF-8 text.')
  }
  const lines = text.split('\n')
  const entries = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line) continue
    try {
      entries.push(JSON.parse(line))
    } catch {
      fail(`Transcript line ${index + 1} is not valid JSON; refusing to silently drop it.`)
    }
  }
  if (entries.length === 0) fail('Transcript contained no parseable entries.')
  return entries
}

// Byte length a value would occupy once JSON.stringify'd as an object
// property value (approximate but stable enough for a greedy size-reduction
// pass; exact accounting happens via the final Buffer.byteLength check).
function byteLengthOfJsonString(value) {
  return Buffer.byteLength(JSON.stringify(value))
}

function sizeLimitMarker(originalBytes, digest) {
  return `«size-limited:${originalBytes}b:${digest.slice(0, 12)}»`
}

// Walks the tree collecting every string leaf at least LARGE_STRING_CANDIDATE_BYTES
// long, together with a setter so the greedy pass can replace it in place.
function collectLargeStringLeaves(node, out) {
  if (typeof node === 'string') return
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      if (typeof item === 'string') {
        const bytes = Buffer.byteLength(item)
        if (bytes >= LARGE_STRING_CANDIDATE_BYTES) {
          out.push({ bytes, set: (marker) => { node[index] = marker }, originalRef: () => node[index] })
        }
      } else {
        collectLargeStringLeaves(item, out)
      }
    })
    return
  }
  if (!node || typeof node !== 'object') return
  for (const [key, value] of Object.entries(node)) {
    if (typeof value === 'string') {
      const bytes = Buffer.byteLength(value)
      if (bytes >= LARGE_STRING_CANDIDATE_BYTES) {
        out.push({ bytes, set: (marker) => { node[key] = marker }, originalRef: () => node[key] })
      }
    } else {
      collectLargeStringLeaves(value, out)
    }
  }
}

// Replaces the largest embedded string payloads with explicit, fingerprinted
// size markers until the serialized array fits within ceilingBytes. Never
// removes an array entry or object key — only shrinks oversized leaf string
// values in place, per the "replace payloads with explicit markers, never
// silently omit turns" rule this skill operates under.
function shrinkToFit(entries, ceilingBytes) {
  let currentBytes = Buffer.byteLength(JSON.stringify(entries))
  if (currentBytes <= ceilingBytes) return { entries, shrunk: 0, finalBytes: currentBytes }

  const candidates = []
  collectLargeStringLeaves(entries, candidates)
  candidates.sort((left, right) => right.bytes - left.bytes)

  let shrunk = 0
  for (const candidate of candidates) {
    if (currentBytes <= ceilingBytes) break
    const originalValue = candidate.originalRef ? candidate.originalRef() : null
    if (typeof originalValue !== 'string') continue // already replaced via a shared reference; skip
    const digest = sha256(originalValue)
    const marker = sizeLimitMarker(candidate.bytes, digest)
    const savedBytes = byteLengthOfJsonString(originalValue) - byteLengthOfJsonString(marker)
    candidate.set(marker)
    currentBytes -= Math.max(savedBytes, 0)
    shrunk += 1
  }

  const finalBytes = Buffer.byteLength(JSON.stringify(entries))
  if (finalBytes > ceilingBytes) {
    fail(`Session transcript still exceeds ${ceilingBytes} bytes after size-limiting ${shrunk} embedded payload(s); it cannot be auto-resolved.`)
  }
  return { entries, shrunk, finalBytes }
}

function summarize(entries) {
  const roles = entries.map((entry) => {
    for (const candidate of [entry?.type, entry?.role, entry?.message?.role]) {
      if (candidate === 'user' || candidate === 'assistant') return candidate
    }
    return null
  })
  const recognized = roles.filter(Boolean)
  const firstIndex = roles.findIndex(Boolean)
  const lastIndex = roles.length - 1 - [...roles].reverse().findIndex(Boolean)
  return {
    entries: entries.length,
    recognizedTurns: recognized.length,
    userTurns: recognized.filter((role) => role === 'user').length,
    assistantTurns: recognized.filter((role) => role === 'assistant').length,
    firstRecognizedRole: firstIndex >= 0 ? roles[firstIndex] : null,
    firstRecognizedTimestamp: firstIndex >= 0 ? entries[firstIndex]?.timestamp ?? null : null,
    lastRecognizedRole: lastIndex >= 0 ? roles[lastIndex] : null,
    lastRecognizedTimestamp: lastIndex >= 0 ? entries[lastIndex]?.timestamp ?? null : null,
  }
}

function main() {
  const args = parseArguments(process.argv.slice(2))
  const projectRoot = resolve(args['project-root'] ?? process.cwd())
  const ceilingBytes = args['ceiling-bytes'] ? Number.parseInt(args['ceiling-bytes'], 10) : DEFAULT_CEILING_BYTES
  if (!Number.isInteger(ceilingBytes) || ceilingBytes <= 0) fail('--ceiling-bytes must be a positive integer.')

  const resolved = resolveHarnessSession(projectRoot)
  if (!resolved) {
    fail('No supported harness session could be resolved automatically (no recognized harness session-id env var found). Fall back to an explicit --session path or ask the user for a native export.')
  }
  if (!existsSync(resolved.transcriptPath)) {
    fail(`Resolved transcript path does not exist: harness session id was set, but no transcript file was found at the derived location.`)
  }

  const buffer = readTranscriptFile(resolved.transcriptPath)
  const entries = resolved.format === 'jsonl' ? parseJsonl(buffer) : fail(`Unsupported transcript format: ${resolved.format}`)

  const { entries: finalEntries, shrunk, finalBytes } = shrinkToFit(entries, ceilingBytes)
  const outputPath = resolve(args.out)
  mkdirSync(dirname(outputPath), { recursive: true })
  writeFileSync(outputPath, JSON.stringify(finalEntries), 'utf8')

  process.stdout.write(`${JSON.stringify({
    status: 'resolved',
    harness: resolved.harness,
    outputPath,
    outputBytes: finalBytes,
    payloadsSizeLimited: shrunk,
    ...summarize(finalEntries),
  })}\n`)
}

// Guarded so `node resolve-harness-session.mjs ...` still runs the CLI
// exactly as before, while this script's regression tests can import the
// pure functions below without triggering main().
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown harness-session resolution failure.'
    process.stderr.write(`Harness session was not resolved: ${message}\n`)
    process.exitCode = 1
  }
}

export { shrinkToFit, collectLargeStringLeaves, resolveClaudeCodeTranscriptPath, parseJsonl, summarize }
