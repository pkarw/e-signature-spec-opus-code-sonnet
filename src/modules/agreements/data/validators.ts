import { z } from 'zod'

export const agreementStatusSchema = z.enum(['draft', 'published', 'archived'])

export const agreementBodyHtmlSchema = z.string().max(200_000).nullable()

export const agreementCreateSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  bodyHtml: agreementBodyHtmlSchema.optional(),
})

export const agreementUpdateSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  bodyHtml: agreementBodyHtmlSchema.optional(),
  /** Optional expected `updated_at` for command-level optimistic locking. */
  expected_updated_at: z.string().min(1).optional(),
})

export const agreementListSchema = z.object({
  id: z.string().uuid().optional(),
  status: agreementStatusSchema.optional(),
  title: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(50),
  sortField: z.enum(['title', 'status', 'created_at', 'updated_at']).optional().default('updated_at'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
})

export const agreementPublishSchema = z.object({
  id: z.string().uuid(),
  expected_updated_at: z.string().min(1).optional(),
})

export type AgreementCreateInput = z.infer<typeof agreementCreateSchema>
export type AgreementUpdateInput = z.infer<typeof agreementUpdateSchema>
export type AgreementListQuery = z.infer<typeof agreementListSchema>
export type AgreementPublishInput = z.infer<typeof agreementPublishSchema>

// --- Envelopes / recipients (Phase 2) ---

export const envelopeStatusSchema = z.enum([
  'draft', 'sent', 'partially_signed', 'completed', 'declined', 'voided', 'expired',
])

export const recipientInputSchema = z.object({
  fullName: z.string().min(1).max(200),
  email: z.string().email().max(320),
  customerId: z.string().uuid().nullable().optional(),
})

export const envelopeCreateSchema = z.object({
  agreementId: z.string().uuid(),
  // `versionId` is intentionally absent: the command derives it from the
  // agreement's own `currentVersionId` server-side rather than trusting a
  // client-supplied version, so a request can never bind an envelope to a
  // version it does not actually own.
  subject: z.string().max(200).nullable().optional(),
  message: z.string().max(5000).nullable().optional(),
  /** Days from now; default 30, per spec "Expiry" invariant. */
  expiresInDays: z.coerce.number().min(1).max(365).default(30),
  accessCode: z.string().min(4).max(32).nullable().optional(),
  recipients: z.array(recipientInputSchema).min(1).max(20),
  /** Send invitation emails immediately, using the tokens minted in this same request. */
  sendImmediately: z.boolean().optional().default(false),
})

export const envelopeListSchema = z.object({
  id: z.string().uuid().optional(),
  agreementId: z.string().uuid().optional(),
  status: envelopeStatusSchema.optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(50),
  sortField: z.enum(['created_at', 'updated_at', 'expires_at']).optional().default('created_at'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
})

export const envelopeSendSchema = z.object({
  id: z.string().uuid(),
  recipientIds: z.array(z.string().uuid()).optional(),
})

export const envelopeResendSchema = z.object({
  id: z.string().uuid(),
  recipientId: z.string().uuid(),
  regenerateToken: z.boolean().optional(),
})

export const envelopeVoidSchema = z.object({
  id: z.string().uuid(),
  reason: z.string().min(1).max(500),
  expected_updated_at: z.string().min(1).optional(),
})

// --- Public signing surface ---

export const publicAccessCodeSchema = z.object({
  accessCode: z.string().min(1).max(32),
})

/**
 * Body accepted from the anonymous signer for `POST /api/agreements/public/sign/[token]/sign`.
 * `renderedContentHash` is the hash the signer's browser rendered against — the
 * route/command compares it to the envelope's version's `contentHash` server-side
 * and rejects a stale submission with 409 rather than trusting the client's copy.
 */
export const publicSignSchema = z.object({
  consentAccepted: z.literal(true),
  consentTextVersion: z.string().min(1).max(64),
  method: z.enum(['typed', 'drawn']),
  typedName: z.string().min(1).max(200).optional(),
  /** Required for `method: 'drawn'` only — a typed signature has no image. */
  signatureImage: z.string().min(1).optional(),
  renderedContentHash: z.string().min(1).max(128),
}).refine((v) => v.method !== 'typed' || !!v.typedName?.trim(), {
  message: 'typedName is required for method "typed"',
  path: ['typedName'],
}).refine((v) => v.method !== 'drawn' || !!v.signatureImage, {
  message: 'signatureImage is required for method "drawn"',
  path: ['signatureImage'],
})

export const publicDeclineSchema = z.object({
  reason: z.string().max(1000).nullable().optional(),
})

export type EnvelopeCreateInput = z.infer<typeof envelopeCreateSchema>
export type EnvelopeListQuery = z.infer<typeof envelopeListSchema>
export type EnvelopeSendInput = z.infer<typeof envelopeSendSchema>
export type EnvelopeResendInput = z.infer<typeof envelopeResendSchema>
export type EnvelopeVoidInput = z.infer<typeof envelopeVoidSchema>
export type PublicAccessCodeInput = z.infer<typeof publicAccessCodeSchema>
export type PublicSignInput = z.infer<typeof publicSignSchema>
export type PublicDeclineInput = z.infer<typeof publicDeclineSchema>
