# Agreements & E-Signature Module

**Date**: 2026-08-10
**Status**: Ready for implementation

> Authored through `om-spec-writing` and `.ai/guides/spec-delivery.md`. All eight gate questions (Q-001…Q-008) are resolved; see **Resolved Gate Decisions**. Q-009…Q-013 remain as phase-scoped dependency/scope approvals — each is confirmed with the user immediately before the phase that needs it, per `## Implementation Status` below.

## TLDR

A new app-owned module `agreements` that lets staff author agreement documents in the backend (rich text and/or an uploaded PDF), publish an **immutable version**, issue a **per-recipient tokenized signing link**, and collect legally-defensible electronic signatures from people who have no account in the system. Every signature stores the full evidence set that ESIGN/UETA and eIDAS Simple Electronic Signature require — consent to electronic records, intent to sign, signer attribution, a SHA-256 hash of the exact document presented, and an append-only audit trail — and produces a downloadable signed PDF with a DocuSign-style Certificate of Completion appended.

Reuses installed capabilities throughout: `makeCrudRoute` + `DataTable` + `CrudForm` for admin surfaces, the installed `attachments` module for all binary storage, the `RichEditor` primitive from `@open-mercato/ui` for authoring, `sanitizeRichTextHtml` for the XSS boundary on the public page, `generateAuthToken`/`hashAuthToken` as the token primitive, `defaultEncryptionMaps` for signer PII, `sendEmail` for invitations, commands + typed events for every mutation, and `notifications` for staff alerts. One new runtime dependency (`pdf-lib`) is required, and one installed module (`attachments`) plus — in the final phase only — `queue` and `scheduler` are added to `src/modules.ts`.

The smallest coherent outcome is Phase 3: a staff member publishes an agreement, sends links to two recipients, both sign, and the evidence is stored and reviewable.

## Problem Statement

Agreements — contractor terms, NDAs, consents, service agreements — are handled entirely outside the product today. A document is exported, emailed, printed, signed, scanned, and filed wherever the sender happens to file things. Three concrete failures follow:

- **No completion visibility.** Nobody can answer "who has signed and who hasn't" without reading an inbox.
- **No defensible evidence.** When a signature is later disputed there is nothing proving *which exact document* the person saw, *when* they saw it, that they *consented* to transact electronically, or that the archived copy has not been altered since. A scanned image of a signature is not, on its own, an enforceable electronic signature record.
- **Data leaves the system.** The counterparties are already known here; exporting to a third-party tool duplicates them, and the resulting record lives somewhere the product cannot query.

Buying DocuSign for this is disproportionate when the documents originate in this system. The evidence standard, however, is not negotiable: an electronic signature is enforceable under ESIGN §101 / UETA §§5, 7 and eIDAS Art. 25–26 only if intent, consent, attribution, and record integrity are all demonstrable after the fact. That is the part this spec treats as the requirement, not the signature image.

## Overview and Success Measures

- **Primary outcome:** agreements requiring signature are sent, signed, and archived inside the product, with a complete evidence record for every signature. Target: 100% of signatures produced by this module carry a verifiable document hash, a recorded consent event, and a complete audit trail — this is a hard invariant, not a percentage to trend toward.
- **Leading indicators:** median time from envelope sent to fully signed; share of envelopes reaching `completed` before expiry; number of documents still routed outside the product.
- **Baseline:** unknown — no signature workflow exists in this app today. Phase 3 establishes the baseline from the first month of `agreements.envelope.sent` / `agreements.envelope.completed` event counts.
- **Market / product reference:** DocuSign (envelope/recipient model, "adopt your signature", access authentication, Certificate of Completion), Dropbox Sign, and the OSS project Documenso.
  - **Adopted:** the envelope→recipient→signature entity shape; unique per-recipient tokenized links; separately-recorded electronic-records consent; document hashing for tamper evidence; a certificate page enumerating the full audit trail.
  - **Rejected for v1:** drag-and-drop field placement on the PDF (tabs/anchors), templates with merge variables, sequential routing, bulk send, in-person signing, and delegated/authorized signers. These are real DocuSign features and real future work, but none is required for "sign this agreement" and each multiplies the state machine.
  - **Rejected outright:** storing a signature image as the evidence. The image is decoration; the hash, the consent record, and the audit trail are the evidence.

## Resolved Gate Decisions

| ID | Question | Decision |
|---|---|---|
| Q-001 | Signer identity model | **Unique tokenized link per recipient** — staff enter name + email per signer; each recipient gets an independent token, expiry, audit trail, and revocation path (DocuSign envelope/recipient model). |
| Q-002 | Signature capture | **Typed name with an adopted-signature preview, plus a draw-on-canvas alternative.** Both render to a PNG stored as an attachment. No signature-image upload. |
| Q-003 | Verification strength | **Tokenized link, with an optional per-envelope access code.** No mandatory OTP — mail latency must never sit on the critical signing path. |
| Q-004 | File storage | **Enable the installed `attachments` core module** and use it for source PDFs, signature images, and generated certificates. |
| Q-005 | Signed output | **Signed PDF with a Certificate of Completion page appended.** Introduces `pdf-lib` as the one new runtime dependency. |
| Q-006 | Multi-signer | **Multiple recipients per envelope, parallel routing.** All recipients may sign at any time; the envelope completes when the last required signer signs. No sequential ordering. |
| Q-007 | Delivery | **The module sends invitations itself** via `sendEmail`, supports resend, and runs scheduled reminders plus expiry. A copy-link fallback always exists. |
| Q-008 | Compliance target | **ESIGN/UETA + eIDAS Simple Electronic Signature.** No RFC 3161 timestamping, no AdES/QES certificates — those would be a separate spec with an external trust service provider. |

## Goals

- **REQ-001** — Staff author an agreement as rich text and/or an uploaded PDF, and publish it as an immutable, content-hashed version.
- **REQ-002** — Staff issue an envelope against a published version with one or more named recipients, each receiving an independent tokenized link with an expiry and an optional access code.
- **REQ-003** — A recipient with no account opens the link and sees the exact frozen document, over a surface that records `opened` and `viewed` in the audit trail.
- **REQ-004** — A recipient signs by typing or drawing their signature, after an explicit, separately-recorded consent to electronic records and an unambiguous affirmative act of signing.
- **REQ-005** — Every signature persists the full evidence set (consent, intent, attribution, document hash, UTC timestamps, IP, user agent) in append-only rows that no command can edit or delete.
- **REQ-006** — Staff review per-recipient status and the complete evidence record, and download the signed PDF with its Certificate of Completion.
- **REQ-007** — An envelope reaches `completed` when every recipient has signed, notifying the sender; a recipient may decline, and staff may void an envelope with a recorded reason.
- **REQ-008** — Invitations, resends, reminders, and expiry are delivered by the platform and recorded as audit events.
- **REQ-009** — The public signing surface is hardened: uniform responses that leak no token existence, rate limiting, tenant scope derived only from the token record, sanitized authored HTML, and tamper detection on every later read.

## Non-goals

- Field placement / tabs / anchor tags on the PDF (no "sign here" positioning in v1 — the signature block is appended, not placed).
- Templates, merge fields, or variable substitution.
- Sequential or conditional recipient routing; CC-only recipients; delegated or authorized signers.
- Bulk send, in-person signing, and mobile-app signing flows.
- Advanced or Qualified electronic signatures (AdES/QES), signing certificates, PAdES output, and RFC 3161 trusted timestamps.
- Identity verification beyond the access code (no government-ID checks, no SMS, no knowledge-based authentication).
- A customer-portal signing surface for authenticated `customers` records. The tokenized link works for them too; a portal inbox is future work.
- Migrating or importing historical paper/scanned agreements.

## Proposed Solution

A single app-owned module `src/modules/agreements/` owning four concerns that must stay transactionally consistent: the document, its frozen versions, the envelopes issued against a version, and the signatures plus audit trail produced by those envelopes. A signature is meaningless apart from the exact version it signed, so these do not split across modules.

Three surfaces:

1. **Backend authoring** — `/backend/agreements` (`DataTable`) with create/edit (`CrudForm` + `RichEditor` + PDF attachment). Publishing freezes the content into an `agreement_versions` row and computes a SHA-256 content hash. Editing a published agreement produces a *new* version; existing signatures remain bound to the version they were made against, forever.
2. **Envelope management** — from a published version, staff create an envelope naming one or more recipients. Each recipient gets a 256-bit token (stored only as a hash), an expiry, and an optional shared access code. Staff can send, resend, copy the raw link once at creation time, and void.
3. **Public signing** — an unauthenticated module frontend page at `/sign/[token]`. It renders the exact frozen document, presents the electronic-records disclosure as a separate explicit opt-in, offers typed or drawn signature capture with a preview, and commits on a single unambiguous affirmative action. On success it records the signature and its evidence, emits `agreements.recipient.signed`, and offers the signed PDF.

### What "industry standard" means concretely

This is the part that must not be improvised. Each signature row satisfies a specific legal element:

| Evidence element | Legal basis | Implementation |
|---|---|---|
| Consent to electronic records | ESIGN §101(c), UETA §5(b) | A separate, never pre-checked opt-in with its own `consented_at` timestamp and its own audit event, recorded **before** the sign action is enabled. The exact disclosure text version is stored on the signature row. |
| Intent to sign | ESIGN §106(5), UETA §2(8), eIDAS Art. 3(10) | A distinct affirmative action, labelled with the consequence ("Sign and complete"). The adopted signature is previewed before the commit. Clicking through the document is never treated as signing. |
| Attribution to the signatory | eIDAS Art. 26(a)(b), UETA §9 | Per-recipient 256-bit token, optional access code, plus a captured identity snapshot (name, email, IP, user agent) frozen at signing time. |
| Integrity — subsequent change detectable | eIDAS Art. 26(d) | `version.content_hash` = SHA-256 over the canonical document representation; `signature.signed_document_hash` records the hash the signer's browser echoed back. Both are recomputed on every later read and surfaced as an explicit tamper warning on mismatch. |
| Time | dispute resolution | UTC server timestamps on every lifecycle event. Client-supplied time is never trusted or stored as authoritative. |
| Audit trail | product norm (DocuSign Certificate of Completion) | Append-only `agreement_audit_events`: `created`, `sent`, `delivered`, `opened`, `viewed`, `consented`, `signed`, `declined`, `reminded`, `expired`, `voided` — each with UTC time, actor, IP, and user agent. |
| Non-repudiable retention | enforceability | Versions, signatures, and audit events are append-only. There is no update or delete command for any of them. Correction happens by voiding and re-issuing, which is itself audited. |

### Design Decisions and Alternatives

| Decision | Rationale | Alternative considered | Why rejected / deferred |
|---|---|---|---|
| Freeze an immutable `agreement_versions` row on publish | A signature must bind to exact bytes; a mutable document makes every stored signature unprovable | Store a content hash on the agreement row and forbid edits after first signature | Blocks the legitimate "publish v2 and send it to new recipients" flow, which is the normal case |
| One envelope, many recipients, parallel routing (Q-006) | Matches the real case (both parties sign the same contract) with one completion state to reason about | One envelope per signer | Loses the "is this contract fully executed?" question, which is the one staff actually ask |
| Token stored only as `hashAuthToken(raw)`, raw shown once | A database read must not yield working signing links | Encrypted token column | Decryptable by anything holding the key; hashing is strictly stronger for a bearer credential and is what installed `auth` already does for invites |
| Signature block **appended** to the PDF, not positioned on it | Removes the entire field-placement/anchor subsystem while producing a legally equivalent artifact | Coordinate-based tabs like DocuSign | Large scope, requires a PDF viewer with an overlay editor; deferred until someone asks for it |
| `attachments` module for all binary storage (Q-004) | Storage drivers, quotas, image-safety validation, partitions, and scoped access already exist and are audited | App-owned file table + local driver | Duplicates an installed capability and re-implements the cross-tenant access checks that `checkAttachmentAccess` already fails closed on |
| Public routes stream document bytes through our own token guard | Signing documents must never be readable from a public attachment partition | Put source PDFs on an `is_public` attachment partition | Makes every signing document world-readable by URL — an unacceptable leak for contracts |
| `pdf-lib` for certificate generation (Q-005) | Pure-JS, no native binaries or headless browser, can both create pages and merge an existing PDF | Headless Chromium print-to-PDF; `pdfkit` | Chromium is a heavy operational dependency for one artifact; `pdfkit` cannot merge the uploaded source PDF |
| Rich-text agreements render to PDF through a **constrained typographic subset** drawn with `pdf-lib`, not an HTML engine | `pdf-lib` draws text, not HTML — it has no layout engine. Supporting headings, paragraphs, lists, bold/italic, and links covers what `RichEditor` produces for contract text, with no browser dependency | Headless Chromium/Playwright print-to-PDF for faithful HTML rendering | A headless browser in the request/worker path is a large operational dependency for one artifact. **Tradeoff accepted and visible: tables, images, and exotic styling in the body will not render faithfully in the PDF.** See Q-013 — if faithful HTML fidelity is required, that decision reverses and a renderer is added |
| `sendEmail` from `@open-mercato/shared/lib/email/send` | The installed transactional path, already Resend-backed, with a built-in test-capture mode that makes link delivery assertable in integration tests | A new transactional-email `IntegrationDefinition` | The integrations guide is explicit that no generic transactional-email adapter contract exists; building one for this feature is out of scope |
| Reminders via `scheduler` in the final phase only | Keeps the queue/scheduler dependency out of the core slice so it can be dropped without losing the feature | Reminders in Phase 3 | Would make the core outcome depend on two extra installed modules |

## Domain Vocabulary and Business Rules

| Term / invariant | Precise meaning or rule | Source of truth | Failure behavior |
|---|---|---|---|
| **Agreement** | The named document being signed. Mutable metadata; content lives in versions. | `agreements` | — |
| **Version** | An immutable snapshot of the agreement's body HTML and/or source PDF at publish time, with `content_hash`. Never updated or deleted. | `agreement_versions` | Any update/delete attempt is a programming error; no command exposes one |
| **`content_hash`** | `SHA-256(JSON.stringify({ title, bodyHtml, sourcePdfSha256 }))` over the canonical, already-sanitized representation. Lowercase hex, 64 chars. | `agreement_versions.content_hash` | Recomputed on read; mismatch marks the version `tampered` in the UI and blocks new envelopes against it |
| **Envelope** | One send of one version to one or more recipients. Owns the aggregate status. | `agreement_envelopes` | — |
| **Recipient** | One named signer on one envelope, holding exactly one token. | `agreement_recipients` | — |
| **Signature** | An append-only record of one recipient's completed signing, with its full evidence set. | `agreement_signatures` | Never edited; a mistake is corrected by voiding the envelope and re-issuing |
| **Envelope status** | `draft` → `sent` → (`partially_signed`) → `completed`; or → `voided` / `expired` / `declined`. | `agreement_envelopes.status` | Illegal transitions rejected with 409 |
| **Completion rule** | `completed` exactly when every recipient with `role = 'signer'` has a signature row. Computed inside the signing transaction, never by a background sweep. | `agreements.recipient.sign` command | If the count check fails the whole signing transaction rolls back |
| **Recipient status** | `pending` → `opened` → `viewed` → `signed`; or → `declined` / `expired`. Monotonic — status never moves backwards. | `agreement_recipients.status` | A backwards transition is ignored, not an error (a signer re-opening a signed link is normal) |
| **Consent** | An affirmative, separately-timestamped acceptance of the electronic-records disclosure. Never pre-checked, never implied by signing. | `agreement_signatures.consented_at` + `consent_text_version` | Signing without a prior consent event is rejected 400 `consent_required` |
| **Expiry** | Envelope-level UTC deadline. After it, tokens resolve to the uniform not-available response and unsigned recipients become `expired`. | `agreement_envelopes.expires_at` | Enforced at read time on every public request, not only by the sweep — the sweep is a convenience, never the guard |
| **Void** | Staff-initiated termination with a required reason. Existing signatures are retained and remain valid evidence of what was signed; the envelope simply cannot be completed. | `agreements.envelope.void` | Voiding an already-`completed` envelope is rejected 409 |
| **Signing session** | A short-lived (30 min) httpOnly cookie issued after a successful access-code exchange, scoped to that recipient's signing path. | cookie, server-verified | Absent or expired → access-code screen again |

