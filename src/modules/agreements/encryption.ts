import type { ModuleEncryptionMap } from '@open-mercato/shared/modules/encryption'

/**
 * Signer PII and the recipient-side audit trail. `email` gets a deterministic
 * hash sibling (`emailHash`) so `agreement_recipients_envelope_email_hash_unique`
 * can enforce one row per email per envelope without exact-lookup ever
 * reading ciphertext — mirrors `auth:user` (`auth/encryption.ts`).
 */
export const defaultEncryptionMaps: ModuleEncryptionMap[] = [
  {
    entityId: 'agreements:agreement_recipient',
    fields: [
      { field: 'fullName' },
      { field: 'email', hashField: 'emailHash' },
      { field: 'declineReason' },
    ],
  },
  {
    entityId: 'agreements:agreement_audit_event',
    fields: [
      { field: 'ip' },
    ],
  },
  {
    entityId: 'agreements:agreement_signature',
    fields: [
      { field: 'typedName' },
      { field: 'signerIp' },
    ],
  },
]

export default defaultEncryptionMaps
