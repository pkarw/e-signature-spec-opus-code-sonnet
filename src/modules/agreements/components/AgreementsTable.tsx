"use client"
import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DataTable } from '@open-mercato/ui/backend/DataTable'
import { RowActions } from '@open-mercato/ui/backend/RowActions'
import { StatusBadge, type StatusBadgeVariant } from '@open-mercato/ui/primitives/status-badge'
import { Button } from '@open-mercato/ui/primitives/button'
import { fetchCrudList, deleteCrud } from '@open-mercato/ui/backend/utils/crud'
import { withScopedApiRequestHeaders } from '@open-mercato/ui/backend/utils/apiCall'
import { buildOptimisticLockHeader } from '@open-mercato/ui/backend/utils/optimisticLock'
import { surfaceRecordConflict } from '@open-mercato/ui/backend/conflicts'
import { flash } from '@open-mercato/ui/backend/FlashMessages'
import { useOrganizationScopeVersion } from '@open-mercato/shared/lib/frontend/useOrganizationScope'
import { useT } from '@open-mercato/shared/lib/i18n/context'
import { useConfirmDialog } from '@open-mercato/ui/backend/confirm-dialog'
import type { AgreementListItem, AgreementStatus } from '../types'

type AgreementsResponse = {
  items: AgreementListItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

const STATUS_VARIANT: Record<AgreementStatus, StatusBadgeVariant> = {
  draft: 'neutral',
  published: 'success',
  archived: 'warning',
}

export default function AgreementsTable() {
  const t = useT()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { confirm, ConfirmDialogElement } = useConfirmDialog()
  const [title, setTitle] = React.useState('')
  const [sorting, setSorting] = React.useState<SortingState>([{ id: 'title', desc: false }])
  const [page, setPage] = React.useState(1)
  const scopeVersion = useOrganizationScopeVersion()

  const queryParams = React.useMemo(() => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: '50',
      sortField: sorting[0]?.id || 'updated_at',
      sortDir: sorting[0]?.desc ? 'desc' : 'asc',
    })
    if (title) params.set('title', title)
    return params.toString()
  }, [page, sorting, title])

  const { data, isLoading, error } = useQuery<AgreementsResponse>({
    queryKey: ['agreements', queryParams, scopeVersion],
    queryFn: async () => fetchCrudList<AgreementListItem>('agreements/agreements', Object.fromEntries(new URLSearchParams(queryParams))),
  })

  const columns = React.useMemo<ColumnDef<AgreementListItem>[]>(() => [
    { accessorKey: 'title', header: t('agreements.table.column.title'), meta: { priority: 1 } },
    {
      accessorKey: 'status',
      header: t('agreements.table.column.status'),
      meta: { priority: 2 },
      cell: ({ getValue }) => {
        const status = getValue() as AgreementStatus
        return (
          <StatusBadge variant={STATUS_VARIANT[status] ?? 'neutral'} dot>
            {t(`agreements.status.${status}`, status)}
          </StatusBadge>
        )
      },
    },
  ], [t])

  const handleSortingChange = (newSorting: SortingState) => {
    setSorting(newSorting)
    setPage(1)
  }

  if (error) {
    return <div className="text-sm text-destructive">{t('agreements.table.error.generic')}</div>
  }

  return (
    <>
      <DataTable
        title={t('agreements.table.title')}
        actions={(
          <Button asChild>
            <Link href="/backend/agreements/create">{t('agreements.table.actions.create')}</Link>
          </Button>
        )}
        columns={columns}
        data={data?.items ?? []}
        searchValue={title}
        onSearchChange={(v) => {
          setTitle(v)
          setPage(1)
        }}
        searchAlign="right"
        entityId="agreements:agreement"
        sortable
        sorting={sorting}
        onSortingChange={handleSortingChange}
        rowActions={(row) => (
          <RowActions
            items={[
              { label: t('agreements.table.actions.edit'), href: `/backend/agreements/${row.id}/edit` },
              {
                label: t('agreements.table.actions.delete'),
                destructive: true,
                onSelect: async () => {
                  const confirmed = await confirm({
                    title: t('agreements.table.confirm.delete'),
                    variant: 'destructive',
                  })
                  if (!confirmed) return
                  try {
                    await withScopedApiRequestHeaders(
                      buildOptimisticLockHeader(row.updatedAt),
                      () => deleteCrud('agreements/agreements', row.id),
                    )
                    flash(t('agreements.form.flash.deleted'), 'success')
                    queryClient.invalidateQueries({ queryKey: ['agreements'] })
                  } catch (err) {
                    if (surfaceRecordConflict(err, t)) {
                      queryClient.invalidateQueries({ queryKey: ['agreements'] })
                      return
                    }
                    const message = err instanceof Error && err.message ? err.message : t('agreements.table.error.delete')
                    flash(message, 'error')
                  }
                },
              },
            ]}
          />
        )}
        pagination={{
          page,
          pageSize: 50,
          total: data?.total || 0,
          totalPages: data?.totalPages || 0,
          onPageChange: setPage,
        }}
        isLoading={isLoading}
        onRowClick={(row) => router.push(`/backend/agreements/${row.id}/edit`)}
      />
      {ConfirmDialogElement}
    </>
  )
}