## Users, Permissions, and Scope

| Actor | Allowed outcomes | Scope rule | Required feature IDs |
|---|---|---|---|
| Agreement author (staff) | List/view agreements, create, edit drafts, upload PDFs, publish versions | own organization | `agreements.view`, `agreements.manage` |
| Sender (staff) | Create envelopes, add recipients, send, resend, copy link, void | own organization | `agreements.view`, `agreements.send`, `agreements.void` |
| Compliance reviewer (staff) | Read signatures, full audit trail, download signed PDF and certificate | own organization | `agreements.view`, `agreements.signatures.view` |
| Recipient (external, unauthenticated) | View one document, consent, sign or decline, download their own signed copy | **the single recipient row their token resolves to** — nothing else | none (token-authorized) |

- **Scope derivation (staff):** `tenantId` and `organizationId` come from the authenticated request context via `resolveActiveOrganizationId(auth)`; on `null` for an authenticated caller, answer `organizationScopeRequiredResponse()`. Never from the payload.
- **Scope derivation (public):** the token hash resolves exactly one `agreement_recipients` row; **that row's** `tenant_id` / `organization_id` become the request scope for every subsequent read and write. No tenant, organization, or agreement identifier is ever accepted from a public request body, query string, header, or path. An unresolvable token yields the uniform not-available response before any scope exists.
- **System scope:** none. Every row in this module is organization-owned; `tenant_id` and `organization_id` are `NOT NULL` on all six entities.
- **ACL features** (declared in `acl.ts` with dependencies, granted in `setup.ts` `defaultRoleFeatures`): `agreements.backend`, `agreements.view`, `agreements.manage` (⇒ `view`), `agreements.send` (⇒ `view`), `agreements.void` (⇒ `send`), `agreements.signatures.view` (⇒ `view`). Gate declaratively with `requireFeatures`; never by role name. After adding grants for existing tenants, run `yarn mercato auth sync-role-acls`.

## Reuse and Ownership Map

| Capability | Reuse / extend / app-own | Existing module or new module | Integration seam | Why |
|---|---|---|---|---|
| Binary storage (source PDFs, signature PNGs, certificates) | reuse | `attachments` (installed; **must be added to `src/modules.ts`**) | scalar `attachment_id` columns + `checkAttachmentAccess` on every read | Storage drivers, quotas, image safety, and fail-closed scope checks already exist and are audited |
| Rich-text authoring | reuse | `@open-mercato/ui` `RichEditor` primitive | component | Canonical editor; no local variant |
| HTML sanitization | reuse | `@open-mercato/shared/lib/html/sanitizeRichText` → `sanitizeRichTextHtml` | function call at write **and** render | Authored HTML renders on an unauthenticated public page — the single highest-risk surface in the module |
| Token generation and hashing | reuse | installed `auth` lib (`generateAuthToken`, `hashAuthToken`) | function call | Avoids ad hoc crypto; `auth/lib/inviteToken.ts` is the exact precedent for a tokenized emailed link. **Verify at Phase 2 that this import path is a supported public surface; if it is not, wrap `node:crypto` `randomBytes(32)` + HMAC-SHA-256 in one app-local helper with the same shape rather than inlining crypto at call sites.** |
| Deterministic email lookup | reuse | installed `auth` lib (`computeEmailHash`) | function call | Same pattern the platform already uses for an encrypted email column |
| Signer PII encryption | reuse | `defaultEncryptionMaps` in `src/modules/agreements/encryption.ts` | encryption map + `findWithDecryption` | Names, emails, and IPs are PII; the platform owns the key scoping |
| Encrypted-column search | reuse | `search.ts` + `findEntityIdsBySearchTokens` | search config | `$ilike` against an encrypted recipient email silently matches nothing |
| Invitation / reminder email | reuse | `@open-mercato/shared/lib/email/send` → `sendEmail` | function call | Installed transactional path; `OM_TEST_MODE` capture makes the emailed link assertable in integration tests |
| Staff alerts ("all recipients signed", "recipient declined") | reuse | `notifications` (enabled) | notification type + renderer | Installed registry; do not hand-roll in-app alerting |
| Scheduled reminders and expiry sweep | reuse | `scheduler` + `queue` (**Phase 5 only**; both must be added to `src/modules.ts`) | `setup.ts` scheduler target + module worker | Installed scheduling; deliberately isolated to the last phase |
| Rate limiting on public routes | reuse | `@open-mercato/shared/lib/ratelimit` (`readEndpointRateLimitConfig`, `getClientIp`) | helper | Public unauthenticated writes need a bound; `auth/lib/rateLimitCheck.ts` is the precedent |
| Platform audit trail | reuse (complement) | `audit_logs` (enabled) | command bus | Command mutations are audited automatically. This does **not** replace `agreement_audit_events`: the platform trail records staff actions, while the module trail records the recipient-side legal evidence chain and is what the certificate renders |
| Signer ↔ customer linkage | app-own, optional | `customers` (enabled) | nullable scalar `customer_id` + identity snapshot, resolved only when present | No cross-module ORM relation; the snapshot must survive the customer record being deleted |
| Agreements, versions, envelopes, recipients, signatures, audit events | app-own | **new `agreements` module** | — | No installed module owns document signature workflow |

Installed records stay the source of truth: `customers` owns customer identity, `attachments` owns files, `auth` owns staff identity. This module stores IDs plus point-in-time snapshots, never duplicates.

## Architecture and Data Flow

```text
staff -> /backend/agreements                     (DataTable, CrudForm + RichEditor + PDF upload)
      -> POST   /api/agreements/agreements       -> agreements.agreement.create   -> agreements.agreement.created
      -> POST   /api/agreements/agreements/[id]/publish
                                                 -> agreements.version.publish    -> agreement_versions (frozen, hashed)
                                                                                  -> agreements.version.published
      -> POST   /api/agreements/envelopes        -> agreements.envelope.create    -> envelope + N recipients (token hashes)
                                                                                  -> raw links returned ONCE in this response
      -> POST   /api/agreements/envelopes/[id]/send
                                                 -> agreements.envelope.send      -> sendEmail per recipient
                                                                                  -> audit: sent | delivered
recipient -> /sign/[token]                       (module frontend page, unauthenticated)
      -> GET    /api/agreements/public/sign/[token]        -> frozen doc + disclosure  -> audit: opened, viewed
      -> POST   /api/agreements/public/sign/[token]/access -> access-code exchange     -> signing-session cookie
      -> GET    /api/agreements/public/sign/[token]/document -> streams source PDF bytes (token-guarded)
      -> POST   /api/agreements/public/sign/[token]/sign   -> agreements.recipient.sign
                                                              (tx: signature + audit + recipient/envelope status)
                                                                                  -> agreements.recipient.signed
                                                                                  -> agreements.envelope.completed (last signer)
                                                                                  -> certificate generation (post-commit)
                                                                                  -> notification to sender
      -> GET    /api/agreements/public/sign/[token]/certificate -> signed PDF download
```

- **Module boundaries:** one module. The completion rule (`envelope is completed iff every signer recipient has a signature row`) must be evaluated inside the same transaction that writes the signature; splitting envelopes from signatures across modules would make that a distributed invariant for no benefit.
- **Extension points used instead of custom code:** `makeCrudRoute` for the two CRUD surfaces; commands for every mutation, so audit/undo/events/cache/index share one path; typed `createModuleEvents(... as const)` declarations; the notification registry; module page discovery for both backend and frontend routes; `di.ts` for the certificate service.
- **The one genuinely new surface** is the unauthenticated public write path. It is the only place in this app where an anonymous request mutates data. It gets: uniform responses, rate limiting, token-derived scope, a body that carries no identifiers, and an explicit hardening test set (TEST-009…TEST-012).
- **Compatibility:** entirely additive. No installed route, entity, event, or UI surface is modified or overridden. The only cross-cutting change is adding `attachments` (Phase 1) and `queue`/`scheduler` (Phase 5) to `src/modules.ts`, which activates their own migrations and default grants.
- **Alternative considered:** extending an installed module via UMES instead of a new module. Rejected — no installed module owns this domain, so there is no host to extend.

## User Journeys

### Journey J-001 — Author and publish an agreement (REQ-001)

1. Staff with `agreements.manage` opens `/backend/agreements` and clicks **Add agreement**.
2. They enter a title, write the body in `RichEditor`, and optionally upload a source PDF; the draft saves via `CrudForm`.
3. They click **Publish**. The confirm dialog states that published content is frozen and cannot be edited.
4. A version row is written with `version_number = max + 1` and `content_hash`; the agreement becomes `published`. `agreements.version.published` fires.
5. **Failure:** publishing an empty agreement (no body and no PDF) → 400 `agreement_empty`. Publishing content byte-identical to the current version → 409 `version_unchanged`, no duplicate row. A stale `updatedAt` → 409 through the shared record-conflict UI.

### Journey J-002 — Send to two recipients (REQ-002, REQ-008)

1. From the agreement detail, staff with `agreements.send` clicks **Send for signature**.
2. They add two recipients (name + email), set an expiry (default +30 days), and optionally set an access code.
3. On save, the envelope and both recipient rows are created; **the two raw links are shown once, in this response only, with a copy button and an explicit "these links will not be shown again" warning.**
4. Choosing **Send emails** delivers both invitations via `sendEmail`; each dispatch writes a `sent` audit event.
5. **Failure:** a send failure for one recipient does not roll back the envelope. That recipient shows `send_failed` with a **Resend** action; the audit records the failure. Duplicate emails on one envelope → 400 `duplicate_recipient`. Expiry in the past → 400.

### Journey J-003 — Recipient signs (REQ-003, REQ-004, REQ-005)

1. The recipient opens `/sign/{token}`. If an access code is set, they enter it first; success sets a 30-minute signing-session cookie.
2. The page renders the frozen document — sanitized HTML and/or the PDF streamed through the token guard. `opened` and `viewed` audit events are written.
3. Below the document: the electronic-records disclosure as an explicit, unchecked checkbox. The **Sign** control stays disabled until it is ticked; ticking writes `consented` with its own timestamp.
4. They choose **Type** (name → script preview) or **Draw** (canvas), and see the adopted signature previewed.
5. They click **Sign and complete**. The request carries the consent flag, the signature payload, and the document hash the page rendered.
6. Server-side, in one transaction: verify token → verify not expired/voided/already signed → recompute and compare the document hash → write signature + evidence + audit `signed` → advance recipient to `signed` → recompute envelope completion.
7. Post-commit: generate the signed PDF, emit `agreements.recipient.signed` (and `agreements.envelope.completed` if last), notify the sender, show the completion screen with a download.
8. **Failure:** signing an already-signed link → the completion screen, not an error (a re-click is not a fault). Expired/voided → the uniform "no longer available" screen. Document hash mismatch → 409 `document_changed` with "this document changed while you were reading it; request a new link" — **never** sign the new content silently. Canvas empty → client-side validation. Signature PNG failing `validateImageMagicBytes` / `validateImageDimensions` → 400.

### Journey J-004 — Review evidence and download (REQ-006, REQ-007)

1. Staff with `agreements.signatures.view` opens the envelope detail and sees each recipient's status, timestamps, IP, and user agent, plus the full audit trail in time order.
2. They download the signed PDF (source document + signature block + Certificate of Completion page).
3. On load, the version's `content_hash` is recomputed. Mismatch renders a prominent tamper warning and disables new envelopes against that version.
4. **Failure:** certificate generation failed → the row shows "certificate pending" with a **Regenerate** action; the signature and its evidence are already durable and are never blocked on the PDF.

### Journey J-005 — Decline or void (REQ-007)

1. A recipient clicks **Decline**, optionally giving a reason. Their status becomes `declined`; `declined` is audited; the sender is notified. Other recipients are unaffected and may still sign — the envelope simply can never complete.
2. Staff with `agreements.void` void an envelope with a required reason. All unsigned tokens stop resolving. Signatures already collected are retained and remain valid evidence of what those people signed.
3. **Failure:** voiding a `completed` envelope → 409 `envelope_completed`. Declining after signing → 409 `already_signed`.

## UI and Interaction Contracts

Reference pages inspected: `src/modules/example/components/TodosTable.tsx` (`ui.datatable`), `src/modules/example/backend/todos/create/page.tsx` + `page.meta.ts` (`ui.form-create`), `src/modules/example/backend/todos/[id]/edit/page.tsx` (`ui.form-edit`), `src/modules/example/frontend/example.tsx` (`ui.frontend-page`), `src/modules/example/frontend/middleware.ts` (`ui.frontend-page-middleware`), together with `.ai/guides/backend-ui.md`. Implementation MUST invoke `om-backend-ui-design` before any UI slice, and additionally read its `references/frontend-and-design-system.md` for the public signing page.

