"use client"
import * as React from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Page, PageBody } from '@open-mercato/ui/backend/Page'
import { SectionHeader } from '@open-mercato/ui/backend/SectionHeader'
import { StatusBadge, type StatusBadgeVariant } from '@open-mercato/ui/primitives/status-badge'
import { Button } from '@open-mercato/ui/primitives/button'
import { Alert } from '@open-mercato/ui/primitives/alert'
import { Spinner } from '@open-mercato/ui/primitives/spinner'
import { Textarea } from '@open-mercato/ui/primitives/textarea'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@open-mercato/ui/primitives/dialog'
import { RecordNotFoundState, ErrorMessage } from '@open-mercato/ui/backend/detail'
import { fetchCrudList } from '@open-mercato/ui/backend/utils/crud'
import { readApiResultOrThrow } from '@open-mercato/ui/backend/utils/apiCall'
import { useGuardedMutation } from '@open-mercato/ui/backend/injection/useGuardedMutation'
import { flash } from '@open-mercato/ui/backend/FlashMessages'
import { useT } from '@open-mercato/shared/lib/i18n/context'
import type { EnvelopeListItem, EnvelopeStatus, RecipientItem, RecipientStatus, AuditEventItem, SignatureItem } from '../types'

const LIST_HREF = '/backend/agreements'

const ENVELOPE_STATUS_VARIANT: Record<EnvelopeStatus, StatusBadgeVariant> = {
  draft: 'neutral', sent: 'info', partially_signed: 'warning', completed: 'success',
  declined: 'error', voided: 'neutral', expired: 'error',
}

const RECIPIENT_STATUS_VARIANT: Record<RecipientStatus, StatusBadgeVariant> = {
  pending: 'neutral', opened: 'info', viewed: 'info', signed: 'success',
  declined: 'error', expired: 'error', send_failed: 'error',
}

function ResendButton({ envelopeId, recipientId, onDone }: { envelopeId: string; recipientId: string; onDone: () => void }) {
  const t = useT()
  const { runMutation } = useGuardedMutation({ contextId: `agreements.recipient.resend:${recipientId}` })
  const [pending, setPending] = React.useState(false)
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={async () => {
        setPending(true)
        try {
          await runMutation({
            operation: () => readApiResultOrThrow(
              `/api/agreements/envelopes/${encodeURIComponent(envelopeId)}/recipients/${encodeURIComponent(recipientId)}/resend`,
              { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) },
              { errorMessage: t('agreements.envelopes.detail.resend.error') },
            ),
            context: { entityId: 'agreements:agreement_recipient', recordId: recipientId },
          })
          flash(t('agreements.envelopes.detail.resend.success'), 'success')
          onDone()
        } catch (err) {
          const message = err instanceof Error && err.message ? err.message : t('agreements.envelopes.detail.resend.error')
          flash(message, 'error')
        } finally {
          setPending(false)
        }
      }}
    >
      {t('agreements.envelopes.detail.resend.action')}
    </Button>
  )
}

function RegenerateCertificateButton({ signatureId, onDone }: { signatureId: string; onDone: () => void }) {
  const t = useT()
  const { runMutation } = useGuardedMutation({ contextId: `agreements.certificate.generate:${signatureId}` })
  const [pending, setPending] = React.useState(false)
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={async () => {
        setPending(true)
        try {
          await runMutation({
            operation: () => readApiResultOrThrow(
              `/api/agreements/signatures/${encodeURIComponent(signatureId)}/certificate`,
              { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) },
              { errorMessage: t('agreements.envelopes.detail.certificate.regenerateError') },
            ),
            context: { entityId: 'agreements:agreement_certificate', recordId: signatureId },
          })
          flash(t('agreements.envelopes.detail.certificate.regenerateSuccess'), 'success')
          onDone()
        } catch (err) {
          const message = err instanceof Error && err.message ? err.message : t('agreements.envelopes.detail.certificate.regenerateError')
          flash(message, 'error')
        } finally {
          setPending(false)
        }
      }}
    >
      {t('agreements.envelopes.detail.certificate.regenerate')}
    </Button>
  )
}

