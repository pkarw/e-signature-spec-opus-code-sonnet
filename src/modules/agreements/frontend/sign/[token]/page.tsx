"use client"

import * as React from 'react'
import { apiCall, apiCallOrThrow } from '@open-mercato/ui/backend/utils/apiCall'
import { Button } from '@open-mercato/ui/primitives/button'
import { Input } from '@open-mercato/ui/primitives/input'
import { Checkbox } from '@open-mercato/ui/primitives/checkbox'
import { Spinner } from '@open-mercato/ui/primitives/spinner'
import { EmptyState } from '@open-mercato/ui/primitives/empty-state'
import { SearchX, Lock } from 'lucide-react'
import { useT } from '@open-mercato/shared/lib/i18n/context'
import { createLogger } from '@open-mercato/shared/lib/logger'

const logger = createLogger('agreements')

type PublicSignResponse = {
  title: string
  bodyHtml: string | null
  hasSourcePdf: boolean
  contentHash: string
  consentText: string
  consentTextVersion: string
  recipientName: string
  status: string
  expiresAt: string
  requiresAccessCode: boolean
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'not_available' }
  | { kind: 'access_code_required' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: PublicSignResponse }

export default function SignPublicPage({ params }: { params: { token: string } }) {
  const t = useT()
  const token = params?.token
  const [state, setState] = React.useState<LoadState>({ kind: 'loading' })
  const [accessCode, setAccessCode] = React.useState('')
  const [submittingCode, setSubmittingCode] = React.useState(false)
  const [codeError, setCodeError] = React.useState(false)
  const [consentChecked, setConsentChecked] = React.useState(false)

  const load = React.useCallback(async () => {
    if (!token) return
    setState({ kind: 'loading' })
    try {
      const call = await apiCallOrThrow<PublicSignResponse>(`/api/agreements/public/sign/${encodeURIComponent(token)}`)
      setState({ kind: 'ready', data: call.result as PublicSignResponse })
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 401) {
        setState({ kind: 'access_code_required' })
      } else if (status === 404) {
        setState({ kind: 'not_available' })
      } else {
        logger.error('agreements.sign.public.load', { err })
        setState({ kind: 'error', message: t('agreements.sign.public.failed', 'Something went wrong loading this document.') })
      }
    }
  }, [token, t])

  // Depends on `token` alone, not `load`: `load` is recreated whenever `t`'s
  // reference changes (translation context re-renders do this far more often
  // than the visible copy actually changes), and an effect keyed on `[load]`
  // re-fires every time — which was quietly re-issuing the GET on almost
  // every render and, under load, tripping the endpoint's own rate limit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  React.useEffect(() => { void load() }, [token])

  const handleSubmitCode = React.useCallback(async () => {
    if (!token || !accessCode.trim()) return
    setSubmittingCode(true)
    setCodeError(false)
    try {
      const call = await apiCall(`/api/agreements/public/sign/${encodeURIComponent(token)}/access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode: accessCode.trim() }),
      })
      if (!call.ok) {
        setCodeError(true)
        return
      }
      await load()
    } finally {
      setSubmittingCode(false)
    }
  }, [token, accessCode, load])

  if (state.kind === 'loading') {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="h-4 w-4 animate-spin" />
          {t('agreements.sign.public.loading', 'Loading document…')}
        </p>
      </main>
    )
  }

  if (state.kind === 'not_available') {
    return (
      <main className="mx-auto max-w-3xl p-6 space-y-2">
        <EmptyState
          variant="subtle"
          size="lg"
          icon={<SearchX className="h-6 w-6" aria-hidden />}
          title={t('agreements.sign.public.notAvailable', 'This link is no longer available.')}
          description={t('agreements.sign.public.notAvailableHint', 'It may have expired, been withdrawn, or never existed. Contact the sender for a new link.')}
        />
      </main>
    )
  }

  if (state.kind === 'error') {
    return (
      <main className="mx-auto max-w-3xl p-6 space-y-2">
        <EmptyState variant="subtle" size="lg" icon={<SearchX className="h-6 w-6" aria-hidden />} title={state.message} />
      </main>
    )
  }

  if (state.kind === 'access_code_required') {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center p-6">
        <div className="space-y-4 rounded-lg border p-6">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-muted-foreground" aria-hidden />
            <h1 className="text-lg font-semibold">{t('agreements.sign.public.accessCode.title', 'Enter access code')}</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            {t('agreements.sign.public.accessCode.description', 'The sender protected this document with an access code. Check the message that shared this link.')}
          </p>
          <Input
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
            placeholder={t('agreements.sign.public.accessCode.placeholder', 'Access code')}
            onKeyDown={(e) => { if (e.key === 'Enter') void handleSubmitCode() }}
            aria-invalid={codeError}
            autoFocus
          />
          {codeError ? (
            <p className="text-sm text-destructive">{t('agreements.sign.public.accessCode.error', 'That code was not accepted.')}</p>
          ) : null}
          <Button onClick={() => void handleSubmitCode()} disabled={submittingCode || !accessCode.trim()} className="w-full">
            {submittingCode ? <Spinner className="mr-2 h-4 w-4 animate-spin" /> : null}
            {t('agreements.sign.public.accessCode.submit', 'Continue')}
          </Button>
        </div>
      </main>
    )
  }

  const { data } = state

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{data.title}</h1>
        <p className="text-sm text-muted-foreground">
          {t('agreements.sign.public.greeting', 'Hello {{name}} — please review the document below.', { name: data.recipientName })}
        </p>
      </header>

      <section className="space-y-4 rounded-lg border p-4">
        {data.bodyHtml ? (
          <div
            className="prose max-w-none text-sm dark:prose-invert"
            // Sanitized server-side at write and at render — see the public
            // sign route. Never render agreement content without that pass.
            dangerouslySetInnerHTML={{ __html: data.bodyHtml }}
          />
        ) : null}
        {data.hasSourcePdf ? (
          <div className="overflow-x-auto">
            <iframe
              title={t('agreements.sign.public.pdfTitle', 'Agreement document')}
              src={`/api/agreements/public/sign/${encodeURIComponent(token)}/document`}
              className="h-[70vh] w-full rounded border"
            />
          </div>
        ) : null}
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <label className="flex items-start gap-3 text-sm">
          <Checkbox checked={consentChecked} onCheckedChange={(checked) => setConsentChecked(checked === true)} />
          <span>{data.consentText}</span>
        </label>
      </section>

      {/* Sign / decline actions ship in Phase 3 (signature capture). This
          phase delivers the hardened read + consent surface only. */}
      <p className="text-xs text-muted-foreground">
        {t('agreements.sign.public.comingSoon', 'Signing will be enabled here soon.')}
      </p>
    </main>
  )
}