| Surface / route | Purpose and primary actions | Data source / mutations | Closest installed reference | Canonical shell / components | Required states | Requirement IDs |
|---|---|---|---|---|---|---|
| `/backend/agreements` | List; filter by status; search title; **Add agreement**; row → detail | `GET /api/agreements/agreements` | `src/modules/example/components/TodosTable.tsx` | `Page`, `PageBody`, `DataTable`, `StatusBadge`, `RowActions` | loading, empty, error, permission denied | REQ-001 |
| `/backend/agreements/create` | Title, body (`RichEditor`), PDF upload | `POST /api/agreements/agreements` | `src/modules/example/backend/todos/create/page.tsx` | `CrudForm`, `RichEditor`, attachment field | loading, validation error, server error, success | REQ-001 |
| `/backend/agreements/[id]/edit` | Edit draft; **Publish**; version history | `PUT /api/agreements/agreements/[id]`, `POST …/publish` | `src/modules/example/backend/todos/[id]/edit/page.tsx` | `CrudForm`, `CollapsibleSection`, `useConfirmDialog` | loading, empty, error, **conflict (409)**, success | REQ-001 |
| `/backend/agreements/[id]` | Detail: version history + envelope list; **Send for signature** | `GET /api/agreements/agreements/[id]`, `GET /api/agreements/envelopes?agreementId=` | `src/modules/example/components/TodosTable.tsx` | `Page`, `SectionHeader`, `DataTable`, `StatusBadge` | loading, empty, error, tamper warning | REQ-002, REQ-006 |
| `/backend/agreements/envelopes/create` | Recipient rows, expiry, access code; **one-time link reveal** | `POST /api/agreements/envelopes` | `src/modules/example/backend/todos/create/page.tsx` | `CrudForm`, repeatable field group, copy-to-clipboard | loading, validation error, per-recipient send error, success | REQ-002 |
| `/backend/agreements/envelopes/[id]` | Per-recipient status/evidence, audit timeline; resend, void, download | `GET /api/agreements/envelopes/[id]`, `GET /api/agreements/signatures?envelopeId=`, `POST …/void`, `POST …/resend` | `src/modules/example/backend/todos/[id]/edit/page.tsx` | `Page`, `SectionHeader`, `DataTable`, `StatusBadge`, `useConfirmDialog` | loading, empty, error, conflict, certificate-pending, tamper warning | REQ-006, REQ-007 |
| `/sign/[token]` **(public, unauthenticated)** | Access code → document → consent → sign/decline → download | `GET/POST /api/agreements/public/sign/[token]…` | `src/modules/example/frontend/example.tsx` | design-system primitives; **no backend chrome**, no nav, no auth-dependent components | loading, access-code, invalid/expired (uniform), consent-required, signing, success, already-signed, declined, error | REQ-003, REQ-004, REQ-009 |

### UI architecture

| Role | Navigation groups in order | Dashboard / injected widgets | Login-to-primary-task flow |
|---|---|---|---|
| Agreement author / sender | `Documents` → `Agreements` (list; create/edit/detail are `navHidden`) | none in v1 | login → Agreements → row → **Send for signature** → recipients → send (3 clicks from list) |
| Compliance reviewer | `Documents` → `Agreements` | none in v1 | login → Agreements → row → envelope → evidence (3 clicks) |
| Recipient (external) | none — the public page has no navigation shell at all | none | open link → (code) → read → consent → sign (2 interactions after reading) |

| Surface / widget | Empty state guidance and action | Responsive behavior | Keyboard / focus behavior |
|---|---|---|---|
| Agreements list | "No agreements yet. Create one to send it for signature." + **Add agreement** | `DataTable` collapses to its narrow layout | Standard table nav; row action reachable by keyboard |
| Envelope detail — recipients | "No recipients on this envelope." + **Add recipient** (draft only) | Recipient cards stack under `sm` | Timeline is an ordered list, readable by screen reader in time order |
| `/sign/[token]` | n/a (never empty — a resolvable token always has a document) | Single column ≤ 640px; the PDF viewer scrolls inside its own container, the page body never scrolls horizontally; the canvas accepts touch input and sizes to the viewport | Focus order: document → consent checkbox → method tabs → name/canvas → **Sign**. `Sign` stays `aria-disabled` with a linked explanation until consent is given. Status changes announced via `aria-live="polite"`. Typed-name entry is the accessible path when a canvas is not usable — the draw tab is never the only way to sign |

### `/backend/agreements` — Agreements list

```text
┌────────────────────────────────────────────────────────────┐
│ Agreements                                [+ Add agreement]│
│ [search title…] [status ▾] [columns ▾] [export ▾]          │
├────────────────────────────────────────────────────────────┤
│ Title            │ Status    │ Version │ Signed │ Updated  │
│ Contractor NDA   │ Published │ v3      │ 12/14  │ 2d ago   │
│ Service terms    │ Draft     │ —       │ —      │ 5h ago   │
├────────────────────────────────────────────────────────────┤
│ 1–20 of 34                                    [‹] [1] [›]  │
└────────────────────────────────────────────────────────────┘
```

### `/backend/agreements/envelopes/[id]` — Envelope detail

```text
┌────────────────────────────────────────────────────────────┐
│ Contractor NDA v3 — sent 2026-08-04     [Void] [Download ▾]│
│ Status: Partially signed (1/2)   Expires 2026-09-03        │
├────────────────────────────────────────────────────────────┤
│ Recipients                                                 │
│  ✓ Anna Kowalska  anna@…   Signed 2026-08-05 09:12 UTC     │
│      IP 203.0.113.7 · Chrome 141 / macOS  [View evidence]  │
│  ○ Jan Nowak      jan@…    Viewed 2026-08-05 10:02 UTC     │
│                                       [Resend] [Copy link] │
├────────────────────────────────────────────────────────────┤
│ Audit trail                                                │
│  2026-08-04 14:00  created   staff@…                       │
│  2026-08-04 14:01  sent      → anna@…, jan@…               │
│  2026-08-05 09:10  opened    anna@…  203.0.113.7           │
│  2026-08-05 09:11  consented anna@…  disclosure v1         │
│  2026-08-05 09:12  signed    anna@…  hash 9f2c…a41         │
└────────────────────────────────────────────────────────────┘
```

### `/sign/[token]` — Public signing page

```text
┌────────────────────────────────────────────────────────────┐
│ {Organization name}                                        │
│ Contractor NDA — please review and sign                    │
├────────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────────┐ │
│ │ {frozen document: sanitized HTML and/or PDF viewer}    │ │
│ │                                          (scrolls)     │ │
│ └────────────────────────────────────────────────────────┘ │
├────────────────────────────────────────────────────────────┤
│ [ ] I agree to use electronic records and signatures.      │
│     Read the disclosure.                                   │
│                                                            │
│  ( Type )  ( Draw )                                        │
│  Full name: [Anna Kowalska        ]                        │
│  Preview:   ┌──────────────────┐                           │
│             │  Anna Kowalska   │  (script)                 │
│             └──────────────────┘                           │
├────────────────────────────────────────────────────────────┤
│ By signing you agree to be legally bound by this document. │
│                          [Decline]   [Sign and complete]   │
└────────────────────────────────────────────────────────────┘
```

- **Behavior:** `Sign and complete` is disabled until consent is ticked and a signature is present; the disabled reason is shown, not just implied. Submission is single-flight and shows progress. The PDF viewer container owns its horizontal scroll. Declining opens a confirm dialog (Cmd/Ctrl+Enter submits, Escape cancels) with an optional reason.
- **Responsive and accessibility:** single column below 640px; canvas resizes to the viewport and accepts touch; every icon-only control has an accessible label; focus is trapped in dialogs and restored on close; the completion state is announced.
- **Localization:** all strings under the `agreements.*` namespace via `useT()` / `resolveTranslations()`; ship every locale the app already has (`en`, `de`, `es`, `pl`). The public page resolves locale from the recipient's stored preference, falling back to the organization default — **never** from an untrusted query parameter. Dates render in UTC with the offset shown explicitly, because the timestamp is legal evidence.
- **Design-system and theming:** semantic tokens only; `StatusBadge` for every status; light and dark verified; reduced-motion respected; no hard-coded palette values, no arbitrary Tailwind values, no `dark:` patches. The public page uses design-system primitives but **not** the backend shell, and must not import anything that assumes an authenticated session.

## Data Models

All six entities carry `tenant_id` and `organization_id` as `NOT NULL` UUIDs with a composite index matching their common filter, UUID primary keys, explicit scalar FK IDs, module-prefixed plural table names, and **no cross-module ORM relations**. Defined together in `src/modules/agreements/data/entities.ts`.

### `Agreement` — table `agreements`

| Field | Type / nullability | Scope / index | Sensitive | Lifecycle and validation |
|---|---|---|---|---|
| `id` | UUID, required | PK | no | immutable |
| `tenant_id` / `organization_id` | UUID, required | composite index `(tenant_id, organization_id, status)` | no | trusted context only |
| `title` | text, required | search token index | no | 1–200 chars |
| `description` | text, nullable | — | no | clearable to `null` |
| `status` | enum `draft`\|`published`\|`archived` | indexed | no | `draft` on create |
| `current_version_id` | UUID, nullable | — | no | scalar ID; set by publish |
| `created_by_user_id` | UUID, required | — | no | from auth context |
| `created_at` / `updated_at` | timestamptz, required | — | no | `updated_at` is the optimistic-lock version, returned as `updatedAt` |
| `deleted_at` | timestamptz, nullable | soft-delete field | no | delete blocked (409) while any non-draft envelope exists |

### `AgreementVersion` — table `agreement_versions` · **immutable, append-only**

| Field | Type / nullability | Scope / index | Sensitive | Lifecycle and validation |
|---|---|---|---|---|
| `id` | UUID, required | PK | no | immutable |
| `tenant_id` / `organization_id` | UUID, required | composite index `(tenant_id, organization_id, agreement_id)` | no | inherited from the agreement |
| `agreement_id` | UUID, required | indexed | no | scalar FK |
| `version_number` | int, required | unique `(agreement_id, version_number)` | no | `max + 1` at publish |
| `title_snapshot` | text, required | — | no | frozen |
| `body_html` | text, nullable | — | no | **already sanitized** by `sanitizeRichTextHtml` before persist |
| `source_attachment_id` | UUID, nullable | — | no | scalar ID into `attachments` |
| `source_pdf_sha256` | char(64), nullable | — | no | hash of the stored PDF bytes |
| `content_hash` | char(64), required | indexed | no | `SHA-256(JSON.stringify({title, bodyHtml, sourcePdfSha256}))` |
| `consent_text_version` | text, required | — | no | disclosure version in force at publish |
| `published_at` / `published_by_user_id` | timestamptz / UUID, required | — | no | immutable |

**No `updated_at`, no update command, no delete command.** Immutability is enforced by the absence of any mutation path, not by convention: the CRUD route exposes no `update`/`delete` action for this entity, and a regression test asserts that.

### `AgreementEnvelope` — table `agreement_envelopes`

| Field | Type / nullability | Scope / index | Sensitive | Lifecycle and validation |
|---|---|---|---|---|
| `id` | UUID, required | PK | no | immutable |
| `tenant_id` / `organization_id` | UUID, required | composite index `(tenant_id, organization_id, status)` | no | trusted context only |
| `agreement_id` / `version_id` | UUID, required | indexed | no | scalar IDs; version must be published |
| `subject` / `message` | text, nullable | — | no | email copy |
| `status` | enum `draft`\|`sent`\|`partially_signed`\|`completed`\|`declined`\|`voided`\|`expired` | indexed | no | transitions per the state rule |
| `expires_at` | timestamptz, required | index `(status, expires_at)` | no | future at creation; default +30 days |
| `access_code_hash` | text, nullable | — | yes (credential) | hashed; never returned by any API |
| `completed_at` / `voided_at` | timestamptz, nullable | — | no | set once |
| `void_reason` | text, nullable | — | no | required when voiding |
| `created_by_user_id` | UUID, required | — | no | from auth |
| `created_at` / `updated_at` | timestamptz, required | — | no | `updated_at` is the lock version |

### `AgreementRecipient` — table `agreement_recipients`

| Field | Type / nullability | Scope / index | Sensitive | Lifecycle and validation |
|---|---|---|---|---|
| `id` | UUID, required | PK | no | immutable |
| `tenant_id` / `organization_id` | UUID, required | composite index `(tenant_id, organization_id, envelope_id)` | no | trusted context only |
| `envelope_id` | UUID, required | indexed | no | scalar FK |
| `full_name` | text, required | — | **encrypted** | 1–200 chars |
| `email` | text, required | — | **encrypted** | RFC-valid |
| `email_hash` | text, required | unique `(envelope_id, email_hash)` | no (derived) | `computeEmailHash(email)`; enforces one row per email per envelope |
| `customer_id` | UUID, nullable | indexed | no | optional scalar link; the snapshot above stays authoritative |
| `role` | enum `signer` | — | no | `signer` only in v1; column exists so adding `cc` is additive |
| `token_hash` | text, required | **unique**, indexed | no (derived) | `hashAuthToken(raw)`; the raw token is never persisted |
| `status` | enum `pending`\|`opened`\|`viewed`\|`signed`\|`declined`\|`expired`\|`send_failed` | indexed | no | monotonic |
| `decline_reason` | text, nullable | — | yes (free text about a person) | encrypted |
| `last_sent_at` / `reminder_count` | timestamptz / int | — | no | reminder bookkeeping |
| `created_at` / `updated_at` | timestamptz, required | — | no | lock version |

### `AgreementSignature` — table `agreement_signatures` · **append-only**

| Field | Type / nullability | Scope / index | Sensitive | Lifecycle and validation |
|---|---|---|---|---|
| `id` | UUID, required | PK | no | immutable |
| `tenant_id` / `organization_id` | UUID, required | composite index `(tenant_id, organization_id, envelope_id)` | no | derived from the recipient row |
| `envelope_id` / `version_id` | UUID, required | indexed | no | scalar IDs |
| `recipient_id` | UUID, required | **unique** | no | one signature per recipient, enforced by the DB |
| `signer_name_snapshot` / `signer_email_snapshot` | text, required | — | **encrypted** | frozen at signing; survives recipient edits |
| `signature_method` | enum `typed`\|`drawn` | — | no | — |
| `typed_name` | text, nullable | — | **encrypted** | required when `typed` |
| `signature_image_attachment_id` | UUID, nullable | — | no | rendered PNG for both methods |
| `signed_document_hash` | char(64), required | — | no | must equal the version's recomputed `content_hash` at signing time |
| `consent_text_version` | text, required | — | no | which disclosure was accepted |
| `consented_at` | timestamptz, required | — | no | strictly **before** `signed_at`; enforced by a check constraint |
| `signed_at` | timestamptz, required | indexed | no | server UTC only |
| `signer_ip` | inet-as-text, required | — | **encrypted** | from `getClientIp` |
| `signer_user_agent` | text, required | — | no | truncated to 512 chars |
| `certificate_attachment_id` | UUID, nullable | — | no | null until generated; regenerable |
| `created_at` | timestamptz, required | — | no | — |

**No `updated_at`, no update or delete command.** A wrong signature is corrected by voiding the envelope and re-issuing, which is itself audited.

### `AgreementAuditEvent` — table `agreement_audit_events` · **append-only**

| Field | Type / nullability | Scope / index | Sensitive | Lifecycle and validation |
|---|---|---|---|---|
| `id` | UUID, required | PK | no | immutable |
| `tenant_id` / `organization_id` | UUID, required | composite index `(tenant_id, organization_id, envelope_id, occurred_at)` | no | trusted context or token-derived |
| `envelope_id` | UUID, required | indexed | no | scalar FK |
| `recipient_id` | UUID, nullable | indexed | no | null for envelope-level events |
| `event_type` | enum `created`\|`sent`\|`delivered`\|`send_failed`\|`opened`\|`viewed`\|`consented`\|`signed`\|`declined`\|`reminded`\|`expired`\|`voided`\|`certificate_generated` | indexed | no | stable IDs |
| `actor_type` | enum `staff`\|`recipient`\|`system` | — | no | — |
| `actor_ref` | text, nullable | — | no | user ID or recipient ID; never a raw token |
| `ip` | text, nullable | — | **encrypted** | — |
| `user_agent` | text, nullable | — | no | truncated to 512 |
| `metadata` | jsonb, nullable | — | no | small, non-PII; never a token, code, or signature payload |
| `occurred_at` | timestamptz, required | indexed | no | server UTC |

