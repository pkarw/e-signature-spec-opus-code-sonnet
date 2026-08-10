# Agreements & E-Signature Module

**Date**: 2026-08-10
**Status**: Draft — skeleton, blocked on Open Questions

> Skeleton produced by `om-spec-writing`. Sections below the Open Questions gate are intentionally sketches. The remaining `SPEC-000-template.md` sections (Domain Vocabulary, Users/Permissions, Reuse Map, User Journeys, UI Contracts, Data Models, API Contracts, Events, Security, Integration Coverage, Phases, Traceability, Rollout, Risks, Acceptance Criteria, Final Compliance Report) are filled in after Q-001…Q-008 are answered.

## TLDR

An app-owned `agreements` module that lets staff author agreement documents in the backend (rich text and/or an uploaded PDF), publish an immutable version, generate a shareable public signing link, and collect legally-defensible electronic signatures from recipients. Every signature is stored with the evidence set that DocuSign, Dropbox Sign, and other ESIGN/UETA- and eIDAS-SES-compliant products capture: explicit consent to electronic records, explicit intent to sign, an attributable signer identity, the SHA-256 hash of the exact document bytes that were displayed, and an append-only audit trail (sent / viewed / consented / signed) with UTC timestamps, IP, and user agent — rendered as a Certificate of Completion.

Reuses installed capabilities rather than reinventing them: `makeCrudRoute` + `DataTable` + `CrudForm` for admin CRUD, the `rich-editor` primitive from `@open-mercato/ui` for content authoring, module `frontend/**` pages for the public signing surface, commands + typed events for mutations, `defaultEncryptionMaps` for signer PII, and `audit_logs` / `notifications` for platform-level trails and staff alerts.

## Open Questions

**This is a hard gate.** Nothing below is designed for real until these are answered.

| ID | Question | Owner | Blocking? | Resolution / decision date |
|---|---|---|---|---|
| Q-001 | **Signer identity model.** Is the link (a) one shared public link anyone can open and sign, (b) one unique per-recipient link generated per named signer (DocuSign "envelope/recipient" model, enables attribution + revocation + expiry), or (c) restricted to authenticated `customers` records? This determines the entity graph and the whole attribution story. | product | yes | pending |
| Q-002 | **Signature capture method.** Typed-name + affirmative click ("adopt your signature", DocuSign default), drawn signature on a canvas, uploaded signature image, or a combination? | product | yes | pending |
| Q-003 | **Signer verification strength.** Email link alone, link + shared access code, or link + emailed one-time code (DocuSign "access authentication")? Anything stronger (ID verification, SMS) is out of scope unless stated. | product/legal | yes | pending |
| Q-004 | **PDF storage.** The core `attachments` module exists in `node_modules/@open-mercato/core` but is **not** in `src/modules.ts`. Do we enable `attachments` as the storage seam for uploaded source PDFs, signature images, and generated certificates, or do we app-own storage in the `agreements` module? Enabling an installed module is an architecture decision and needs your call. | tech | yes | pending |
| Q-005 | **Signed output artifact.** Do we generate a downloadable **signed PDF** (source document flattened with the signature block and a Certificate of Completion page appended — requires a PDF generation/merge dependency), or store evidence + an HTML/printable certificate only? This is the single largest scope lever, and a new runtime dependency needs approval. | product/tech | yes | pending |
| Q-006 | **Multi-signer envelopes.** Single signer per signing request (v1), or multiple signers with sequential/parallel routing and a "completed only when all have signed" state machine? | product | yes | pending |
| Q-007 | **Delivery of the link.** Does the module send the signing invitation itself (via `communication_channels` / `notifications`) plus reminders and expiry, or does v1 only generate a link that staff copy and send out-of-band? | product | yes | pending |
| Q-008 | **Compliance target and tamper-evidence depth.** ESIGN/UETA (US) and/or eIDAS **Simple** Electronic Signature (EU) — both satisfied by the evidence set below — or is an **Advanced/Qualified** signature required (cryptographic signing certificate, RFC 3161 trusted timestamp, PAdES)? The latter needs an external trust service provider and is a separate spec. | legal | yes | pending |

Scope-cohesion note: admin authoring, link generation, and signature capture are **one** capability — none of them ships value alone — so this stays a single spec. Q-005 (signed-PDF generation) and Q-006 (multi-signer envelopes) are the two candidates that could legitimately split into their own follow-up specs; the answers decide.

---

## Problem Statement

*(Sketch — to be grounded once Q-001…Q-008 land.)*

Agreements (terms of service, contractor agreements, consents, NDAs) are today handled outside the product: a PDF is emailed, printed, signed, scanned, and filed somewhere ad hoc. That is slow, has no completion visibility, and — critically — produces no defensible evidence record. When a signature is later disputed, there is nothing that proves *which exact document* the person saw, *when* they saw it, that they *consented* to sign electronically, or that the stored copy has not been altered since.

Buying DocuSign for this is disproportionate when the documents already live in this system and the signers are already known to it. The evidence standard, however, is not something we get to lower: an electronic signature is only enforceable under ESIGN/UETA and eIDAS if intent, consent, attribution, and record integrity are all demonstrable.

