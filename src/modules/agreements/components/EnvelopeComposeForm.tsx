"use client"
import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Page, PageBody } from '@open-mercato/ui/backend/Page'
import { FormField } from '@open-mercato/ui/primitives/form-field'
import { Input } from '@open-mercato/ui/primitives/input'
import { Textarea } from '@open-mercato/ui/primitives/textarea'
import { Checkbox } from '@open-mercato/ui/primitives/checkbox'
import { Button } from '@open-mercato/ui/primitives/button'
import { Alert } from '@open-mercato/ui/primitives/alert'
import { IconButton } from '@open-mercato/ui/primitives/icon-button'
import { readApiResultOrThrow } from '@open-mercato/ui/backend/utils/apiCall'
import { useGuardedMutation } from '@open-mercato/ui/backend/injection/useGuardedMutation'
import { useT } from '@open-mercato/shared/lib/i18n/context'
import { Trash2, Plus, Copy, Check } from 'lucide-react'
import type { EnvelopeCreateResponse } from '../types'

type RecipientRow = { fullName: string; email: string }

const LIST_HREF = '/backend/agreements'

export function EnvelopeComposeForm() {
  const t = useT()
  const router = useRouter()
  const searchParams = useSearchParams()
  const agreementId = searchParams?.get('agreementId') ?? ''

  const [subject, setSubject] = React.useState('')
  const [message, setMessage] = React.useState('')
  const [expiresInDays, setExpiresInDays] = React.useState(30)
  const [accessCode, setAccessCode] = React.useState('')
  const [sendImmediately, setSendImmediately] = React.useState(true)
  const [recipients, setRecipients] = React.useState<RecipientRow[]>([{ fullName: '', email: '' }])
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [result, setResult] = React.useState<EnvelopeCreateResponse | null>(null)
  const [copiedId, setCopiedId] = React.useState<string | null>(null)

  const { runMutation } = useGuardedMutation({ contextId: `agreements.envelope.create:${agreementId}` })

  const updateRecipient = (index: number, patch: Partial<RecipientRow>) => {
    setRecipients((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }

  const handleSubmit = async () => {
    setError(null)
    const cleanRecipients = recipients
      .map((r) => ({ fullName: r.fullName.trim(), email: r.email.trim() }))
      .filter((r) => r.fullName || r.email)
    if (cleanRecipients.length === 0) {
      setError(t('agreements.envelopes.compose.errors.noRecipients'))
      return
    }
    if (cleanRecipients.some((r) => !r.fullName || !r.email)) {
      setError(t('agreements.envelopes.compose.errors.incompleteRecipient'))
      return
    }
    setSubmitting(true)
    try {
      const response = await runMutation<EnvelopeCreateResponse>({
        operation: () => readApiResultOrThrow<EnvelopeCreateResponse>(
          '/api/agreements/envelopes',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              agreementId,
              subject: subject.trim() || null,
              message: message.trim() || null,
              expiresInDays,
              accessCode: accessCode.trim() || null,
              recipients: cleanRecipients,
              sendImmediately,
            }),
          },
          { errorMessage: t('agreements.envelopes.compose.errors.generic') },
        ),
        context: { entityId: 'agreements:agreement_envelope', recordId: agreementId },
      })
      setResult(response)
    } catch (err) {
      const body = (err as { body?: { error?: string } })?.body
      if (body?.error === 'agreements.errors.duplicate_recipient') {
        setError(t('agreements.envelopes.compose.errors.duplicateRecipient'))
      } else if (body?.error === 'agreements.errors.version_not_published') {
        setError(t('agreements.envelopes.compose.errors.versionNotPublished'))
      } else {
        const message = err instanceof Error && err.message ? err.message : t('agreements.envelopes.compose.errors.generic')
        setError(message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const copyLink = async (recipientId: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(recipientId)
      setTimeout(() => setCopiedId((prev) => (prev === recipientId ? null : prev)), 2000)
    } catch {
      // Clipboard API unavailable — the link is still selectable text.
    }
  }

  if (!agreementId) {
    return (
      <Page>
        <PageBody>
          <Alert variant="destructive">{t('agreements.envelopes.compose.errors.missingAgreement')}</Alert>
        </PageBody>
      </Page>
    )
  }

  if (result) {
    return (
      <Page>
        <PageBody>
          <div className="mx-auto max-w-2xl space-y-4">
            <Alert variant="success">{t('agreements.envelopes.compose.success.title')}</Alert>
            <Alert variant="warning">{t('agreements.envelopes.compose.success.oneTimeWarning')}</Alert>
            <div className="space-y-3 rounded-lg border p-4">
              {result.signingLinks.map((link) => {
                const recipient = result.recipients.find((r) => r.id === link.recipientId)
                return (
                  <div key={link.recipientId} className="space-y-1">
                    <p className="text-sm font-medium">{recipient?.fullName} — {recipient?.email}</p>
                    <div className="flex items-center gap-2">
                      <Input value={link.url} readOnly onFocus={(e) => e.currentTarget.select()} />
                      <IconButton
                        type="button"
                        variant="outline"
                        aria-label={t('agreements.envelopes.compose.success.copy')}
                        onClick={() => void copyLink(link.recipientId, link.url)}
                      >
                        {copiedId === link.recipientId ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </IconButton>
                    </div>
                  </div>
                )
              })}
            </div>
            <Button onClick={() => router.push(`/backend/agreements/${agreementId}/edit`)}>
              {t('agreements.envelopes.compose.success.done')}
            </Button>
          </div>
        </PageBody>
      </Page>
    )
  }

  return (
    <Page>
      <PageBody>
        <div className="mx-auto max-w-2xl space-y-6">
          <h1 className="text-xl font-semibold">{t('agreements.envelopes.compose.title')}</h1>

          <div className="space-y-4 rounded-lg border p-4">
            <h2 className="text-sm font-semibold">{t('agreements.envelopes.compose.recipients.title')}</h2>
            {recipients.map((recipient, index) => (
              <div key={index} className="flex items-end gap-2">
                <FormField label={t('agreements.envelopes.compose.recipients.name')} className="flex-1">
                  <Input value={recipient.fullName} onChange={(e) => updateRecipient(index, { fullName: e.target.value })} />
                </FormField>
                <FormField label={t('agreements.envelopes.compose.recipients.email')} className="flex-1">
                  <Input type="email" value={recipient.email} onChange={(e) => updateRecipient(index, { email: e.target.value })} />
                </FormField>
                <IconButton
                  type="button"
                  variant="outline"
                  aria-label={t('agreements.envelopes.compose.recipients.remove')}
                  disabled={recipients.length <= 1}
                  onClick={() => setRecipients((prev) => prev.filter((_, i) => i !== index))}
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => setRecipients((prev) => [...prev, { fullName: '', email: '' }])}
              disabled={recipients.length >= 20}
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('agreements.envelopes.compose.recipients.add')}
            </Button>
          </div>

          <div className="space-y-4 rounded-lg border p-4">
            <h2 className="text-sm font-semibold">{t('agreements.envelopes.compose.details.title')}</h2>
            <FormField label={t('agreements.envelopes.compose.details.subject')}>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
            </FormField>
            <FormField label={t('agreements.envelopes.compose.details.message')}>
              <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
            </FormField>
            <FormField label={t('agreements.envelopes.compose.details.expiresInDays')}>
              <Input
                type="number"
                min={1}
                max={365}
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(Number(e.target.value) || 30)}
              />
            </FormField>
            <FormField
              label={t('agreements.envelopes.compose.details.accessCode')}
              description={t('agreements.envelopes.compose.details.accessCodeDescription')}
            >
              <Input value={accessCode} onChange={(e) => setAccessCode(e.target.value)} />
            </FormField>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={sendImmediately} onCheckedChange={(checked) => setSendImmediately(checked === true)} />
              {t('agreements.envelopes.compose.details.sendImmediately')}
            </label>
          </div>

          {error ? <Alert variant="destructive">{error}</Alert> : null}

          <div className="flex items-center gap-2">
            <Button onClick={() => void handleSubmit()} disabled={submitting}>
              {submitting ? t('agreements.envelopes.compose.submitting') : t('agreements.envelopes.compose.submit')}
            </Button>
            <Button variant="outline" onClick={() => router.push(LIST_HREF)}>
              {t('agreements.envelopes.compose.cancel')}
            </Button>
          </div>
        </div>
      </PageBody>
    </Page>
  )
}

export default EnvelopeComposeForm