### Encryption, search, retention, migrations

- **Encryption map** (`src/modules/agreements/encryption.ts`, registered in `defaultEncryptionMaps`): `AgreementRecipient.full_name`, `.email`, `.decline_reason`; `AgreementSignature.signer_name_snapshot`, `.signer_email_snapshot`, `.typed_name`, `.signer_ip`; `AgreementAuditEvent.ip`. Reads go through `findWithDecryption` / `findOneWithDecryption` with both scope IDs. `email_hash` is the deterministic sibling for equality lookup.
- **Search:** `search.ts` covers `Agreement.title` and, for the recipient list, routes through `findEntityIdsBySearchTokens` — an `$ilike` on the encrypted recipient email would silently return an empty page indistinguishable from a real no-match.
- **Retention:** append-only rows are never purged by the app. A retention policy is out of scope for v1; the Risks table records it.
- **Migrations:** change `data/entities.ts`, run `yarn generate`, then `yarn db:generate` as a diff probe, review every statement, keep only this module's, update `.snapshot-open-mercato.json`. **Ask before `yarn db:migrate`.** Enabling `attachments` (Phase 1) and `queue`/`scheduler` (Phase 5) activates those modules' own migrations — call this out at each phase gate.

## API, Command, and Error Contracts

Every route declares per-method `metadata` (`requireAuth`, `requireFeatures`) and a matching `openApi` export built with `createCrudOpenApiFactory` / `createPagedListResponseSchema`, or a typed `OpenApiRouteDoc`. Routes validate and dispatch; commands own every write.

### Backend (authenticated)

