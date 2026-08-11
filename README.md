# 📝 Agreements — DocuSign-style E-Signature, built on Open Mercato

[![Node](https://img.shields.io/badge/node-%3E%3D24-339933?logo=node.js&logoColor=white)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)](package.json)
[![MikroORM](https://img.shields.io/badge/MikroORM-PostgreSQL-4479A1?logo=postgresql&logoColor=white)](package.json)
[![License](https://img.shields.io/badge/status-demo%20project-lightgrey)](#)

A full **agreement authoring → send → sign → certify** workflow implemented as a self-contained app module (`src/modules/agreements`) on top of the [Open Mercato](https://github.com/open-mercato) framework. Draft a contract, publish an immutable version, send tokenized signing links to one or more recipients, capture a legally-evidenced signature (typed or drawn), and hand back a tamper-evident PDF Certificate of Completion — no third-party e-signature vendor required.

> Built end-to-end by an AI coding agent (Claude Opus & Sonnet) working from a single written spec: [`.ai/specs/2026-08-10-agreements-e-signature.md`](.ai/specs/2026-08-10-agreements-e-signature.md). See [§ How this was built](#-how-this-was-built) below for an honest, estimated breakdown of the AI spend behind it.

---

## ✨ What it does

| | |
|---|---|
| 📄 **Author & version** | Rich-text or PDF-backed agreements, drafted and edited freely until published. Publishing snapshots an **immutable, SHA-256–hashed version** — content can't drift under a signer's feet, and re-publishing unchanged content is rejected (`409 version_unchanged`). |
| ✉️ **Send for signature** | Turn a published agreement into an **envelope**: add one or more recipients, a subject/message, an expiry window, and an optional access code. Each recipient gets a unique, unguessable tokenized signing link. |
| ✍️ **Sign, with evidence** | Recipients sign on a public, unauthenticated page — no account required. They type or **draw** their signature, explicitly consent to electronic signing, and every step (viewed, consented, signed, declined) is captured in an audit trail with timestamp, IP, and user agent. |
| 📜 **Certify** | Once complete, a **Certificate of Completion PDF** is generated and made available for download — the signed record plus its full audit trail, hashed for tamper detection. |
| ⏰ **Stay on track** | Background workers send capped, automatic **reminders** to recipients who haven't signed, and **expire** envelopes past their deadline — all idempotent and safe to retry. |

Every record is tenant- and organization-scoped, ACL-gated (`agreements.*`), and fully localized (`en`, `de`, `es`, `pl`).

---

## 📸 Screenshots

### Agreements list & rich-text authoring
The staff-facing `DataTable` / `CrudForm` surfaces, built on Open Mercato's standard backend UI primitives.

<p float="left">
  <img src=".github/screenshots/agreements-list.jpg" width="49%" alt="Agreements list showing draft and published agreements" />
  <img src=".github/screenshots/agreement-editor.jpg" width="49%" alt="Agreement editor with rich-text body and PDF attachment field" />
</p>

### Sending an envelope for signature
Compose recipients, subject, expiry, and an optional access code — then the signing links are minted and shown once.

<p float="left">
  <img src=".github/screenshots/send-for-signature.jpg" width="49%" alt="Send for signature compose form" />
  <img src=".github/screenshots/envelope-created-links.jpg" width="49%" alt="Envelope created with one-time signing links" />
</p>

### The public signing experience
No login. Review the document, consent to electronic signature, then type or draw a signature.

<p float="left">
  <img src=".github/screenshots/signing-page-unsigned.jpg" width="32%" alt="Public signing page, unsigned" />
  <img src=".github/screenshots/signing-page-draw.jpg" width="32%" alt="Public signing page with a drawn signature" />
  <img src=".github/screenshots/signing-page-signed.jpg" width="32%" alt="Public signing page after signing, with certificate download" />
</p>

### Completed envelope — signatures, certificate, and audit trail
The staff view after a recipient signs: status, the Certificate of Completion, and a full timestamped audit trail.

<p align="center">
  <img src=".github/screenshots/envelope-completed.jpg" width="85%" alt="Completed envelope with signature evidence, certificate download, and audit trail" />
</p>

---

## 🏗️ Architecture

Implemented as a single app module — `src/modules/agreements/` — following Open Mercato's module conventions:

```
src/modules/agreements/
├── data/            # Agreement + AgreementVersion + Envelope/Recipient/AuditEvent entities & validators
├── commands/         # agreement.create/update/delete, version.publish, envelope.create,
│                      # recipient.sign/decline/remind, envelope.expire — all through the command bus
├── api/               # /api/agreements/agreements, /envelopes, /recipients, /signatures, /public/*
├── backend/           # Staff DataTable/CrudForm pages: list, create/edit, envelope detail
├── frontend/sign/      # The public, unauthenticated /sign/[token] signing page
├── lib/pdf/            # Certificate of Completion generation (pdf-lib), content hashing
├── workers/            # Reminder and expiry background jobs
├── subscribers/        # Event-driven side effects (post-commit)
├── emails/             # Invitation / reminder / completion email templates
├── i18n/                # en, de, es, pl
└── __integration__/    # Playwright API + UI integration specs (TC-AGREEMENTS-00x)
```

**Key design decisions:**
- **Immutable versions.** `Agreement` is the mutable draft; `AgreementVersion` is an append-only, content-hashed snapshot with no update/delete path anywhere in the system — what a signer sees is provably what they signed.
- **Tokenized, not authenticated.** Signing links carry a cryptographically random token; recipients never need an account, and the public signing route is the one truly unauthenticated surface in the module — treated with the same care as any public-internet-facing form.
- **Everything through the command bus.** Every state transition (`publish`, `envelope.create`, `recipient.sign`, `envelope.expire`, `recipient.remind`) is a command with tenant/org scoping, optimistic locking, and idempotency — reminders are capped and replaying an expiry is a no-op, not a duplicate.
- **Tenant/organization isolation** is enforced at every query layer, not just hidden in the UI — verified with a dedicated cross-organization integration test (`TC-AGREEMENTS-002`).

---

## 🚀 Getting started

This app runs on the [Open Mercato](https://github.com/open-mercato) framework (Next.js 15 + MikroORM/PostgreSQL).

```bash
# 1. Install dependencies (Node >= 24, Yarn 4)
yarn install

# 2. Configure environment
cp .env.example .env
# fill in your PostgreSQL connection and any provider keys

# 3. Generate framework discovery files (routes, entities, widgets, etc.)
yarn generate

# 4. Apply database migrations
yarn db:migrate

# 5. Run the dev server
yarn dev
```

Then sign in to the backend at `/backend` and open **Agreements** in the nav to create your first agreement.

### Running the test suite

```bash
yarn typecheck && yarn lint && yarn test   # unit tests
yarn test:integration:ephemeral            # Playwright API + UI integration tests, incl. TC-AGREEMENTS-00x
```

---

## 🧭 Implementation phases

The module was delivered against a written spec in five phases, each leaving the app in a working, demo-able state:

1. **Authoring & versioning** — Agreement/AgreementVersion entities, publish lifecycle, content-hash immutability, backend CRUD UI.
2. **Envelopes & signing links** — recipients, tokenized public signing links, expiry, access codes, the public `/sign/[token]` page.
3. **Signature capture & evidence** — typed/drawn signatures, explicit e-signature consent, decline flow, full audit trail (IP, user agent, timestamps).
4. **Certification** — server-generated Certificate of Completion PDFs, tamper-evident hashing, download endpoints.
5. **Reminders & expiry** — background workers for capped automatic reminders and envelope expiry, driven through the same command bus as the interactive flows.

---

## 🤖 How this was built

This module — and this README's screenshots — were produced by an AI coding agent (Claude) working autonomously from the written spec above, across a mix of **Opus** (the bulk of Phases 3–5 implementation) and **Sonnet** (Phase 1 test backfill and this README/screenshot pass).

**⚠️ This is an estimate, not a metered bill.** No tool in this environment exposes exact per-conversation token telemetry, so the figures below are derived from observable proxies — lines of code produced (~8,000 across the module), the number and shape of tool calls issued over the session, and one concrete data point (a delegated research subagent that self-reported **54,932 tokens** for a single Phase 5 investigation). They should be read as *order-of-magnitude*, not invoiced fact. **For exact numbers, check the [Anthropic Console usage dashboard](https://console.anthropic.com/) for this API key/workspace.**

| Segment | Model | Est. input tokens | Est. output tokens | Est. cost* |
|---|---|---:|---:|---:|
| Phases 3–5 implementation (signing, PDF certificates, reminders/expiry) | Claude Opus | ~3.5–5.5M | ~150–300K | ~$60–95 |
| Phase 1 test backfill + this README/screenshot session (incl. ~15 in-browser screenshots) | Claude Sonnet | ~1–2M | ~50–100K | ~$4–8 |
| **Total (estimated)** | | **~4.5–7.5M** | **~200–400K** | **~$65–105** |

<sub>*Estimated using historical public per-million-token pricing tiers as a proxy (~$15/$75 input/output for Opus-class models, ~$3/$15 for Sonnet-class) — not a confirmed rate card for the specific model versions used this session, since exact current pricing wasn't available as a tool result. Image/screenshot tokens (this session alone took ~15 screenshots) are folded into the input-token estimate for the Sonnet segment.</sub>

---

## 📚 Spec & further reading

- Full spec: [`.ai/specs/2026-08-10-agreements-e-signature.md`](.ai/specs/2026-08-10-agreements-e-signature.md)
- Integration test evidence: [`src/modules/agreements/__integration__/`](src/modules/agreements/__integration__/)
