import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql'
import { Agreement, AgreementEnvelope, AgreementRecipient, AgreementVersion } from '../data/entities'
import { hashSigningToken } from './tokens'

export type ResolvedRecipient = {
  recipient: AgreementRecipient
  envelope: AgreementEnvelope
  agreement: Agreement
  version: AgreementVersion
}

/**
 * The single choke point every public `/api/agreements/public/sign/[token]/*`
 * route resolves a token through. ANY failure — unknown token, voided
 * envelope, expired envelope, missing agreement/version — returns `null`
 * through this one path, so callers can return an identical 404 body
 * regardless of which check failed. Never branch on the specific reason in
 * a response; see spec "Public (unauthenticated)" -> uniform response rule.
 */
export async function resolveRecipientByToken(em: EntityManager, rawToken: string): Promise<ResolvedRecipient | null> {
  if (!rawToken || rawToken.length > 256) return null
  const tokenHash = hashSigningToken(rawToken)

  const recipient = await em.findOne(AgreementRecipient, { tokenHash } as FilterQuery<AgreementRecipient>)
  if (!recipient) return null

  const scope = { tenantId: recipient.tenantId, organizationId: recipient.organizationId }

  const envelope = await em.findOne(AgreementEnvelope, {
    id: recipient.envelopeId,
    ...scope,
  } as FilterQuery<AgreementEnvelope>)
  if (!envelope) return null
  if (envelope.status === 'voided') return null
  if (envelope.expiresAt.getTime() < Date.now()) return null

  const agreement = await em.findOne(Agreement, { id: envelope.agreementId, ...scope } as FilterQuery<Agreement>)
  if (!agreement) return null

  const version = await em.findOne(AgreementVersion, { id: envelope.versionId, ...scope } as FilterQuery<AgreementVersion>)
  if (!version) return null

  return { recipient, envelope, agreement, version }
}

export function uniformNotAvailableResponse(): Response {
  return Response.json({ error: 'not_available' }, { status: 404 })
}