function VoidDialog({ envelopeId, open, onOpenChange, onVoided }: {
  envelopeId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onVoided: () => void
}) {
  const t = useT()
  const { runMutation } = useGuardedMutation({ contextId: `agreements.envelope.void:${envelopeId}` })
  const [reason, setReason] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)

  const submit = async () => {
    if (!reason.trim()) return
    setSubmitting(true)
    try {
      await runMutation({
        operation: () => readApiResultOrThrow(
          `/api/agreements/envelopes/${encodeURIComponent(envelopeId)}/void`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason: reason.trim() }),
          },
          { errorMessage: t('agreements.envelopes.detail.void.error') },
        ),
        context: { entityId: 'agreements:agreement_envelope', recordId: envelopeId },
      })
      flash(t('agreements.envelopes.detail.void.success'), 'success')
      onOpenChange(false)
      onVoided()
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : t('agreements.envelopes.detail.void.error')
      flash(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') void submit() }}>
        <DialogHeader>
          <DialogTitle>{t('agreements.envelopes.detail.void.confirmTitle')}</DialogTitle>
          <DialogDescription>{t('agreements.envelopes.detail.void.confirmDescription')}</DialogDescription>
        </DialogHeader>
        <Textarea
          autoFocus
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('agreements.envelopes.detail.void.reasonPlaceholder')}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('agreements.envelopes.compose.cancel')}
          </Button>
          <Button type="button" variant="destructive-solid" disabled={submitting || !reason.trim()} onClick={() => void submit()}>
            {t('agreements.envelopes.detail.void.action')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function EnvelopeDetail({ id }: { id: string }) {
  const t = useT()
  const queryClient = useQueryClient()
  const [voidDialogOpen, setVoidDialogOpen] = React.useState(false)

  const envelopeQuery = useQuery({
    queryKey: ['agreement-envelope', id],
    queryFn: async () => {
      const data = await fetchCrudList<EnvelopeListItem>('agreements/envelopes', { id, pageSize: 1 })
      return data.items[0] ?? null
    },
  })

  const recipientsQuery = useQuery({
    queryKey: ['agreement-envelope-recipients', id],
    queryFn: async () => readApiResultOrThrow<{ items: RecipientItem[] }>(`/api/agreements/recipients?envelopeId=${encodeURIComponent(id)}`),
    enabled: !!envelopeQuery.data,
  })

  const auditQuery = useQuery({
    queryKey: ['agreement-envelope-audit', id],
    queryFn: async () => readApiResultOrThrow<{ items: AuditEventItem[] }>(`/api/agreements/envelopes/${encodeURIComponent(id)}/audit`),
    enabled: !!envelopeQuery.data,
  })

  const signaturesQuery = useQuery({
    queryKey: ['agreement-envelope-signatures', id],
    queryFn: async () => readApiResultOrThrow<{ items: SignatureItem[] }>(`/api/agreements/signatures?envelopeId=${encodeURIComponent(id)}`),
    enabled: !!envelopeQuery.data,
  })

  const refetchAll = React.useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['agreement-envelope-recipients', id] })
    queryClient.invalidateQueries({ queryKey: ['agreement-envelope-audit', id] })
    queryClient.invalidateQueries({ queryKey: ['agreement-envelope-signatures', id] })
    queryClient.invalidateQueries({ queryKey: ['agreement-envelope', id] })
  }, [queryClient, id])

  if (envelopeQuery.isLoading) {
    return (
      <Page><PageBody>
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Spinner className="h-4 w-4 animate-spin" />{t('agreements.envelopes.detail.loading')}</p>
      </PageBody></Page>
    )
  }

  if (envelopeQuery.error) {
    return <Page><PageBody><ErrorMessage label={t('agreements.envelopes.detail.error')} /></PageBody></Page>
  }

  if (!envelopeQuery.data) {
    return (
      <Page><PageBody>
        <RecordNotFoundState label={t('agreements.envelopes.detail.notFound')} backHref={LIST_HREF} backLabel={t('agreements.form.actions.backToList', 'Back to agreements')} />
      </PageBody></Page>
    )
  }

  const envelope = envelopeQuery.data
  const canVoid = envelope.status !== 'voided' && envelope.status !== 'completed'
  const certificateAttachmentId = signaturesQuery.data?.items.find((s) => s.certificateAttachmentId)?.certificateAttachmentId ?? null

  return (
    <Page>
      <PageBody>
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-semibold">{envelope.subject || t('agreements.envelopes.table.subject.fallback')}</h1>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge variant={ENVELOPE_STATUS_VARIANT[envelope.status] ?? 'neutral'} dot>
                  {t(`agreements.envelopes.status.${envelope.status}`, envelope.status)}
                </StatusBadge>
                {envelope.expiresAt ? (
                  <span className="text-sm text-muted-foreground">
                    {t('agreements.envelopes.detail.expires', { date: new Date(envelope.expiresAt).toLocaleDateString() })}
                  </span>
                ) : null}
              </div>
            </div>
            {canVoid ? (
              <Button type="button" variant="outline" onClick={() => setVoidDialogOpen(true)}>
                {t('agreements.envelopes.detail.void.action')}
              </Button>
            ) : null}
          </div>

          <div>
            <SectionHeader title={t('agreements.envelopes.detail.recipients.title')} />
            <div className="space-y-2 rounded-lg border p-4">
              {recipientsQuery.data?.items.length ? recipientsQuery.data.items.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-4 border-b pb-2 last:border-b-0 last:pb-0">
                  <div>
                    <p className="text-sm font-medium">{r.fullName}</p>
                    <p className="text-xs text-muted-foreground">{r.email}</p>
                    {r.reminderCount > 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {t('agreements.envelopes.detail.recipients.reminded', { count: r.reminderCount })}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge variant={RECIPIENT_STATUS_VARIANT[r.status] ?? 'neutral'} dot>
                      {t(`agreements.recipients.status.${r.status}`, r.status)}
                    </StatusBadge>
                    {r.status !== 'signed' && r.status !== 'declined' ? (
                      <ResendButton envelopeId={id} recipientId={r.id} onDone={refetchAll} />
                    ) : null}
                  </div>
                </div>
              )) : (
                <p className="text-sm text-muted-foreground">{t('agreements.envelopes.detail.recipients.empty')}</p>
              )}
            </div>
          </div>

          {signaturesQuery.data?.items.length ? (
            <div>
              <SectionHeader title={t('agreements.envelopes.detail.signatures.title')} />
              <div className="mb-3 flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="text-sm font-medium">{t('agreements.envelopes.detail.certificate.title')}</p>
                  <p className="text-xs text-muted-foreground">
                    {certificateAttachmentId
                      ? t('agreements.envelopes.detail.certificate.ready')
                      : t('agreements.envelopes.detail.certificate.pending')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {certificateAttachmentId ? (
                    <Button asChild type="button" variant="outline" size="sm">
                      <a href={`/api/agreements/signatures/${encodeURIComponent(signaturesQuery.data.items[0].id)}/certificate`} target="_blank" rel="noreferrer">
                        {t('agreements.envelopes.detail.certificate.download')}
                      </a>
                    </Button>
                  ) : null}
                  {envelope.status === 'completed' ? (
                    <RegenerateCertificateButton signatureId={signaturesQuery.data.items[0].id} onDone={refetchAll} />
                  ) : null}
                </div>
              </div>
              <div className="space-y-3 rounded-lg border p-4">
                {signaturesQuery.data.items.map((s) => {
                  const recipient = recipientsQuery.data?.items.find((r) => r.id === s.recipientId)
                  return (
                    <div key={s.id} className="space-y-1 border-b pb-3 text-sm last:border-b-0 last:pb-0">
                      <p className="font-medium">{recipient?.fullName ?? s.recipientId}</p>
                      <p className="text-xs text-muted-foreground">
                        {t(`agreements.signatures.method.${s.signatureMethod}`, s.signatureMethod)}
                        {s.typedName ? ` — "${s.typedName}"` : ''}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t('agreements.envelopes.detail.signatures.signedAt', { date: new Date(s.signedAt).toLocaleString() })}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">{s.signerIp}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}

          <div>
            <SectionHeader title={t('agreements.envelopes.detail.audit.title')} />
            <ol className="space-y-1 rounded-lg border p-4 text-sm">
              {auditQuery.data?.items.length ? auditQuery.data.items.map((e) => (
                <li key={e.id} className="flex items-center gap-2 text-muted-foreground">
                  <span className="font-mono text-xs">{new Date(e.occurredAt).toLocaleString()}</span>
                  <span>{t(`agreements.audit.event.${e.eventType}`, e.eventType)}</span>
                </li>
              )) : (
                <li className="text-muted-foreground">{t('agreements.envelopes.detail.audit.empty')}</li>
              )}
            </ol>
          </div>

          {envelope.voidReason ? (
            <Alert variant="warning">{t('agreements.envelopes.detail.void.reasonLabel', { reason: envelope.voidReason })}</Alert>
          ) : null}

          <Link href={`/backend/agreements/${envelope.agreementId}/edit`} className="text-sm text-muted-foreground underline">
            {t('agreements.form.actions.backToList', 'Back to agreement')}
          </Link>
        </div>
      </PageBody>
      <VoidDialog envelopeId={id} open={voidDialogOpen} onOpenChange={setVoidDialogOpen} onVoided={refetchAll} />
    </Page>
  )
}

export default EnvelopeDetail
