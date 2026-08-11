"use client"
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { CrudForm, type CrudField, type CrudFormGroup } from '@open-mercato/ui/backend/CrudForm'
import { ErrorMessage, RecordNotFoundState } from '@open-mercato/ui/backend/detail'
import { AttachmentsSection } from '@open-mercato/ui/backend/detail/AttachmentsSection'
import { EnvelopesSection } from './EnvelopesSection'
import { createCrud, fetchCrudList, updateCrud, deleteCrud } from '@open-mercato/ui/backend/utils/crud'
import { pushWithFlash } from '@open-mercato/ui/backend/utils/flash'
import { readApiResultOrThrow, withScopedApiRequestHeaders } from '@open-mercato/ui/backend/utils/apiCall'
import { buildOptimisticLockHeader } from '@open-mercato/ui/backend/utils/optimisticLock'
import { surfaceRecordConflict } from '@open-mercato/ui/backend/conflicts'
import { useGuardedMutation } from '@open-mercato/ui/backend/injection/useGuardedMutation'
import { flash } from '@open-mercato/ui/backend/FlashMessages'
import { Button } from '@open-mercato/ui/primitives/button'
import { useT } from '@open-mercato/shared/lib/i18n/context'
import type { AgreementListItem, AgreementPublishResponse } from '../types'

const ENTITY_ID = 'agreements:agreement'
const LIST_HREF = '/backend/agreements'

type Translate = ReturnType<typeof useT>

export type AgreementFormValues = {
  id: string
  title: string
  description: string
  bodyHtml: string
  status: string
  // Carries the optimistic-lock version into `CrudForm`, which auto-derives the
  // expected-version header from `initialValues.updatedAt` for update AND delete.
  updatedAt?: string | null
}

function useAgreementFields(t: Translate): CrudField[] {
  return React.useMemo<CrudField[]>(() => [
    {
      id: 'title',
      label: t('agreements.form.fields.title.label'),
      type: 'text',
      required: true,
      placeholder: t('agreements.form.fields.title.placeholder'),
    },
    {
      id: 'description',
      label: t('agreements.form.fields.description.label'),
      type: 'textarea',
      rows: 2,
      placeholder: t('agreements.form.fields.description.placeholder'),
    },
    {
      id: 'bodyHtml',
      label: t('agreements.form.fields.bodyHtml.label'),
      type: 'richtext',
      editor: 'html',
      description: t('agreements.form.fields.bodyHtml.description'),
    },
  ], [t])
}

function useAgreementGroups(t: Translate): CrudFormGroup[] {
  return React.useMemo<CrudFormGroup[]>(() => [
    { id: 'details', title: t('agreements.form.groups.details'), column: 1, fields: ['title', 'description'] },
    { id: 'content', title: t('agreements.form.groups.content'), column: 1, fields: ['bodyHtml'] },
  ], [t])
}

export function toAgreementFormValues(item: AgreementListItem): AgreementFormValues {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? '',
    bodyHtml: item.bodyHtml ?? '',
    status: item.status,
    updatedAt: item.updatedAt ?? null,
  }
}

function PublishButton({ agreementId, updatedAt }: { agreementId: string; updatedAt?: string | null }) {
  const t = useT()
  const router = useRouter()
  const { runMutation } = useGuardedMutation({ contextId: `agreements.publish:${agreementId}` })
  const [isPublishing, setIsPublishing] = React.useState(false)

  return (
    <Button
      type="button"
      variant="outline"
      disabled={isPublishing}
      onClick={async () => {
        setIsPublishing(true)
        try {
          await runMutation<AgreementPublishResponse>({
            operation: () => withScopedApiRequestHeaders(
              buildOptimisticLockHeader(updatedAt),
              () => readApiResultOrThrow<AgreementPublishResponse>(
                `/api/agreements/agreements/${encodeURIComponent(agreementId)}/publish`,
                { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) },
                { errorMessage: t('agreements.form.publish.error') },
              ),
            ),
            context: { entityId: ENTITY_ID, recordId: agreementId },
          })
          flash(t('agreements.form.publish.success'), 'success')
          router.refresh()
        } catch (error) {
          if (surfaceRecordConflict(error, t)) return
          const body = (error as { body?: { error?: string } })?.body
          if (body?.error === 'agreements.errors.version_unchanged') {
            flash(t('agreements.form.publish.unchanged'), 'info')
            return
          }
          if (body?.error === 'agreements.errors.agreement_empty') {
            flash(t('agreements.form.publish.empty'), 'error')
            return
          }
          const message = error instanceof Error && error.message ? error.message : t('agreements.form.publish.error')
          flash(message, 'error')
        } finally {
          setIsPublishing(false)
        }
      }}
    >
      {isPublishing ? t('agreements.form.publish.pending') : t('agreements.form.publish.action')}
    </Button>
  )
}