## Proposed Solution — sketch

A new app-owned module `src/modules/agreements/` with three surfaces:

1. **Backend authoring** — `/backend/agreements` (`DataTable` list) and create/edit (`CrudForm`) where staff write agreement content with the `rich-editor` primitive and/or attach a source PDF. Publishing freezes an **immutable version**: content is snapshotted and a SHA-256 content hash computed. Editing a published agreement creates a new version; existing signatures stay bound to the version they were made against.
2. **Signing-request generation** — from a published version, staff generate a signing link carrying a high-entropy token (stored only as a hash, compared in constant time), with an expiry and an optional access code. Shape depends on Q-001/Q-003/Q-007.
3. **Public signing page** — `src/modules/agreements/frontend/**`, unauthenticated by token, showing the exact frozen document, the ESIGN consent-to-electronic-records disclosure as an explicit opt-in, the signature capture control, and an unambiguous affirmative "Sign" action. On submit it records the signature and the evidence set, emits `agreements.signature.created`, and shows the completion state with a download of the signed record.

### The evidence set (what "industry standard" means here)

This is the part that must not be improvised. Every signature record captures:

| Evidence element | Why it is required | How it is captured |
|---|---|---|
| Consent to electronic records | ESIGN §101(c) / UETA §5 | Explicit, separately-recorded opt-in with its own timestamp — never a pre-checked box, never bundled into the sign action |
| Intent to sign | ESIGN/UETA/eIDAS core | Distinct affirmative action; the adopted-signature preview is shown before the final commit |
| Signer attribution | eIDAS Art. 26(a)(b) — uniquely linked to and capable of identifying the signatory | Per-recipient token (Q-001) + optional access code/OTP (Q-003) + captured identity snapshot |
| Document integrity | eIDAS Art. 26(d) — any subsequent change is detectable | SHA-256 of the exact rendered document bytes shown to the signer, stored on the signature row; recomputed on every later read and surfaced as tamper-evident/altered |
| Time | Dispute resolution | UTC server timestamps at each lifecycle event; trusted RFC 3161 timestamping only if Q-008 says Advanced |
| Audit trail | Certificate of Completion, standard across DocuSign/Dropbox Sign | Append-only `agreement_audit_events` log: `sent`, `opened`, `viewed`, `consented`, `signed`, `declined`, `expired` — each with UTC time, IP, user agent, and an actor snapshot |
| Non-repudiable retention | Enforceability | Version + signature rows are append-only; no update or delete path for a completed signature, only administrative void with a recorded reason |

### Architecture — sketch

```text
staff -> /backend/agreements (DataTable/CrudForm)
      -> POST /api/agreements/agreements            -> agreement + agreement_version (frozen, hashed)
      -> POST /api/agreements/signing-requests      -> signing_request (token hash, expiry)  -> agreements.signing_request.created
                                                                                              -> notification / email invite (Q-007)

signer -> /sign/{token} (module frontend page, unauthenticated)
       -> GET  /api/agreements/public/sign/{token}  -> frozen document + consent disclosure   -> audit: opened/viewed
       -> POST /api/agreements/public/sign/{token}  -> signature (+ evidence set)             -> agreements.signature.created
                                                                                              -> certificate generation (Q-005)
                                                                                              -> staff notification
```

- **Module boundary:** `agreements` owns the document, its versions, signing requests, signatures, and the audit log — one transactional invariant (a signature is meaningless apart from the version it signed). No cross-module ORM relations; signer linkage to `customers` (if Q-001 = c) is a scalar ID plus an identity snapshot.
- **Public-route hardening:** the public endpoints are the only unauthenticated write path in the app — they need constant-time token comparison, rate limiting, no enumeration signal (uniform response for unknown/expired/consumed tokens), and strict fail-closed tenant derivation *from the token record*, never from the request.
- **Extension seams used instead of custom code:** `makeCrudRoute`, commands for every mutation, typed events, `defaultEncryptionMaps` for signer email/name/IP, `StatusBadge` for lifecycle status, `apiCall` helpers, `useT()` translations.

### Provisional data model

Names and columns are provisional until the gate closes.

| Entity | Purpose | Notable fields |
|---|---|---|
| `agreements` | Authored document, mutable metadata | `title`, `status`, `current_version_id`, `tenant_id`, `organization_id`, `updated_at` |
| `agreement_versions` | **Immutable** frozen content | `content_html`, `source_pdf_ref`, `content_hash`, `published_at`, `published_by` — no update path |
| `agreement_signing_requests` | One issued link | `version_id`, signer identity (encrypted), `token_hash`, `access_code_hash`, `expires_at`, `status` |
| `agreement_signatures` | **Append-only** signature record | `request_id`, `version_id`, `signature_type`, `typed_name` / `drawn_image_ref`, `signed_document_hash`, `consented_at`, `signed_at`, `signer_ip`, `signer_user_agent`, `certificate_ref` |
| `agreement_audit_events` | **Append-only** trail | `request_id`, `event_type`, `occurred_at`, `ip`, `user_agent`, `metadata` |

## Changelog

| Date | Change |
|---|---|
| 2026-08-10 | Initial skeleton; Open Questions gate opened (Q-001…Q-008) |
