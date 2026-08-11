import { createHash } from 'node:crypto'

export type AgreementContentHashInput = {
  title: string
  bodyHtml: string | null
  sourcePdfSha256: string | null
}

/**
 * `SHA-256(JSON.stringify({ title, bodyHtml, sourcePdfSha256 }))`, lowercase hex.
 * Field order is fixed here so the hash is reproducible independent of caller
 * object-literal order. See spec "Domain Vocabulary and Business Rules" -> `content_hash`.
 */
export function computeAgreementContentHash(input: AgreementContentHashInput): string {
  return createHash('sha256')
    .update(JSON.stringify({
      title: input.title,
      bodyHtml: input.bodyHtml,
      sourcePdfSha256: input.sourcePdfSha256,
    }))
    .digest('hex')
}