export function AgreementCreateForm() {
  const t = useT()
  const fields = useAgreementFields(t)
  const groups = useAgreementGroups(t)
  const successRedirect = React.useMemo(
    () => `${LIST_HREF}?flash=${encodeURIComponent(t('agreements.form.flash.created'))}&type=success`,
    [t],
  )

  return (
    <CrudForm
      title={t('agreements.form.create.title')}
      backHref={LIST_HREF}
      entityId={ENTITY_ID}
      fields={fields}
      groups={groups}
      submitLabel={t('agreements.form.create.submit')}
      cancelHref={LIST_HREF}
      successRedirect={successRedirect}
      onSubmit={async (vals) => { await createCrud('agreements/agreements', vals) }}
    />
  )
}

export function AgreementEditForm({ id }: { id: string }) {
  const t = useT()
  const router = useRouter()
  const [initial, setInitial] = React.useState<AgreementFormValues | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [err, setErr] = React.useState<string | null>(null)
  const [isNotFound, setIsNotFound] = React.useState(false)
  const fields = useAgreementFields(t)
  const groups = useAgreementGroups(t)
  const successRedirect = React.useMemo(
    () => `${LIST_HREF}?flash=${encodeURIComponent(t('agreements.form.flash.saved'))}&type=success`,
    [t],
  )

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setErr(null)
      setIsNotFound(false)
      try {
        const data = await fetchCrudList<AgreementListItem>('agreements/agreements', { ids: String(id), pageSize: 1 })
        const item = data?.items?.[0]
        if (!item) {
          if (!cancelled) setIsNotFound(true)
          return
        }
        if (!cancelled) setInitial(toAgreementFormValues(item))
      } catch (error: unknown) {
        if (!cancelled) {
          if ((error as { status?: number }).status === 404) {
            setIsNotFound(true)
          } else {
            const message = error instanceof Error && error.message ? error.message : t('agreements.form.error.load')
            setErr(message)
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [id, t])

  const fallbackInitialValues = React.useMemo<AgreementFormValues>(() => ({
    id,
    title: '',
    description: '',
    bodyHtml: '',
    status: 'draft',
    updatedAt: null,
  }), [id])

  if (isNotFound) {
    return (
      <RecordNotFoundState
        label={t('agreements.form.error.notFound')}
        backHref={LIST_HREF}
        backLabel={t('agreements.form.actions.backToList', 'Back to agreements')}
      />
    )
  }

  if (err) return <ErrorMessage label={err} />

  const values = initial ?? fallbackInitialValues

  return (
    <>
      <CrudForm<AgreementFormValues>
        title={t('agreements.form.edit.title')}
        backHref={LIST_HREF}
        extraActions={!loading ? <PublishButton agreementId={id} updatedAt={values.updatedAt} /> : undefined}
        entityId={ENTITY_ID}
        fields={fields}
        groups={groups}
        initialValues={values}
        submitLabel={t('agreements.form.edit.submit')}
        cancelHref={LIST_HREF}
        successRedirect={successRedirect}
        isLoading={loading}
        loadingMessage={t('agreements.form.loading')}
        onSubmit={async (vals) => { await updateCrud('agreements/agreements', vals) }}
        onDelete={async () => {
          try {
            await deleteCrud('agreements/agreements', String(id))
            pushWithFlash(router, LIST_HREF, t('agreements.form.flash.deleted'), 'success')
          } catch (error) {
            if (surfaceRecordConflict(error, t)) return
            const message = error instanceof Error && error.message ? error.message : t('agreements.table.error.delete')
            setErr(message)
          }
        }}
      />
      {!loading && (
        <AttachmentsSection
          entityId={ENTITY_ID}
          recordId={id}
          title={t('agreements.form.attachments.title')}
          description={t('agreements.form.attachments.description')}
        />
      )}
      {!loading && <EnvelopesSection agreementId={id} />}
    </>
  )
}
