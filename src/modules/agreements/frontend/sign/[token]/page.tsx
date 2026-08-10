"use client"

import * as React from 'react'
import { apiCall, apiCallOrThrow } from '@open-mercato/ui/backend/utils/apiCall'
import { Button } from '@open-mercato/ui/primitives/button'
import { Input } from '@open-mercato/ui/primitives/input'
import { Textarea } from '@open-mercato/ui/primitives/textarea'
import { Checkbox } from '@open-mercato/ui/primitives/checkbox'
import { Spinner } from '@open-mercato/ui/primitives/spinner'
import { EmptyState } from '@open-mercato/ui/primitives/empty-state'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@open-mercato/ui/primitives/tabs'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@open-mercato/ui/primitives/dialog'
import { SearchX, Lock, CheckCircle2, XCircle } from 'lucide-react'
import { useT } from '@open-mercato/shared/lib/i18n/context'
import { createLogger } from '@open-mercato/shared/lib/logger'

const CANVAS_WIDTH = 600
const CANVAS_HEIGHT = 200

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

/**
 * Bare `<canvas>` drawing surface — no design-system primitive exists for
 * freehand signature capture. Pointer Events unify mouse/touch/pen so this
 * works without separate handlers per input type. `canvasRef` is exposed to
 * the parent so it can read back `toDataURL()` on submit.
 */
const SignatureCanvas = React.forwardRef<HTMLCanvasElement, { onChange: (hasStrokes: boolean) => void; clearSignal: number }>(
  function SignatureCanvas({ onChange, clearSignal }, forwardedRef) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const setRefs = React.useCallback((el: HTMLCanvasElement | null) => {
    canvasRef.current = el
    if (typeof forwardedRef === 'function') forwardedRef(el)
    else if (forwardedRef) forwardedRef.current = el
  }, [forwardedRef])
  const drawingRef = React.useRef(false)
  const hasStrokesRef = React.useRef(false)

  const pointFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    }
  }

  React.useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    hasStrokesRef.current = false
  }, [clearSignal])

  return (
    <canvas
      ref={setRefs}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="w-full touch-none rounded border bg-white"
      onPointerDown={(e) => {
        const ctx = canvasRef.current?.getContext('2d')
        const point = pointFromEvent(e)
        if (!ctx || !point) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drawingRef.current = true
        ctx.beginPath()
        ctx.moveTo(point.x, point.y)
      }}
      onPointerMove={(e) => {
        if (!drawingRef.current) return
        const ctx = canvasRef.current?.getContext('2d')
        const point = pointFromEvent(e)
        if (!ctx || !point) return
        ctx.strokeStyle = '#111827'
        ctx.lineWidth = 2
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.lineTo(point.x, point.y)
        ctx.stroke()
        if (!hasStrokesRef.current) {
          hasStrokesRef.current = true
          onChange(true)
        }
      }}
      onPointerUp={() => { drawingRef.current = false }}
      onPointerLeave={() => { drawingRef.current = false }}
    />
  )
  },
)

/**
 * The Certificate of Completion is generated asynchronously (a subscriber
 * reacting to `agreements.envelope.completed`), so it is usually not ready
 * the instant a signer lands on this terminal state. A single check on
 * mount — not a polling loop — decides between showing the download link
 * and a "still preparing" message; the signer can simply reload later.
 */
function CertificateAvailability({ token }: { token: string }) {
  const t = useT()
  const [available, setAvailable] = React.useState<boolean | null>(null)
  const url = `/api/agreements/public/sign/${encodeURIComponent(token)}/certificate`

  React.useEffect(() => {
    let cancelled = false
    void apiCall(url).then((call) => { if (!cancelled) setAvailable(call.ok) })
    return () => { cancelled = true }
  }, [url])

  if (available === null) return null

  return (
    <section className="space-y-2 rounded-lg border p-4">
      <h2 className="text-sm font-semibold">{t('agreements.sign.public.certificate.title', 'Your certificate')}</h2>
      {available ? (
        <>
          <p className="text-sm text-muted-foreground">{t('agreements.sign.public.certificate.ready', 'Download your certificate of completion.')}</p>
          <Button asChild type="button" variant="outline" size="sm">
            <a href={url} target="_blank" rel="noreferrer">{t('agreements.sign.public.certificate.download', 'Download certificate')}</a>
          </Button>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t('agreements.sign.public.certificate.pending', 'Your certificate is being prepared. Check back shortly.')}</p>
      )}
    </section>
  )
}