| Method | Path | Auth and feature gate | Input | Success / event | Errors and concurrency | REQ |
|---|---|---|---|---|---|---|
| `GET` | `/api/agreements/agreements` | auth + `agreements.view` | Zod query: page, pageSize, status, q, sort | `{ items, totalCount }` incl. `updatedAt` | 400/401/403 | REQ-001 |
| `POST` | `/api/agreements/agreements` | auth + `agreements.manage` | `{ title, description?, bodyHtml?, sourceAttachmentId? }` | 201 + `agreements.agreement.created` | 400/403 | REQ-001 |
| `PUT` | `/api/agreements/agreements/[id]` | auth + `agreements.manage` | as above, partial | 200 + `agreements.agreement.updated` | 400/403/404/**409 lock** | REQ-001 |
| `DELETE` | `/api/agreements/agreements/[id]` | auth + `agreements.manage` | — | 200 + `agreements.agreement.deleted` (soft) | 403/404/409 `has_envelopes` | REQ-001 |
| `POST` | `/api/agreements/agreements/[id]/publish` | auth + `agreements.manage` | `{}` + lock header | 201 `{ versionId, versionNumber, contentHash }` + `agreements.version.published` | 400 `agreement_empty` / 409 `version_unchanged` / 409 lock | REQ-001 |
| `GET` | `/api/agreements/envelopes` | auth + `agreements.view` | page, pageSize, agreementId, status | `{ items, totalCount }` — **never** `token_hash` or `access_code_hash` | 400/403 | REQ-002 |
| `POST` | `/api/agreements/envelopes` | auth + `agreements.send` | `{ versionId, subject?, message?, expiresAt?, accessCode?, recipients: [{ fullName, email, customerId? }] }` | 201 `{ envelope, recipients, signingLinks[] }` — **`signingLinks` is returned exactly once and never again** + `agreements.envelope.created` | 400 `duplicate_recipient` / 400 `version_not_published` / 403 | REQ-002 |
| `POST` | `/api/agreements/envelopes/[id]/send` | auth + `agreements.send` | `{ recipientIds? }` | 200 `{ sent[], failed[] }` + `agreements.envelope.sent` | 403/404/409 `not_sendable`; per-recipient failures are partial, not fatal | REQ-008 |
| `POST` | `/api/agreements/envelopes/[id]/recipients/[rid]/resend` | auth + `agreements.send` | `{ regenerateToken?: boolean }` | 200 + audit `sent` | 403/404/409 `already_signed`; rate limited per recipient | REQ-008 |
| `POST` | `/api/agreements/envelopes/[id]/void` | auth + `agreements.void` | `{ reason }` + lock header | 200 + `agreements.envelope.voided` | 400 `reason_required` / 409 `envelope_completed` / 409 lock | REQ-007 |
| `GET` | `/api/agreements/signatures` | auth + `agreements.signatures.view` | envelopeId, page, pageSize | `{ items, totalCount }` with decrypted evidence | 400/403 | REQ-006 |
| `GET` | `/api/agreements/signatures/[id]/certificate` | auth + `agreements.signatures.view` | — | 200 PDF stream via `checkAttachmentAccess` | 403/404/409 `certificate_pending` | REQ-006 |
| `POST` | `/api/agreements/signatures/[id]/certificate` | auth + `agreements.signatures.view` | `{}` | 202 regenerate | 403/404 | REQ-006 |
| `GET` | `/api/agreements/envelopes/[id]/audit` | auth + `agreements.signatures.view` | page, pageSize | `{ items, totalCount }` time-ordered | 403/404 | REQ-005 |

`makeCrudRoute` builds `/api/agreements/agreements` (all four actions), `/api/agreements/envelopes` (list + create only — no update/delete action is declared), and `/api/agreements/signatures` (list only). Publish, send, resend, void, and certificate are custom guarded command routes: they run registered mutation guards before mutating, merge guarded payload changes, and run post-success callbacks after commit, logging callback failures. `indexer: { entityType }` is declared on the agreements and envelopes routes.

### Public (unauthenticated, token-authorized)

**Uniform response rule:** unknown, malformed, expired, voided, and revoked tokens all return the **same** `404 { error: 'not_available' }` after the same amount of work. No 401/403/410 distinction, no timing signal, no hint that a token ever existed.

| Method | Path | Auth | Input | Success | Errors | REQ |
|---|---|---|---|---|---|---|
| `GET` | `/api/agreements/public/sign/[token]` | token | — | `{ organizationName, title, bodyHtml (sanitized), hasSourcePdf, contentHash, consentText, consentTextVersion, recipientName, status, expiresAt, requiresAccessCode }` + audit `opened`/`viewed` | 404 uniform; 401 `access_code_required` when a code is set and no valid session cookie | REQ-003 |
| `POST` | `/api/agreements/public/sign/[token]/access` | token | `{ accessCode }` | 200 + httpOnly signing-session cookie (30 min, `SameSite=Lax`, `Secure`, path-scoped to this token) | 404 uniform; 429 after 5 failures per token per hour, constant-time compare | REQ-003, REQ-009 |
| `GET` | `/api/agreements/public/sign/[token]/document` | token (+ session) | — | 200 PDF stream, `Content-Disposition: inline`, `Cache-Control: private, no-store` | 404 uniform | REQ-003 |
| `POST` | `/api/agreements/public/sign/[token]/sign` | token (+ session) | `{ consentAccepted: true, consentTextVersion, method: 'typed'\|'drawn', typedName?, signatureImage? (base64 PNG ≤ 256 KB), renderedContentHash }` | 201 `{ status, signedAt, certificateStatus }` + `agreements.recipient.signed` (+ `agreements.envelope.completed`) | 400 `consent_required` / 400 `invalid_signature` / 409 `document_changed` / 200 idempotent replay when already signed / 404 uniform / 429 | REQ-004, REQ-005 |
| `POST` | `/api/agreements/public/sign/[token]/decline` | token (+ session) | `{ reason? }` | 200 + `agreements.recipient.declined` | 409 `already_signed` / 404 uniform | REQ-007 |
| `GET` | `/api/agreements/public/sign/[token]/certificate` | token (+ session) | — | 200 PDF of **their own** signed copy | 404 uniform / 409 `certificate_pending` | REQ-006 |

**Public-route invariants** (every one of these is a test in TEST-009…TEST-012):

- The token appears **only** in the URL path. It is never logged, never written to `metadata`, never echoed in a response body, and never placed in a `Referer`-leaking query string.
- `tenantId` / `organizationId` come from the resolved recipient row and nothing else. No identifier in the body is read.
- Rate limits via `readEndpointRateLimitConfig`: per-IP and per-token on every public route; a stricter bucket on `/access` and `/sign`.
- `renderedContentHash` must equal the freshly recomputed `content_hash`. Mismatch → 409, never a silent signature over changed content.
- Signature PNG: size cap, `detectImageMimeType` + `validateImageMagicBytes` + `validateImageDimensions` from `attachments/lib/imageSafety.ts` before storage.
- `bodyHtml` is sanitized on write **and** re-sanitized on render. Double sanitization is deliberate: the write-side pass could predate a sanitizer update.
- Idempotency: re-POSTing `/sign` for an already-signed recipient returns 200 with the existing result, never a duplicate row — and the DB unique index on `recipient_id` is the actual guarantee.

### Commands

`agreements.agreement.create|update|delete`, `agreements.version.publish`, `agreements.envelope.create|send|void`, `agreements.recipient.resend|sign|decline|expire`, `agreements.certificate.generate`.

- Optimistic locking on every staff-facing update/action route via the command layer; `CrudForm` derives the header from `initialValues.updatedAt`, and custom client mutations use `buildOptimisticLockHeader(record.updatedAt)` and surface 409s through the shared record-conflict UI.
- `agreements.recipient.sign` wraps its phases in `withAtomicFlush(..., { transaction: true })`: write signature → write audit `signed` → advance recipient → recompute envelope completion. Attachment writes, certificate generation, notifications, events, and cache invalidation all run **after** commit. A certificate failure leaves the signature durable and the certificate regenerable — the legal record never depends on the PDF.
- Prefer `runCrudCommandWrite` for the CRUD-shaped commands so fork → atomic flush → custom fields → side effects compose in the correct order.

## Events, Jobs, Notifications, and Cross-Module Flows

Declared in `src/modules/agreements/events.ts` with `createModuleEvents(... as const)`; IDs past-tense and stable.

| Trigger | Producer | Consumer | Side effect | Retry / idempotency / audit |
|---|---|---|---|---|
| `agreements.agreement.created\|updated\|deleted` | CRUD commands | query index | index maintenance | factory-managed |
| `agreements.version.published` | `version.publish` | query index | index the new version | idempotent by version ID |
| `agreements.envelope.created` | `envelope.create` | — | audit `created` | in-transaction |
| `agreements.envelope.sent` | `envelope.send` | mail dispatcher | `sendEmail` per recipient; audit `sent`/`send_failed` | per-recipient; one failure never blocks the others; resend is explicit |
| `agreements.recipient.viewed` | public GET | — | audit `opened`/`viewed` | first-view only; repeat views coalesce within 60s so a refresh loop cannot flood the trail |
| `agreements.recipient.signed` | `recipient.sign` | certificate worker, notifications | generate signed PDF; notify sender | persistent idempotent subscriber keyed on signature ID; safe to retry |
| `agreements.envelope.completed` | `recipient.sign` (last signer) | notifications | notify sender "fully executed" | idempotent by envelope ID |
| `agreements.recipient.declined` | `recipient.decline` | notifications | notify sender | idempotent by recipient ID |
| `agreements.envelope.voided` | `envelope.void` | — | audit `voided`; invalidate tokens | in-transaction |
| `agreements.envelope.expired` | expiry sweep (Phase 5) | notifications | mark expired; notify sender | idempotent; re-running the sweep is a no-op |
| `agreements.certificate.generated` | certificate worker | — | attach certificate; audit | idempotent by signature ID; regeneration replaces the attachment |

- **Notification types** (registered with stable IDs and ACL-aware): `agreements.envelope.completed`, `agreements.recipient.declined`, `agreements.envelope.expired`. Client renderers link to the envelope detail.
- **Workers** (Phase 5, requires `queue` + `scheduler`): `agreements-reminders` (daily scheduler target — sends a reminder to `pending`/`opened`/`viewed` recipients on an envelope expiring within 7 days, at most once every 3 days per recipient, capped at 3 reminders, tracked by `reminder_count`) and `agreements-expiry` (hourly — moves past-due envelopes and their unsigned recipients to `expired`). Both are idempotent, take scoped serializable payloads, run domain writes through commands, and establish tenant cache context explicitly.
- **Optional-peer behavior:** `customers` linkage resolves through a guarded DI lookup and degrades to the stored identity snapshot when the record is absent. `notifications` is enabled, but the subscriber tolerates its absence — a missing notification never fails a signature.
- **Cache:** resolve through DI; keys mirror tenant+organization; invalidate after every successful write post-commit.

## Security, Privacy, and Compliance

- **Authorization:** declarative `requireFeatures` on every backend method and page; wildcard-aware matching via `authorizeFeatures` / the realm service; never role names. Public routes are token-authorized and carry no feature grants at all.
- **Tenant isolation:** all six entities are `NOT NULL` on both scope columns. Staff reads/writes filter on the authenticated scope. Public reads derive scope from the recipient row and fail closed when the token does not resolve. Attachment reads go through `checkAttachmentAccess`; attachment creation calls `assertAttachmentScopeInvariant` with **both** scope IDs set — a partial-null attachment is dead, unreadable data and must never be created.
- **Sensitive data:** signer names, emails, IPs, typed names, and decline reasons are encrypted via the module encryption map. Tokens and access codes are stored **hashed only**. Neither is ever logged, returned by a read API, or placed in audit `metadata`. Logging uses `createLogger('agreements')` with structured metadata, errors under `err`, and no payloads, tokens, or PII.
- **Abuse and failure modes:**
  - *Token enumeration* — 256-bit tokens; uniform 404; rate limiting per IP and per token.
  - *Access-code brute force* — constant-time compare; 5 attempts per token per hour then a hard block; every attempt audited.
  - *XSS on the public page* — `sanitizeRichTextHtml` at write and at render; a strict CSP on the signing route; the PDF renders in a sandboxed viewer.
  - *Replay* — the DB unique index on `signature.recipient_id` makes a duplicate signature impossible even under a race; the second request returns the first result.
  - *Content swap* — `renderedContentHash` echo check; version immutability; hash recomputation on every later read.
  - *Malicious upload* — magic-byte and dimension validation on signature PNGs, MIME and size limits on source PDFs, storage through the attachments driver only.
  - *Session fixation* — the signing-session cookie is httpOnly, `Secure`, `SameSite=Lax`, path-scoped to the single token, and 30 minutes long.
  - *Destructive action* — no hard delete anywhere; agreement delete is soft and blocked while envelopes exist; void requires a reason and is audited.
- **Compliance posture (ESIGN/UETA + eIDAS SES, Q-008):** the disclosure text is versioned and stored per signature; consent is separately timestamped and strictly precedes signing (DB check constraint); the audit trail is append-only; the certificate reproduces the entire chain. **Not claimed:** Advanced or Qualified signature status, trusted timestamping, or any jurisdiction-specific certification. Product copy must not imply otherwise — the Risks table tracks this.

## Integration Coverage

Self-contained tests against real API and UI paths, using `om-integration-tests` and the shared test environment. `OM_TEST_MODE=true` makes `sendEmail` capture to `OM_TEST_EMAIL_CAPTURE_PATH`, so the emitted signing link is assertable without a live provider.

| Test ID | Level | Setup / fixture | Actions | Assertions | REQ |
|---|---|---|---|---|---|
| TEST-001 | integration | tenant/org, staff with `agreements.manage` | create agreement → edit → publish → publish again unchanged | version row created with a 64-hex `content_hash`; second publish 409 `version_unchanged`; agreement `published` | REQ-001 |
| TEST-002 | security | two tenants, one agreement each | tenant B lists/reads/updates tenant A's agreement and version | 404/403, no field leaks in the body | REQ-001, REQ-009 |
| TEST-003 | integration | published version | create envelope with 2 recipients | 201; `signingLinks` present **once**; a follow-up GET of the envelope returns no token, no hash, no access code | REQ-002 |
| TEST-004 | integration | envelope with 2 recipients, `OM_TEST_MODE` | send | 2 captured emails; each captured `links[]` contains its own distinct `/sign/{token}`; audit shows 2 `sent` | REQ-008 |
| TEST-005 | integration | sent envelope | GET public token → POST sign (typed) | 201; signature row with consent < signed, hash match, IP + UA stored; audit `opened`,`viewed`,`consented`,`signed`; recipient `signed`; envelope `partially_signed` | REQ-003, REQ-004, REQ-005 |
| TEST-006 | integration | one of two signed | second recipient signs (drawn) | envelope `completed`, `completed_at` set, `agreements.envelope.completed` emitted, sender notification created | REQ-007 |
| TEST-007 | integration | signed envelope | GET certificate (staff and recipient) | 200 PDF; contains both signer names, the content hash, and every audit row; recipient can fetch only their own | REQ-006 |
| TEST-008 | integration | signed signature row | attempt update/delete of signature, version, and audit rows via every exposed route | no route accepts it (404/405); rows byte-identical afterwards | REQ-005 |
| TEST-009 | security | valid envelope | GET/POST with a random token, a signed token, a voided token, and an expired token | all return the identical `404 not_available` body; no field distinguishes the cases | REQ-009 |
| TEST-010 | security | envelope with access code | 6 wrong codes, then the correct one | 429 after 5; correct code rejected while blocked; all attempts audited; compare is constant-time | REQ-009 |
| TEST-011 | security | published version + sent envelope | force `content_hash` drift in the DB, then sign; separately POST `/sign` with a stale `renderedContentHash` | both 409 `document_changed`; no signature row; backend detail shows the tamper warning | REQ-009 |
| TEST-012 | security | agreement whose body contains `<script>`, `onerror=`, and a `javascript:` href | render the public page and the certificate | no executable content in either; sanitized on write and on render; CSP header present on `/sign/*` | REQ-009 |
| TEST-013 | UI | 2 recipients, 1 signed | load envelope detail; load the public page in light and dark at 375px and 1440px | loading/empty/error/conflict states; signing disabled until consent with a visible reason; focus order; `aria-live` on completion; no horizontal body scroll | REQ-003, REQ-004, REQ-006 |
| TEST-014 | integration | envelope expiring in 3 days, one unsigned recipient (Phase 5) | run the reminder worker twice, then the expiry worker twice | exactly one reminder email; `reminder_count` = 1; expiry idempotent; expired tokens then return the uniform 404 | REQ-008 |
| TEST-015 | integration | signature whose certificate generation throws | sign, then regenerate | signature and evidence durable with `certificate_pending`; regeneration attaches the PDF and audits `certificate_generated` | REQ-006 |

## Extension-Surface Traceability

Each added extension surface, the exact reference file it adapts, its phase, its own test, and its mechanism classification. All rows are `emitted-example` — every surface this module ships is one the reference module already emits.

| REQ | Surface | Reference capability → exact source file | Phase | Test | Classification |
|---|---|---|---|---|---|
| REQ-001 | Module metadata | `module.metadata` → `src/modules/example/index.ts` | 1 | TEST-001 | emitted-example |
| REQ-001 | Entities | `data.entities` → `src/modules/example/data/entities.ts` | 1 | TEST-001 | emitted-example |
| REQ-001 | Validators | `data.validators` → `src/modules/example/data/validators.ts` | 1 | TEST-001 | emitted-example |
| REQ-001 | Migration + snapshot | `data.migrations` → `src/modules/example/migrations/Migration20260804120546_example.ts` | 1 | TEST-001 | emitted-example |
| REQ-005 | Encryption map | `data.encryption-map` → `src/modules/example/encryption.ts` | 2 | TEST-005 | emitted-example |
| REQ-001 | ACL features | `module.acl-features` → `src/modules/example/acl.ts` | 1 | TEST-002 | emitted-example |
| REQ-001 | Default role grants | `module.setup-role-features` → `src/modules/example/setup.ts` | 1 | TEST-002 | emitted-example |
| REQ-001 | i18n catalogs (en/de/es/pl) | `module.i18n-catalogs` → `src/modules/example/i18n/en.json` | 1 | TEST-013 | emitted-example |
| REQ-001 | Agreements CRUD route | `api.crud-factory` → `src/modules/example/api/customer-priorities/route.ts` | 1 | TEST-001 | emitted-example |
| REQ-001 | Publish command | `commands.write` → `src/modules/example/commands/todos.ts` | 1 | TEST-001 | emitted-example |
| REQ-001 | Agreements list table | `ui.datatable` → `src/modules/example/components/TodosTable.tsx` | 1 | TEST-013 | emitted-example |
| REQ-001 | Agreement create form | `ui.form-create` → `src/modules/example/backend/todos/create/page.tsx` | 1 | TEST-013 | emitted-example |
| REQ-001 | Agreement edit form | `ui.form-edit` → `src/modules/example/backend/todos/[id]/edit/page.tsx` | 1 | TEST-013 | emitted-example |
| REQ-001 | Title search config | `search.module-config` → `src/modules/example/search.ts` | 1 | TEST-001 | emitted-example |
| REQ-002 | Envelope create route | `api.crud-factory` → `src/modules/example/api/customer-priorities/route.ts` | 2 | TEST-003 | emitted-example |
| REQ-002 | Send / void / resend routes | `api.custom-route` → `src/modules/example/api/organizations/route.ts` | 2 | TEST-004 | emitted-example |
| REQ-002 | Typed events | `events.typed-definitions` → `src/modules/example/events.ts` | 2 | TEST-005 | emitted-example |
| REQ-003 | Public signing page | `ui.frontend-page` → `src/modules/example/frontend/example.tsx` | 2 | TEST-009 | emitted-example |
| REQ-009 | Public route auth posture + rate limit | `ui.frontend-page-middleware` → `src/modules/example/frontend/middleware.ts` | 2 | TEST-009, TEST-010 | emitted-example |
| REQ-004 | Signing command | `commands.write` → `src/modules/example/commands/todos.ts` | 3 | TEST-005 | emitted-example |
| REQ-007 | Notification types + renderers | `notifications.type` → `src/modules/example/notifications.ts` | 3 | TEST-006 | emitted-example |
| REQ-006 | Certificate service DI registration | `module.di-registration` → `src/modules/example/di.ts` | 4 | TEST-007 | emitted-example |
| REQ-008 | Reminder + expiry workers | `runtime.bulk-operation-progress` → `src/modules/example/workers/todos-bulk-dispatch.ts` | 5 | TEST-014 | emitted-example |
| REQ-008 | Scheduler target | `module.setup-scheduler-target` → `src/modules/example/setup.ts` | 5 | TEST-014 | emitted-example |

The reference module is source-present and **unregistered**. Its activations, targets, routes, and grants apply only after an explicit opt-in, which this plan does not perform — each row above is a pattern to adapt, not behavior the app already has. Rename every `example` identifier per that module's copy/adapt checklist.

## Implementation Phases

Dependency-ordered. Only the current phase may be in progress; parallelism is limited to independent slices inside it. Each phase leaves a working app and closes on its own evidence.

### Phase 1 — Agreement authoring and immutable versions

- **Depends on:** none
- **Outcome:** staff author agreements with rich text and/or an uploaded PDF and publish content-hashed immutable versions.
- **Why this order / value delivered:** every later phase binds to a frozen version; nothing can be signed until versions exist. On its own it already replaces ad hoc document drafting with a versioned, searchable store.
- **Deliverables:** add `attachments` to `src/modules.ts`; module scaffold (`index.ts`, `acl.ts`, `setup.ts`, `i18n/{en,de,es,pl}.json`, `search.ts`); `Agreement` + `AgreementVersion` entities, validators, migration + snapshot; `agreements.agreement.create|update|delete` and `agreements.version.publish` commands; `/api/agreements/agreements` CRUD route + publish route with OpenAPI; `/backend/agreements` list, create, edit, detail pages.
- **Independent slices:** (a) module scaffold + ACL + i18n; (b) entities + migration; (c) commands + API; (d) backend UI. (d) depends on (c).
- **Requirements closed:** REQ-001
- **Tests:** TEST-001, TEST-002
- **Validation:** `yarn generate`, `yarn typecheck`, focused `yarn test`, targeted integration run
- **Exit gate:** an agreement is created, edited, published, and re-published-unchanged (409) through the real UI; the version row carries a 64-hex hash; a second tenant cannot see it; `attachments` migrations reviewed and the enablement explicitly approved; list and edit verified in light and dark at 375px and 1440px, including empty, error, and conflict states.

### Phase 2 — Envelopes, tokenized links, and the public document view

- **Depends on:** Phase 1 exit gate
- **Outcome:** staff issue per-recipient signing links; recipients open a hardened public page and read the exact frozen document; every open is audited.
- **Why this order:** the read path is the whole security perimeter. Hardening and proving it *before* any anonymous write exists is deliberate — TEST-009 through TEST-012 must be green before Phase 3 adds a write.
- **Deliverables:** `AgreementEnvelope`, `AgreementRecipient`, `AgreementAuditEvent` entities + migration; encryption map; token generation/hashing (**resolve the `auth` lib import question here — see the Reuse map**); `envelope.create|send|void` and `recipient.resend` commands; envelope API routes; `sendEmail` invitation with the link; public `GET /api/agreements/public/sign/[token]` + `/access` + `/document` with uniform responses and rate limiting; `/sign/[token]` page rendering the document, consent disclosure, and access-code screen (**sign action not yet present**); backend envelope create + detail pages; typed events.
- **Independent slices:** (a) entities + encryption + migration; (b) token + envelope commands + API; (c) public read API + hardening; (d) public page shell; (e) backend envelope UI. (c) depends on (b); (d) on (c).
- **Requirements closed:** REQ-002, REQ-003, and the read half of REQ-009
- **Tests:** TEST-003, TEST-004, TEST-009, TEST-010, TEST-012
- **Validation:** `yarn generate`, `yarn typecheck`, `yarn lint`, focused tests, targeted integration run
- **Exit gate:** two recipients receive distinct captured emails whose links open their own document and nobody else's; every invalid-token class returns a byte-identical 404; the access-code limiter blocks at 5; the XSS fixture renders inert with CSP present; no token or code appears in any response, log line, or audit row. **All four security tests green — this gate is not waivable.**

### Phase 3 — Signature capture, evidence, and completion *(the core outcome)*

- **Depends on:** Phase 2 exit gate
- **Outcome:** recipients consent and sign by typing or drawing; the full evidence set persists; envelopes complete when the last signer signs; staff review everything.
- **Deliverables:** `AgreementSignature` entity + migration (unique `recipient_id`, `consented_at < signed_at` check); `recipient.sign|decline` commands in one transaction with completion recomputation; public `/sign` and `/decline` routes with hash echo verification and idempotent replay; consent + typed/drawn capture UI with adopted-signature preview; signature PNG rendering, image-safety validation, attachment storage; `/api/agreements/signatures` + `/audit` read routes; envelope detail evidence panel and audit timeline; notification types for completed/declined.
- **Independent slices:** (a) entity + migration; (b) signing command + transaction; (c) public sign/decline API; (d) signing UI; (e) backend evidence UI; (f) notifications. (c) depends on (b); (d) on (c).
- **Requirements closed:** REQ-004, REQ-005, REQ-007, and the write half of REQ-009
- **Tests:** TEST-005, TEST-006, TEST-008, TEST-011, TEST-013
- **Validation:** `yarn generate`, `yarn typecheck`, `yarn lint`, `yarn test`, targeted integration run
- **Exit gate:** two recipients sign one envelope by both methods; it reaches `completed` with a sender notification; `consented_at < signed_at` holds on both rows; a stale hash is rejected 409; no exposed route can edit or delete a signature, version, or audit row; a double-submit produces exactly one signature; public page verified in light and dark at 375px and 1440px with keyboard-only signing.

### Phase 4 — Signed PDF and Certificate of Completion

- **Depends on:** Phase 3 exit gate
- **Outcome:** every signature yields a downloadable signed PDF with the certificate page appended; tampering is detected and surfaced on read.
- **Why this order:** the artifact is the deliverable people hand to a lawyer, but the legal record is already complete and durable without it — which is exactly why it comes after, and why generation failure never blocks signing.
- **Deliverables:** add `pdf-lib` (**dependency approval at this gate**); certificate service registered in `di.ts`; document composition — merge the source PDF when one exists, and for rich-text bodies draw the constrained typographic subset (headings, paragraphs, ordered/unordered lists, bold/italic, links) with `pdf-lib`, since it has no HTML layout engine; signature block; certificate page listing envelope ID, version, content hash, per-signer evidence, and the complete audit trail; store as an attachment; idempotent post-commit generation subscriber; staff and recipient download routes; regenerate action; `certificate_pending` state; hash recomputation with a tamper warning on the version and envelope detail.
- **Known limitation entering this phase:** body content outside the supported subset (tables, embedded images, custom styling) renders degraded in the PDF. The **evidence** — content hash, consent, audit trail — is unaffected, because the hash covers the sanitized source HTML, not the PDF rendering. Resolve Q-013 before building the composer.
- **Independent slices:** (a) certificate service + composition; (b) generation subscriber + storage; (c) download/regenerate routes; (d) tamper-warning UI.
- **Requirements closed:** REQ-006
- **Tests:** TEST-007, TEST-015
- **Validation:** `yarn generate`, `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build`, targeted integration run
- **Exit gate:** a completed envelope produces a PDF containing both signers, the content hash, and every audit row; a recipient can download only their own; a forced generation failure leaves the signature durable and regenerable; a DB-level hash drift raises the tamper warning and blocks new envelopes on that version; `pdf-lib` addition explicitly approved.

### Phase 5 — Delivery lifecycle: reminders and expiry

- **Depends on:** Phase 4 exit gate
- **Outcome:** unsigned recipients are reminded automatically and envelopes expire on schedule, both recorded in the audit trail.
- **Why this order / value delivered:** the only phase needing `queue` + `scheduler`. Isolating it last means the whole feature ships and works if that dependency is declined — expiry is already enforced at read time on every public request; the sweep only materializes the status.
- **Deliverables:** add `queue` and `scheduler` to `src/modules.ts` (**dependency approval at this gate**); `agreements-reminders` and `agreements-expiry` workers with idempotent handlers, bounded concurrency, and scoped payloads; scheduler targets in `setup.ts`; `recipient.expire` command; expiry notification; reminder bookkeeping (`reminder_count`, `last_sent_at`); envelope-detail reminder history.
- **Independent slices:** (a) module enablement + scheduler targets; (b) reminder worker; (c) expiry worker; (d) notification + UI history.
- **Requirements closed:** REQ-008
- **Tests:** TEST-014
- **Validation:** `yarn generate && yarn typecheck && yarn lint && yarn test && yarn build`, `yarn test:integration:ephemeral`
- **Exit gate:** the reminder worker run twice sends exactly one email and increments `reminder_count` once; the expiry worker is idempotent; expired tokens return the uniform 404; the sender is notified; the full validation gate passes.

## Requirement Traceability

| Requirement | Journey / surface | Data/API/event contracts | Phase | Tests | Acceptance criterion |
|---|---|---|---|---|---|
| REQ-001 | J-001, `/backend/agreements`, `/create`, `/[id]/edit` | `Agreement`, `AgreementVersion`, `GET\|POST\|PUT\|DELETE /api/agreements/agreements`, `POST …/publish`, `agreements.version.published` | 1 | TEST-001, TEST-002, TEST-013 | AC-001 |
| REQ-002 | J-002, `/backend/agreements/envelopes/create` | `AgreementEnvelope`, `AgreementRecipient`, `POST /api/agreements/envelopes`, `agreements.envelope.created` | 2 | TEST-003 | AC-002 |
| REQ-003 | J-003, `/sign/[token]` | `GET /api/agreements/public/sign/[token]`, `/access`, `/document`, audit `opened`/`viewed` | 2 | TEST-009, TEST-010, TEST-012, TEST-013 | AC-003 |
| REQ-004 | J-003, `/sign/[token]` | `AgreementSignature`, `POST …/sign`, `agreements.recipient.signed` | 3 | TEST-005, TEST-013 | AC-004 |
| REQ-005 | J-003, J-004, `/backend/agreements/envelopes/[id]` | `AgreementSignature`, `AgreementAuditEvent`, `GET …/audit` | 3 | TEST-005, TEST-008 | AC-005 |
| REQ-006 | J-004, envelope detail | `GET …/signatures/[id]/certificate`, `agreements.certificate.generated` | 4 | TEST-007, TEST-015 | AC-006 |
| REQ-007 | J-004, J-005, envelope detail | `agreements.envelope.completed\|voided`, `agreements.recipient.declined`, `POST …/void`, `POST …/decline` | 3 | TEST-006 | AC-007 |
| REQ-008 | J-002, J-005 | `sendEmail`, `POST …/send`, `…/resend`, reminder + expiry workers, `agreements.envelope.expired` | 2 (send) / 5 (reminders, expiry) | TEST-004, TEST-014 | AC-008 |
| REQ-009 | J-003, all public routes | uniform 404, rate limits, token-derived scope, `sanitizeRichTextHtml`, hash echo | 2 (read) / 3 (write) | TEST-009, TEST-010, TEST-011, TEST-012 | AC-009 |

## Rollout, Migration, and Rollback

- **Module enablement order:** `attachments` in Phase 1; `queue` + `scheduler` in Phase 5. Each activates that module's own migrations and default grants — review and approve at the phase gate. Adding a module is reversible by removing the entry, but its tables remain (harmless).
- **Migrations:** generated per phase via `yarn db:generate` as a diff probe; every statement reviewed, only this module's kept, `.snapshot-open-mercato.json` updated. **Ask before `yarn db:migrate`.** All five migrations are purely additive — new tables only, no alteration of any existing table.
- **Seeding:** `setup.ts` grants the new features to the intended default roles idempotently; run `yarn mercato auth sync-role-acls` for existing tenants. `seedExamples` may add one demo agreement; never a demo envelope with a live token.
- **Feature flag:** the module is gated by the `agreements.backend` ACL feature. Withholding the grant hides every backend surface. **The public `/sign/[token]` route is not ACL-gated by definition** — to disable it, remove the module from `src/modules.ts`. Note this explicitly at the Phase 2 gate; it is the one surface a permission change cannot switch off.
- **Observability:** `createLogger('agreements')` with child contexts (`signing`, `certificate`, `reminders`). Alertable signals: public-route 429 rate, `send_failed` count, `certificate_pending` age, hash-mismatch occurrences (a mismatch is always either a bug or tampering — never routine).
- **Rollback:** per phase, revert the code and remove the module entry; tables persist and can be dropped deliberately later. **After Phase 3 ships to production, rollback stops being clean** — collected signatures are legal records that must not be discarded. From that point forward, roll *forward*: void outstanding envelopes (audited, preserving existing signatures) and fix. Say this out loud at the Phase 3 gate.
- **Compatibility:** no installed contract changes. `.ai/guides/upstream/BACKWARD_COMPATIBILITY.md` applies to the module's own surfaces once shipped — API routes, entity/event/ACL/notification IDs, and the public token URL shape all become frozen surfaces. **The `/sign/{token}` URL shape is the most permanently frozen thing here:** links live in people's inboxes for months, so it can never be changed without a redirect that outlives every outstanding envelope.

## Risks and Tradeoffs

| Risk / tradeoff | Impact | Mitigation / detection | Residual risk |
|---|---|---|---|
| An unauthenticated public write path is the app's largest new attack surface | Cross-tenant data exposure or forged signatures | Token-derived scope, uniform responses, rate limiting, sanitization, hash echo, four dedicated security tests gating Phase 2 before any write exists | Non-zero; a novel bug in this path is the single most consequential defect class in the module |
| Simple Electronic Signature may be insufficient for some jurisdictions or document types | A signature is challenged and does not hold | Evidence set targets the ESIGN/UETA and eIDAS SES elements explicitly; the certificate reproduces the whole chain; product copy must never claim Advanced/Qualified status | High-value or regulated documents may still need QES — a separate spec |
| Rich text authored by staff renders on an unauthenticated page | Stored XSS reaching external recipients | Sanitize on write **and** on render; strict CSP on `/sign/*`; TEST-012 with script, `onerror`, and `javascript:` fixtures | A sanitizer bypass remains possible; double sanitization plus CSP is defense in depth, not proof |
| Losing a signing token means losing access | Recipient cannot sign | Raw links shown once at creation with an explicit warning; resend with `regenerateToken` issues a fresh token and audits the rotation | Intentional: recoverable tokens are not bearer credentials |
| Simultaneous signing by the last two recipients could double-complete | Duplicate notifications or an inconsistent envelope | Completion recomputed inside the signing transaction; unique index on `recipient_id`; completion notification idempotent by envelope ID | Low |
| Certificate generation fails or `pdf-lib` mis-renders an exotic source PDF | No downloadable artifact | Generation is post-commit and never blocks signing; `certificate_pending` state; regenerate action; TEST-015 | A specific PDF may fail repeatedly; the evidence is still complete and the signature still valid |
| Signature and audit rows accumulate without a retention policy | Unbounded growth; privacy-request friction | Append-only by design; documented as out of scope for v1 | A GDPR erasure request has no automated path in v1 — legal-hold vs erasure is a real conflict that needs its own decision |
| `sendEmail` depends on `RESEND_API_KEY`; misconfiguration throws | Invitations silently undelivered | Per-recipient failures surface as `send_failed` with a resend action and an audit row; never fatal to the envelope | Operator must configure the key; a bounce is invisible to us (no webhook in v1) |
| Enabling `attachments`, `queue`, and `scheduler` widens the deployed surface | New migrations, workers, grants, and connection-pool demand | Enabled one phase at a time with explicit approval; connection budget respected (`web + worker + scheduler ≤ max_connections`) | Operational footprint grows; unavoidable given Q-004 and Q-007 |
| Immutable versions plus append-only signatures mean mistakes cannot be edited away | Staff error requires void + re-issue | Publish confirm dialog states the consequence; void requires a reason and is audited | Intentional — editability and evidentiary value are mutually exclusive here |

## Acceptance Criteria

- [ ] **AC-001** — A staff user with `agreements.manage` creates an agreement with rich text and a PDF, publishes it, and the version row is immutable with a verifiable 64-hex `content_hash`; a second identical publish is rejected 409.
- [ ] **AC-002** — A staff user with `agreements.send` creates an envelope for two recipients; each raw link is shown exactly once at creation and is unobtainable from any later read.
- [ ] **AC-003** — Each recipient opens their own link with no account, sees the exact frozen document, and cannot reach any other recipient's, envelope's, or tenant's data by any request they can construct.
- [ ] **AC-004** — A recipient signs only after an explicit, separately-timestamped consent and a distinct affirmative action; typed and drawn both produce a stored signature image.
- [ ] **AC-005** — Every signature row carries consent timestamp and disclosure version, `consented_at < signed_at`, the matching document hash, signer IP and user agent, and a complete append-only audit trail; **no exposed route can edit or delete a signature, version, or audit row.**
- [ ] **AC-006** — Staff download a signed PDF containing every signer's evidence, the content hash, and the full audit trail; a certificate-generation failure never invalidates or blocks a signature.
- [ ] **AC-007** — The envelope reaches `completed` only when every signer has signed, notifying the sender; declining and voiding both work, are audited, and preserve existing signatures.
- [ ] **AC-008** — Invitations, resends, reminders, and expiry are delivered and recorded; reminders are capped and idempotent under repeated worker runs.
- [ ] **AC-009** — Unknown, expired, voided, and already-signed tokens are indistinguishable in response body and status; access-code attempts are rate limited and constant-time compared; authored HTML is inert on the public page; a changed document is rejected 409 rather than silently signed.
- [ ] Every listed backend surface matches its recorded Open Mercato reference and uses the canonical shell/components, shared API helpers, semantic tokens, and complete loading, empty, error, conflict, keyboard, accessibility, responsive, light-mode, and dark-mode states.
- [ ] Every affected API and UI path has self-contained integration coverage and `yarn generate && yarn typecheck && yarn lint && yarn test && yarn build` passes.

## Final Compliance Report

| Check | Status | Evidence / resolution |
|---|---|---|
| Applicable `AGENTS.md` files and routed guides/skills reviewed | pass | Root `AGENTS.md`; `.ai/guides/spec-delivery.md`, `contracts.md`, `backend-ui.md`, `integrations.md`; `.ai/guides/modules/{notifications,communication_channels}.md`; `node_modules/@open-mercato/core/src/modules/attachments/AGENTS.md`; `node_modules/@open-mercato/shared/AGENTS.md`; `src/modules/example/README.md` + `references/surface-inventory.json`; `om-spec-writing` |
| Data models, APIs, events, UI, and tests are internally consistent | pass | Requirement Traceability maps all nine REQs to entities, routes, events, phases, and tests; Extension-Surface Traceability maps 24 surfaces to exact reference files |
| Every workflow completes end to end without a catch-all integration phase | pass | J-001…J-005 each close inside a named phase; Phases 4 and 5 add distinct capabilities (artifact, lifecycle), not deferred earlier work |
| Platform-native reuse and extension points were chosen before custom code | pass | Reuse and Ownership Map — 13 reused capabilities; the only new code is the domain the platform does not own, plus one approved dependency |
| UI contracts identify references, canonical components, and theme/state coverage | pass | UI table names the exact `src/modules/example/**` reference per surface; `DataTable`/`CrudForm`/`RichEditor`/`StatusBadge`; states enumerated; light/dark and 375px/1440px in every UI exit gate |
| Every phase has dependencies, bounded slices, tests, value, and an observable exit gate | pass | Phases 1–5, each with depends-on, slices, requirement IDs, test IDs, validation commands, and a concrete exit gate |

**Verdict:** `Ready for implementation` — pending the user's explicit go-ahead and the three gate-time approvals called out below.

## Open Questions

All eight gate questions are resolved (see **Resolved Gate Decisions**). Three approvals remain, each deliberately deferred to the phase that needs it so it can be declined without losing the feature:

| ID | Question | Owner | Blocking? | Resolution / decision date |
|---|---|---|---|---|
| Q-009 | Approve adding `attachments` to `src/modules.ts` and applying its migrations | user | blocks Phase 1 only | resolved 2026-08-10 — approved |
| Q-010 | Approve `pdf-lib` as a new runtime dependency | user | blocks Phase 4 only | pending |
| Q-011 | Approve adding `queue` + `scheduler` to `src/modules.ts` (reminders and the expiry sweep; read-time expiry enforcement works without them) | user | blocks Phase 5 only | pending |
| Q-012 | Confirm at Phase 2 whether `generateAuthToken` / `hashAuthToken` / `computeEmailHash` from `@open-mercato/core/modules/auth/lib/*` are supported public imports; if not, wrap `node:crypto` in one app-local helper with the same shape | implementer | blocks Phase 2 only | pending — resolve in-phase, no user input needed |
| Q-013 | `pdf-lib` cannot render HTML. Is the constrained typographic subset (headings, paragraphs, lists, bold/italic, links) acceptable for rich-text bodies in the signed PDF, or is faithful HTML fidelity required — which would add a headless-browser renderer? | user | blocks Phase 4 only | pending — default is the subset |

## Implementation Status

Source doc: `.ai/specs/2026-08-10-agreements-e-signature.md`

| Phase | State | Dependencies | Acceptance IDs | Focused validation | Exit gate |
|---|---|---|---|---|---|
| Phase 1 — Agreement authoring and immutable versions | in_progress | none | AC-001 | `yarn generate`, `yarn typecheck`, `yarn lint`, `yarn test` all green; manual E2E against real Postgres **plus** 4 reusable Playwright specs, all green against a live instance | Agreement created/edited/published/re-published-unchanged (409) verified through the real UI/API and now a repeatable `TC-AGREEMENTS-001` spec (including a second content change correctly minting version 2 with a different hash); 64-hex hashed version persisted; `attachments` migration reviewed and applied; ACL enforced (employee 403 on manage, both manually and in `TC-AGREEMENTS-001`); cross-organization isolation verified end-to-end in `TC-AGREEMENTS-002` (list, direct id lookup, edit, and publish all correctly deny/hide an org-A agreement from an org-B user); narrow-width (375px, no horizontal overflow) and a fully keyboard-driven sign flow verified in `TC-AGREEMENTS-003` against the public signing page, plus a 1440px layout-integrity check |
| Phase 2 — Envelopes, tokenized links, public document view | in_progress | Phase 1 | AC-002, AC-003 (read half), AC-009 (read half) | `yarn generate`, `yarn typecheck`, `yarn lint`, `yarn test` all green; manual E2E against real Postgres — remaining: TEST-009/TEST-010/TEST-012 as reusable Playwright specs | Envelope created with N recipients, raw links returned exactly once; public GET resolves a valid token, decrypts recipient name, sanitizes body, advances `pending→opened` and audits `opened`+`viewed` once (not on repeat views); unknown/malformed/voided tokens return an identical 404; access-code gate enforces a session cookie (401 without one), wrong code and unknown token are indistinguishable (404), rate limiting confirmed on both read and access-code buckets; ACL enforced (`agreements.send`/`.void`/`.signatures.view` 403 for view-only role); send/resend degrade to `send_failed` without failing the request when email delivery fails; full backend UI round trip (compose → one-time link reveal → detail → resend/void) verified in a real browser |
| Phase 3 — Signature capture, evidence, completion | in_progress | Phase 2 | AC-004, AC-005, AC-007, AC-009 (write half) | `yarn generate`, `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build` all green; manual E2E against real Postgres — remaining: TEST-005/TEST-006/TEST-008/TEST-011/TEST-013 as reusable Playwright specs | Both signing methods (typed + drawn) exercised end-to-end through the real UI, including keyboard-only; drawn method's PNG stored on the private attachments partition and verified in the DB; envelope reaches `completed` on the sole signer and the sender receives a notification; `consented_at < signed_at` holds (verified in Postgres); a stale/tampered hash is rejected 409; declined-then-sign is rejected 409 `already_signed`; decline is idempotent; a genuine concurrent double-submit was reproduced, found to surface a raw 500 on the losing request, and fixed to return a clean idempotent-replay 200 instead (DB `Unique(recipient_id)` constraint + `UniqueConstraintViolationException` catch) — exactly one signature row confirmed per recipient afterward |
| Phase 4 — Signed PDF and Certificate of Completion | in_progress | Phase 3 | AC-006 | `yarn generate`, `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build` all green; manual E2E against real Postgres | Both content paths verified live: a real uploaded source PDF merges verbatim (byte-identical page content, confirmed by reading the streamed bytes back) with a correctly composed Certificate of Completion page appended; a rich-text-only agreement renders through the constrained typographic subset with a real bug found and fixed (see below). Staff download/regenerate and the public per-recipient download both verified through the real UI/API against a live-generated PDF. The tamper-detection gate was verified in both directions — untampered content creates an envelope normally; a version whose stored `content_hash` was deliberately made inconsistent with its own fields (direct DB write, then reverted) is rejected 409 `content_tampered` on `envelope.create` |
| Phase 5 — Delivery lifecycle: reminders and expiry | in_progress | Phase 4 | AC-008 | `yarn generate`, `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build` all green; scheduler registration verified live in Postgres; command write logic verified live via direct dispatch (real DB effects, real send-failure handling) | `queue` (already an existing dependency, not newly added) + `scheduler` enabled with approval; two scheduler targets registered per tenant/org (daily cron reminder sweep, hourly interval expiry sweep) and confirmed present with correct schedule type/value/target queue in `scheduled_jobs`; `agreements.envelope.expire` verified idempotent (a live overdue envelope moved `sent → expired` with its unsigned recipient cascaded to `expired`, a replayed call correctly reported `alreadyExpired: true`, a sender notification was created); `agreements.recipient.remind` verified on all three branches — send failure correctly leaves `reminderCount` at 0 (never counts a failed attempt against the cap), a recipient already at the 3-reminder cap is correctly rejected `reminder_limit_reached`, and a non-remindable recipient status is correctly rejected `not_remindable`. **Not verified live**: the scheduler's own tick → enqueue → worker-dequeue delivery path — see the known gap below |

### Phase 1 progress

- [x] Module scaffold + ACL + i18n (`index.ts`, `acl.ts`, `setup.ts`, `i18n/{en,de,es,pl}.json`, `search.ts`, `src/modules.ts` entries for `agreements` and `attachments`) — `yarn generate` registers the module; nav item, page, and ACL grants confirmed live
- [x] Entities + migration (`Agreement`, `AgreementVersion`, validators, migration + snapshot) — migration reviewed (additive, two new tables only) and applied to a real dev Postgres
- [x] Commands + API (`agreement.create|update|delete`, `version.publish`, `/api/agreements/agreements` CRUD + `/publish` route, `events.ts`) — exercised live: create, update, optimistic-lock 409, publish (64-hex hash, version row correct), duplicate-publish 409 `version_unchanged`, ACL 403 for view-only role
- [x] Backend UI (`/backend/agreements` list/create/edit/detail with `DataTable` + `CrudForm` + `RichEditor`) — full create→list→edit round trip driven in a real browser (light + dark); found and fixed a real bug (`DataTable` initial sort referenced a non-existent `updated_at` column)
- [x] Unit tests: `lib/contentHash.test.ts` (6 tests), `lib/scope.test.ts` (10 tests) — `yarn test src/modules/agreements` green
- [x] **Backfilled**: `TC-AGREEMENTS-001.spec.ts` / `TC-AGREEMENTS-002.spec.ts` / `TC-AGREEMENTS-003.spec.ts` under `src/modules/agreements/__integration__/` — 4 tests, all green against a live instance (`BASE_URL=... npx playwright test --config .ai/qa/tests/playwright.config.ts src/modules/agreements/__integration__`):
  - **TC-AGREEMENTS-001** — create → edit → publish (v1, 64-hex hash) → re-publish unchanged (409 `version_unchanged`) → edit again → publish (v2, different hash); a second test confirms `employee` (view-only) gets 403 on create while list stays 200
  - **TC-AGREEMENTS-002** — cross-*organization* isolation (not cross-tenant — see the test file's own doc comment for why this is the equivalent, provisionable-via-API substitute: every scoped query in this module filters `tenantId` and `organizationId` identically, so a second org exercises the same code path a second tenant would, mirroring the installed `search` module's own `TC-SEARCH-004` precedent for the same tradeoff). Provisions a real second organization + scoped role + user via the directory/auth APIs (superadmin), then confirms an org-B user cannot see an org-A agreement in the list, cannot find it by direct id lookup, and cannot edit or publish it
  - **TC-AGREEMENTS-003** — the public `/sign/[token]` page at 375px has zero horizontal overflow, then a fully keyboard-driven flow (focus the consent checkbox, Space, Tab through both method tabs to the typed-name input, type, Tab to the Sign button, Enter) reaches the signed-confirmation state, re-verified at 1440px for layout integrity
  - Two real bugs were found and fixed **in the test code** while authoring these (not app bugs): the CRUD factory's `PUT`/`DELETE` routes take `id` in the JSON body against the base path (`/api/agreements/agreements`), not as a URL path segment — the first draft of every spec guessed a RESTful `/agreements/{id}` shape and got 404s that would have silently passed as false-positive "403 or 404" assertions in the isolation test; and the `Checkbox` primitive renders `<button role="checkbox">` (Radix), not a native `<input>`, so `page.locator('input[type="checkbox"]')` never matched — fixed to `page.getByRole('checkbox')`, and blind Tab-counting from page load (fragile — depends on initial focus state, not the page's own tab order) was replaced with `.focus()` on the checkbox directly as the keyboard sequence's known starting point
- [x] Cross-organization isolation exercised with a real second organization (see `TC-AGREEMENTS-002` above) — a genuine second *tenant* was judged unnecessary given the identical-code-path reasoning documented in the spec file itself; not attempted this pass
- [x] Narrow-width (375px) and keyboard-flow UI pass — captured for the public signing page via `TC-AGREEMENTS-003` (Playwright's `setViewportSize` has no equivalent to the interactive browser tool's `resize_window` limitation noted in every other phase's progress notes). The equivalent pass for `/backend` pages (list/create/edit) remains undone — lower priority, since those are behind staff auth and were already confirmed at standard widths in light+dark

### Phase 2 progress

- [x] Entities + migration (`AgreementEnvelope`, `AgreementRecipient`, `AgreementAuditEvent`) + `encryption.ts` (fullName/email/declineReason/ip, `email_hash` sibling) — migration reviewed (additive, three new tables) and applied; `entities seed-encryption` + `auth sync-role-acls` run for the existing tenant
- [x] Token/session primitives (`lib/tokens.ts`, `lib/signingSession.ts`, `lib/publicToken.ts`, `lib/publicRateLimit.ts`) — Q-012 resolved: `auth/lib/*` token helpers are not an established cross-module import, so this module owns an independent HMAC-based implementation instead
- [x] Commands (`envelope.create|send|void`, `recipient.resend`) — real undo intentionally omitted (`isUndoable: false`); "send" mints fresh tokens rather than reusing create-time ones (the raw token is never persisted, so there is nothing to reuse) — documented in code
- [x] Staff API (`/api/agreements/envelopes` list+create, `/[id]/send`, `/[id]/void`, `/[id]/recipients/[id]/resend`, `/api/agreements/recipients`, `/[id]/audit`) — shared `lib/commandRoute.ts` extracted (and the Phase 1 publish route refactored onto it) to keep the guard/dispatch/error-mapping path identical across all custom action routes
- [x] Public API (`GET /public/sign/[token]`, `POST /access`, `GET /document`) — uniform 404 verified for unknown/malformed/voided/expired-scoped tokens; access-code gate verified (401 no session, 404 wrong code, 200 + signed httpOnly cookie on success, case/whitespace-insensitive); rate limiting verified on both buckets (429 after exhausting the 5/hour access-code budget; read bucket confirmed via a 15-request burst with no false trip)
- [x] Public frontend page (`/sign/[token]`, read-only per phase scope) — verified end-to-end in a real browser: decrypted recipient name, sanitized body, consent checkbox, access-code screen
- [x] Backend UI (`EnvelopesSection` on the agreement edit page, envelope compose form, envelope detail with resend/void + audit timeline) — full create → one-time-link-reveal → detail → resend/void round trip driven in a real browser
- [x] Unit tests: `lib/tokens.test.ts` (14 tests), `lib/signingSession.test.ts` (6 tests) — `yarn test src/modules/agreements` green (34 total)
- [x] Two real bugs found and fixed during verification: (1) `envelope.id` was referenced while building recipient rows before the envelope had been flushed/assigned an ID — fixed by generating the UUID client-side; (2) the public sign page's data-fetch effect depended on `[load]`, and `load` was recreated whenever `useT()`'s function reference changed, causing the effect to re-fire on nearly every render and burn through the read rate-limit budget — fixed by keying the effect on `[token]` alone
- [ ] TEST-009/TEST-010/TEST-012 as reusable Playwright integration specs (`om-integration-tests`) — today's hardening evidence is manual/curl-driven against a live instance, not a repeatable fixture
- [ ] Narrow-width/keyboard-flow UI pass — same tooling limitation as Phase 1

### Phase 3 progress

- [x] `AgreementSignature` entity + migration (unique `recipient_id`, `consented_at < signed_at` check, per-envelope index) — migration reviewed (additive, one new table only) and applied to a real dev Postgres; `Check` decorator usage verified against the installed `communication_channels` `MessageReaction` precedent before use
- [x] `lib/signatureStorage.ts` — validates a signer-submitted PNG (magic bytes, dimensions, size) via the shared `attachments` image-safety helpers and stores it as an `Attachment` on the non-public `privateAttachments` partition; only invoked for `method: 'drawn'` (a typed signature has no image, keeping `signatureImageAttachmentId` null by design — a deliberate simplification from the spec's original per-signature name/email snapshot fields, since recipients are immutable after creation in this implementation)
- [x] `commands/signatures.ts` — `agreements.recipient.sign` and `agreements.recipient.decline`, both taking trusted input built by the calling public route from an already-resolved token (not staff `ctx.auth`); one atomic transaction for the signature insert + recipient status update; envelope completion recomputed in the same command; idempotent replay for an already-signed/-declined recipient; a concurrent double-submit is caught via `UniqueConstraintViolationException`/SQLSTATE `23505` and converted to the same replay response instead of a raw 500 (found and fixed live — see below)
- [x] Public routes `POST /api/agreements/public/sign/[token]/sign` and `/decline` — zod-validated body, uniform 404 on malformed payload (same precedent as `/access`), rate-limited on the existing `publicSignRateLimitConfig` bucket, hash-echo verification (409 `document_changed` on mismatch)
- [x] Signing UI (`frontend/sign/[token]/page.tsx`) — typed/drawn `Tabs`, a bare-canvas signature pad (Pointer Events; no DS primitive exists for freehand capture), decline confirmation `Dialog` with `Cmd/Ctrl+Enter`/`Escape`, terminal signed/declined states
- [x] `/api/agreements/signatures` staff read route (decrypted evidence, `agreements.signatures.view` ACL) + envelope detail evidence panel (method, typed name, signed-at, signer IP) — the `/audit` route already existed from Phase 2
- [x] Notifications: `agreements.envelope.completed` and `agreements.recipient.declined` types + subscribers targeting the envelope's `createdByUserId` directly from the event payload (mirrors `customers/lib/dealClosureNotification.ts`) — both verified live (notification rows created, bell count incremented)
- [x] Unit/build/lint gates: `yarn generate`, `yarn typecheck`, `yarn lint`, `yarn test` (34 pre-existing tests still green — no new MikroORM-free pure logic was introduced this phase worth isolating), `yarn build` — all clean
- [x] Real E2E in a browser + curl against a live Postgres: typed-signature flow (consent → sign → envelope `completed` → staff evidence panel); drawn-signature flow (canvas draw → PNG stored as a private attachment, confirmed in the DB); idempotent replay (identical `signedAt` on repeat submit); stale/tampered `renderedContentHash` rejected 409; decline flow + idempotent decline replay; sign-after-decline rejected 409 `already_signed`; keyboard-only signing (Tab to consent checkbox → Space, type name, Tab to Sign, Enter)
- [x] One real bug found and fixed during verification: five concurrent `POST .../sign` requests against the same never-before-signed token raced past the application-level `recipient.status === 'signed'` pre-check before any of them committed; the DB `Unique(recipient_id)` constraint correctly allowed only one insert, but the losing requests surfaced a raw 500 instead of a clean response. Fixed by catching `UniqueConstraintViolationException` (mirrors `wms/commands/inventory-actions.ts`'s `isUniqueConstraintError` precedent) around the write and re-returning the now-committed signature as an idempotent replay. Re-ran the same 5-way concurrent test after the fix: all five requests returned `200` with the identical `signedAt`, and exactly one signature row exists per recipient.
- [ ] TEST-005/TEST-006/TEST-008/TEST-011/TEST-013 as reusable Playwright integration specs (`om-integration-tests`) — today's coverage is manual/curl/browser-driven against a live instance, not a repeatable fixture
- [ ] Narrow-width (375px) responsive screenshot verification — the browser tool's `resize_window` did not change the captured viewport in this session (same class of tooling limitation noted in Phases 1/2); the page reuses the same responsive primitives (`Input`, `Button`, `Tabs`, `Dialog`, `EmptyState`) already verified responsive elsewhere, and its layout is a single-column `max-w-3xl` stack with no fixed pixel widths, but this was not directly screenshotted at 375px
- [ ] Cross-tenant isolation not re-exercised this phase (covered structurally: `recipient.sign`/`.decline` scope every lookup by the trusted `tenantId`/`organizationId` resolved from the token, never from request input)

### Phase 4 progress

- [x] `pdf-lib` dependency added — approved by the user before installation, per the Ask-First rule for new dependencies
- [x] `lib/pdf/htmlBlocks.ts` — dependency-free constrained-typographic-subset parser (headings, paragraphs, list items, bold/italic/link inline runs) reducing the module's already-sanitized rich-text HTML to a block sequence; deliberately hand-rolled rather than adding an HTML/DOM-parsing dependency, since the sanitizer already constrains the input tag set
- [x] `lib/pdf/layout.ts` — a small top-down pagination cursor over `pdf-lib` (word-by-word wrap across mixed bold/italic/link runs sharing one line, automatic page breaks, key/value rows, section titles, image embedding)
- [x] `lib/pdf/certificate.ts` (`composeCertificatePdf`) — merges an uploaded source PDF verbatim (`copyPages`, never re-rendered) when one exists, otherwise renders the sanitized body through the constrained subset; always appends a fresh Certificate of Completion page listing envelope ID, document version, content hash, completion time, per-signer evidence (method, typed name or embedded signature image, consent/signed timestamps, IP, consent disclosure version), and the complete time-ordered audit trail
- [x] `lib/pdf/generateCertificate.ts` (`generateCertificateForEnvelope`) — loads every input the composer needs (agreement, version, source PDF bytes, decrypted signatures/recipients, decrypted signature images, audit trail), stores the resulting PDF as an `Attachment` on the non-public `privateAttachments` partition, and writes the **same** attachment id onto every signature row for the envelope — one shared Certificate of Completion per envelope, not one per signer (see the file's own doc comment for the reasoning: the spec's per-signature `certificate_attachment_id` column and per-signature download routes exist for *authorization* scoping — a recipient can only reach their own signature row — not because each signer gets a materially different document). Idempotent (no-op if every signature already has a certificate, unless `force`)
- [x] `di.ts` — registers `agreementsCertificateGenerator` (the plain `generateCertificateForEnvelope` function, `asValue`), mirroring the `attachments/di.ts` precedent of registering a function directly rather than a class instance
- [x] `subscribers/envelope-completed-certificate.ts` — reacts to `agreements.envelope.completed`, generates the certificate, catches and logs any failure without rethrowing (a composition failure never unwinds the signature that triggered it — the legal record is already durable and committed)
- [x] `commands/certificate.ts` (`agreements.certificate.generate`) — the staff-triggered explicit regenerate path (always forces a fresh compose); writes a `certificate_generated` audit row
- [x] Download routes: staff `GET/POST /api/agreements/signatures/[id]/certificate` (`checkAttachmentAccess`, mirroring the real installed attachments file-serving route) and public `GET /api/agreements/public/sign/[token]/certificate` (anonymous, same trust pattern as `/document` — the resolved token establishes scope, then the route confirms the attachment's own scope matches before streaming)
- [x] Tamper-detection hard gate: `envelope.create` recomputes the version's `content_hash` from its own stored fields and refuses (409 `content_tampered`) to bind a new envelope when it no longer matches — verified live in both directions (see Implementation Status row)
- [x] UI: envelope detail evidence panel gained a "Certificate of Completion" row (Download / Regenerate, `Available for download.` vs `Being prepared` state); the public signed-terminal state gained a single-check (not polling) certificate availability section
- [x] Unit tests: `lib/pdf/__tests__/htmlBlocks.test.ts` (12 tests, including a regression test for the bug below) and `lib/pdf/__tests__/certificate.test.ts` (2 tests — a full rich-text-body compose and a source-PDF-merge compose, both asserting on a real loaded `PDFDocument`) — `yarn test src/modules/agreements` green (46 total)
- [x] Real E2E in a browser + curl against a live Postgres: created, published, and sent two different agreements (one rich-text-only, one with a real uploaded source PDF); signed both; confirmed the subscriber generated a real, valid, loadable PDF in each case (`file` reports `PDF document, version 1.7`); read the actual PDF content back (via the `Read` tool's PDF support) and visually confirmed both the correct body/merged-source content on the leading page(s) and the correctly populated Certificate of Completion page; exercised the staff Regenerate button through the real UI and confirmed the resulting audit row; exercised the tamper gate positively and negatively as described above
- [x] One real bug found and fixed during verification: a rich-text agreement body saved by the editor as **bare text with no wrapping block tag at all** (confirmed live — this is exactly how `agreement_versions.body_html` was stored for a real single-line agreement) was silently dropped by `parseConstrainedBlocks`, because its block scanner only emitted a block for text captured *inside* a regex match and skipped every character between/outside matches. The generated certificate's leading page showed only the heading, with the entire body missing. Fixed by tracking scan position and flushing any gap between (and before/after) matches as an implicit paragraph. Regenerated the same certificate after the fix and confirmed the body text now renders; added two regression tests
- [ ] TEST-007/TEST-015 as reusable Playwright integration specs (`om-integration-tests`) — today's coverage is manual/curl/browser-driven against a live instance, not a repeatable fixture
- [ ] Narrow-width (375px) responsive screenshot verification — same tooling limitation as Phases 1–3
- [ ] The constrained typographic subset does not yet render tables, images, or custom inline styling from the rich-text body — explicitly anticipated by the spec's "Known limitation entering this phase"; the evidence (content hash, consent, audit trail) is unaffected since it covers the sanitized source HTML, not this PDF rendering
- [ ] Hyperlinks in the rendered PDF are visually distinguished (color + underline) but are not real clickable PDF link annotations — a deliberate, documented scope simplification given `pdf-lib`'s low-level annotation API; the link text and href are both preserved in the underlying sanitized HTML (and thus in the content hash), just not as a clickable region in this rendering
- [ ] No dedicated concurrency test for two simultaneous certificate-generation triggers on the same envelope (e.g. the automatic subscriber racing an explicit regenerate) — unlike the Phase 3 signing race, there is no DB-level uniqueness guarantee here (any number of `Attachment` rows can exist), so a true simultaneous race could — in principle — generate two certificate attachments and non-deterministically decide which one every signature row ends up pointing at (last write wins, no data corruption, but a discardable orphan attachment and no error). Judged low-risk and out of scope for this pass: the automatic path fires at most once per envelope (only on the `draft/sent/partially_signed → completed` transition), and the regenerate action is staff-initiated and infrequent

### Phase 5 progress

- [x] `queue` and `scheduler` module enablement — approved by the user; `queue` was already an existing app dependency (used by other core modules), so only `scheduler` needed adding to `src/modules.ts`. No new schema for `agreements` itself this phase — `reminder_count`/`last_sent_at` on `AgreementRecipient` and the `expired` status values on both `AgreementEnvelope`/`AgreementRecipient` were already anticipated and added back in Phase 1/2
- [x] `commands/reminders.ts` (`agreements.recipient.remind`) — distinct from the staff-initiated, uncapped `agreements.recipient.resend` (Phase 2) specifically so the automated `REMINDER_LIMIT` (3) only ever governs the automated path; rotates the signing token (mirrors `resend`, since the raw token is never persisted to reuse), sends a "Reminder: …" variant of the existing invite email, increments `reminderCount`/`lastSentAt` only on send success, writes a `reminded` audit row; a send failure sets `status: 'send_failed'` and writes `send_failed` instead — and deliberately does **not** increment `reminderCount`, so a transient delivery failure never burns down a recipient's remaining reminder budget
- [x] `commands/expire.ts` (`agreements.envelope.expire`) — one deliberate naming deviation from the spec's literal command list (which names `recipient.expire`): implemented as an **envelope-level** command that cascades to every still-unsigned recipient in one atomic flush, because the envelope's own status also has to flip and a per-recipient command has no natural place to decide "was I the last one," where an envelope-level command does. Idempotent (`alreadyExpired: true` on a replay or on an envelope already terminal via a different path); writes an `expired` audit row and emits `agreements.envelope.expired`
- [x] `workers/expiry.worker.ts` (`agreements-expiry` queue) and `workers/reminder.worker.ts` (`agreements-reminders` queue) — both follow the installed `checkout/workers/transaction-expiry.worker.ts` precedent exactly: scoped `{tenantId, organizationId}` job payload, one command dispatch per record with its own try/catch so one failure never blocks the batch, domain writes only through commands (never raw ORM mutation)
- [x] `setup.ts` — registers both scheduler targets per tenant/org in `seedDefaults` (reminder: daily cron `0 8 * * *`; expiry: hourly interval `60m`), guarded by `hasRegistration('schedulerService')` so the module still boots cleanly if `scheduler` were ever disabled; stable deterministic registration IDs (`stableUuidFromString`, mirrors the `checkout` precedent) so re-running `seedDefaults` upserts instead of duplicating
- [x] Notification type `agreements.envelope.expired` + subscriber, mirroring the Phase 3 `envelope.completed`/`recipient.declined` pattern exactly (targets the envelope's `createdByUserId` directly from the event payload)
- [x] UI: envelope detail recipient rows now show "Reminded N time(s)" when `reminderCount > 0` (the API already returned this field since Phase 2; only the display was missing)
- [x] Real E2E verification, in two parts:
  - **Scheduler registration** — confirmed live in Postgres (`scheduled_jobs` table): both schedules exist for the real tenant/org with the correct `schedule_type`/`schedule_value`/`target_queue`/`is_enabled`, and the `.mercato/queue/agreements-expiry` / `agreements-reminders` directories were created, confirming the local queue strategy recognizes both queue names
  - **Command write logic** — since this dev environment has no Redis (`QUEUE_STRATEGY=async` is required for the scheduler's own manual "Trigger Now" action) and the local-strategy scheduler tick did not fire within a reasonable observation window, the actual `agreements.envelope.expire` and `agreements.recipient.remind` commands were exercised directly (the same dispatch shape — fresh container, `ctx: {auth: null, container, selectedOrganizationId, organizationIds}`, `commandBus.execute(id, {input, ctx})` — real HTTP routes and the checkout worker precedent both already use) against real backdated/pre-dated envelopes: `expire` moved a real overdue envelope `sent → expired` with its recipient cascaded and confirmed idempotent on replay; `remind` was exercised on all three of its branches (send failure correctly leaves `reminderCount` untouched; a recipient at the reminder cap is correctly rejected `reminder_limit_reached`; a non-remindable recipient status is correctly rejected `not_remindable`) — see the known gap below for what this does *not* cover
- [ ] **Known gap: the scheduler's own tick → enqueue → worker-dequeue delivery path was not observed firing live.** This is a dev-environment constraint, not a code change made to work around it: local queue strategy's scheduler tick is lazy in this dev supervisor and did not fire within the observation window, and the scheduler module's manual "Trigger Now" action explicitly requires `QUEUE_STRATEGY=async` (BullMQ + Redis), which is not configured here. What *is* verified: the schedules are correctly registered (right cron/interval, right target queue), the queue names are recognized by the local strategy, and the command logic each worker dispatches is correct and idempotent. What remains unverified in this session: an actual scheduler tick correctly enqueuing a job and a worker process correctly dequeuing and invoking my worker handler end-to-end. Recommend a follow-up check with `QUEUE_STRATEGY=async` and Redis available, or `yarn mercato queue worker agreements-expiry`/`agreements-reminders` run manually against a queued job
- [ ] No real email successfully delivered for the reminder send-success path (`recipient.status` staying non-`send_failed` with `reminderCount` incrementing to 1) — this dev environment's Resend integration has no verified sending domain (`your-domain.com domain is not verified`), a pre-existing sandbox limitation already present and accepted since Phase 2 (`envelope.send`/`recipient.resend`'s graceful-degradation-to-`send_failed` behavior was verified the same way). The failure path itself — the one that matters for not burning a recipient's reminder budget on a transient delivery error — is directly confirmed
- [ ] TEST-014 as a reusable Playwright integration spec (`om-integration-tests`) — today's coverage is a live command-dispatch script against a real Postgres, not a repeatable fixture
- [ ] Narrow-width (375px) responsive screenshot verification — not applicable this phase (no new public-facing UI surface; the only change was a text line in the existing, already-verified envelope detail page)

## Changelog

| Date | Change |
|---|---|
| 2026-08-10 | Initial skeleton; Open Questions gate opened (Q-001…Q-008) |
| 2026-08-10 | Gate resolved by user; full spec authored — architecture, data model, API contracts, security, 15 integration tests, 5 phases, traceability |
| 2026-08-10 | Review pass: corrected Phase 4 — `pdf-lib` has no HTML layout engine, so rich-text bodies render through a constrained typographic subset; limitation made explicit and raised as Q-013 |
| 2026-08-10 | Status set to Ready for implementation; Q-009 approved; Phase 1 implementation started via `om-implement-spec` |
| 2026-08-10 | Phase 2 implemented and manually verified (entities, tokens, commands, staff + public API, public frontend page, backend UI); two real bugs found and fixed during verification (unset `envelope.id` on recipient creation; a redundant-refetch loop on the public sign page that could exhaust its own rate limit) |
| 2026-08-10 | Phase 3 implemented and manually verified (signature entity/migration, sign/decline commands with completion recomputation, public sign/decline API, typed + drawn signing UI, staff evidence panel, notifications); one real bug found and fixed during verification — a concurrent double-submit could surface a raw 500 instead of an idempotent replay, fixed by catching the DB unique-constraint violation |
| 2026-08-10 | Phase 4 implemented and manually verified (`pdf-lib` added with approval; PDF composer merging a source PDF verbatim or rendering the constrained typographic subset; Certificate of Completion page; certificate service in `di.ts`; post-completion generation subscriber; staff + public download/regenerate routes; content-hash tamper gate on envelope creation); one real bug found and fixed during verification — a rich-text body stored as bare text with no wrapping block tag was silently dropped from the rendered PDF, fixed by treating unmatched text as an implicit paragraph |
| 2026-08-11 | Phase 5 implemented (`queue`/`scheduler` enabled with approval; reminder + expiry commands and workers; scheduler targets registered per tenant/org; expiry/reminder notifications; reminder-count UI). Scheduler registration and the underlying command write logic (idempotent expire, reminder-cap enforcement, send-failure handling) verified live against real Postgres. The scheduler's own tick → enqueue → worker-dequeue delivery path was not observed firing live in this dev environment (no Redis/`QUEUE_STRATEGY=async` configured, and the local-strategy tick is lazy) — flagged as a known gap rather than worked around |
| 2026-08-11 | Backfilled Phase 1's outstanding test/verification gaps: 3 reusable Playwright specs under `src/modules/agreements/__integration__/` (agreement lifecycle + ACL, cross-organization isolation, narrow-width/keyboard signing flow), all green against a live instance. Two real bugs found and fixed in the test code while authoring these — the CRUD factory's PUT/DELETE take `id` in the body, not a URL path segment, and the `Checkbox` primitive is a Radix `<button role="checkbox">`, not a native input |
