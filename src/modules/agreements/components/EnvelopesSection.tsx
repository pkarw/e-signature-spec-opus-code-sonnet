"use client"
import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { DataTable } from '@open-mercato/ui/backend/DataTable'
import { StatusBadge, type StatusBadgeVariant } from '@open-mercato/ui/primitives/status-badge'
import { Button } from '@open-mercato/ui/primitives/button'
import { SectionHeader } from '@open-mercato/ui/backend/SectionHeader'
import { fetchCrudList } from '@open-mercato/ui/backend/utils/crud'
import { useT } from '@open-mercato/shared/lib/i18n/context'
import type { ColumnDef } from '@tanstack/react-table'
import type { EnvelopeListItem, EnvelopeStatus } from '../types'

type EnvelopesResponse = {
  items: EnvelopeListItem[]
  total: number
}

const STATUS_VARIANT: Record<EnvelopeStatus, StatusBadgeVariant> = {
  draft: 'neutral',
  sent: 'info',
  partially_signed: 'warning',
  completed: 'success',
  declined: 'error',
  voided: 'neutral',
  expired: 'error',
}

export function EnvelopesSection({ agreementId }: { agreementId: string }) {
  const t = useT()
  const router = useRouter()

  const { data, isLoading } = useQuery<EnvelopesResponse>({
    queryKey: ['agreement-envelopes', agreementId],
    queryFn: async () => fetchCrudList<EnvelopeListItem>('agreements/envelopes', { agreementId, pageSize: 50, sortField: 'created_at', sortDir: 'desc' }),
  })

  const columns = React.useMemo<ColumnDef<EnvelopeListItem>[]>(() => [
    {
      accessorKey: 'subject',
      header: t('agreements.envelopes.table.column.subject'),
      cell: ({ row }) => row.original.subject || t('agreements.envelopes.table.subject.fallback'),
    },
    {
      accessorKey: 'status',
      header: t('agreements.envelopes.table.column.status'),
      cell: ({ getValue }) => {
        const status = getValue() as EnvelopeStatus
        return <StatusBadge variant={STATUS_VARIANT[status] ?? 'neutral'} dot>{t(`agreements.envelopes.status.${status}`, status)}</StatusBadge>
      },
    },
    {
      accessorKey: 'expiresAt',
      header: t('agreements.envelopes.table.column.expires'),
      cell: ({ getValue }) => {
        const value = getValue() as string | null
        return value ? new Date(value).toLocaleDateString() : '—'
      },
    },
  ], [t])

  return (
    <div className="mt-6">
      <SectionHeader
        title={t('agreements.envelopes.section.title')}
        action={(
          <Button asChild>
            <Link href={`/backend/agreements/envelopes/create?agreementId=${encodeURIComponent(agreementId)}`}>
              {t('agreements.envelopes.section.send')}
            </Link>
          </Button>
        )}
      />
      <p className="mb-2 text-sm text-muted-foreground">{t('agreements.envelopes.section.description')}</p>
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        isLoading={isLoading}
        entityId="agreements:agreement_envelope"
        emptyState={<span className="text-sm text-muted-foreground">{t('agreements.envelopes.section.empty')}</span>}
        onRowClick={(row) => router.push(`/backend/agreements/envelopes/${row.id}`)}
      />
    </div>
  )
}

export default EnvelopesSection