export default function SignPublicPage({ params }: { params: { token: string } }) {
  const t = useT()
  const token = params?.token
  const [state, setState] = React.useState<LoadState>({ kind: 'loading' })
  const [accessCode, setAccessCode] = React.useState('')
  const [submittingCode, setSubmittingCode] = React.useState(false)
  const [codeError, setCodeError] = React.useState(false)
  const [consentChecked, setConsentChecked] = React.useState(false)
  const [method, setMethod] = React.useState<'typed' | 'drawn'>('typed')
  const [typedName, setTypedName] = React.useState('')
  const [hasDrawnStrokes, setHasDrawnStrokes] = React.useState(false)
  const [canvasClearSignal, setCanvasClearSignal] = React.useState(0)
  const canvasElRef = React.useRef<HTMLCanvasElement | null>(null)
  const [signing, setSigning] = React.useState(false)
  const [signError, setSignError] = React.useState<string | null>(null)
  const [declineOpen, setDeclineOpen] = React.useState(false)
  const [declineReason, setDeclineReason] = React.useState('')
  const [declining, setDeclining] = React.useState(false)
  const [terminalStatus, setTerminalStatus] = React.useState<'signed' | 'declined' | null>(null)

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

  const handleSign = React.useCallback(async (data: PublicSignResponse) => {
    if (!token || !consentChecked) return
    if (method === 'typed' && !typedName.trim()) return
    if (method === 'drawn' && !hasDrawnStrokes) return

    setSigning(true)
    setSignError(null)
    try {
      const signatureImage = method === 'drawn' && canvasElRef.current
        ? canvasElRef.current.toDataURL('image/png').replace(/^data:image\/png;base64,/, '')
        : undefined

      const call = await apiCall(`/api/agreements/public/sign/${encodeURIComponent(token)}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consentAccepted: true,
          consentTextVersion: data.consentTextVersion,
          method,
          typedName: method === 'typed' ? typedName.trim() : undefined,
          signatureImage,
          renderedContentHash: data.contentHash,
        }),
      })
      if (!call.ok) {
        const errorKey = (call.result as { error?: string } | null)?.error
        if (errorKey === 'agreements.errors.document_changed') {
          setSignError(t('agreements.sign.public.errors.documentChanged', 'This document changed since you opened it. Reloading…'))
          await load()
        } else {
          setSignError(t('agreements.sign.public.errors.signFailed', 'We could not record your signature. Please try again.'))
        }
        return
      }
      setTerminalStatus('signed')
    } finally {
      setSigning(false)
    }
  }, [token, consentChecked, method, typedName, hasDrawnStrokes, load, t])

  const handleDecline = React.useCallback(async () => {
    if (!token) return
    setDeclining(true)
    try {
      const call = await apiCall(`/api/agreements/public/sign/${encodeURIComponent(token)}/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: declineReason.trim() || null }),
      })
      if (call.ok) {
        setTerminalStatus('declined')
        setDeclineOpen(false)
      }
    } finally {
      setDeclining(false)
    }
  }, [token, declineReason])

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
  const effectiveStatus = terminalStatus ?? (data.status === 'signed' || data.status === 'declined' ? data.status : null)

  if (effectiveStatus === 'signed') {
    return (
      <main className="mx-auto max-w-3xl space-y-6 p-6">
        <EmptyState
          variant="subtle"
          size="lg"
          icon={<CheckCircle2 className="h-6 w-6 text-status-success-text" aria-hidden />}
          title={t('agreements.sign.public.signed.title', 'You signed this document')}
          description={t('agreements.sign.public.signed.description', 'A copy will be available once every recipient has signed.')}
        />
        <CertificateAvailability token={token} />
      </main>
    )
  }

  if (effectiveStatus === 'declined') {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <EmptyState
          variant="subtle"
          size="lg"
          icon={<XCircle className="h-6 w-6 text-status-error-text" aria-hidden />}
          title={t('agreements.sign.public.declined.title', 'You declined to sign')}
          description={t('agreements.sign.public.declined.description', 'The sender has been notified.')}
        />
      </main>
    )
  }

  const canSubmit = consentChecked && (method === 'typed' ? !!typedName.trim() : hasDrawnStrokes)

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

      <section className="space-y-4 rounded-lg border p-4">
        <h2 className="text-sm font-semibold">{t('agreements.sign.public.signature.title', 'Your signature')}</h2>
        <Tabs value={method} onValueChange={(v) => setMethod(v as 'typed' | 'drawn')}>
          <TabsList aria-label={t('agreements.sign.public.signature.methodLabel', 'Signature method')}>
            <TabsTrigger value="typed">{t('agreements.sign.public.signature.typed', 'Type your name')}</TabsTrigger>
            <TabsTrigger value="drawn">{t('agreements.sign.public.signature.drawn', 'Draw your signature')}</TabsTrigger>
          </TabsList>
          <TabsContent value="typed">
            <Input
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              placeholder={data.recipientName}
              aria-label={t('agreements.sign.public.signature.typedPlaceholder', 'Your full legal name')}
            />
          </TabsContent>
          <TabsContent value="drawn">
            <div className="space-y-2">
              <SignatureCanvas ref={canvasElRef} onChange={setHasDrawnStrokes} clearSignal={canvasClearSignal} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => { setCanvasClearSignal((n) => n + 1); setHasDrawnStrokes(false) }}
              >
                {t('agreements.sign.public.signature.clear', 'Clear')}
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {signError ? <p className="text-sm text-destructive">{signError}</p> : null}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="button" onClick={() => void handleSign(data)} disabled={!canSubmit || signing}>
            {signing ? <Spinner className="mr-2 h-4 w-4 animate-spin" /> : null}
            {t('agreements.sign.public.signature.submit', 'Sign document')}
          </Button>
          <Button type="button" variant="outline" onClick={() => setDeclineOpen(true)} disabled={signing}>
            {t('agreements.sign.public.decline.trigger', 'Decline to sign')}
          </Button>
        </div>
      </section>

      <Dialog open={declineOpen} onOpenChange={setDeclineOpen}>
        <DialogContent onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') void handleDecline() }}>
          <DialogHeader>
            <DialogTitle>{t('agreements.sign.public.decline.title', 'Decline to sign')}</DialogTitle>
            <DialogDescription>
              {t('agreements.sign.public.decline.description', 'Optionally tell the sender why. This cannot be undone.')}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            placeholder={t('agreements.sign.public.decline.placeholder', 'Reason (optional)')}
            rows={3}
            autoFocus
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeclineOpen(false)} disabled={declining}>
              {t('agreements.envelopes.compose.cancel', 'Cancel')}
            </Button>
            <Button type="button" variant="destructive-solid" disabled={declining} onClick={() => void handleDecline()}>
              {declining ? <Spinner className="mr-2 h-4 w-4 animate-spin" /> : null}
              {t('agreements.sign.public.decline.confirm', 'Decline to sign')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
