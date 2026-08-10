import type {
  SearchBuildContext,
  SearchIndexSource,
  SearchModuleConfig,
  SearchResultPresenter,
} from '@open-mercato/shared/modules/search'
import type { TranslateFn } from '@open-mercato/shared/lib/i18n/context'
import { resolveTranslations } from '@open-mercato/shared/lib/i18n/server'

const ENTITY_ID = 'agreements:agreement' as const

function buildAgreementPresenter(t: TranslateFn, record: Record<string, unknown>): SearchResultPresenter {
  const title = typeof record.title === 'string' && record.title.trim() ? record.title : String(record.id ?? '')
  const status = typeof record.status === 'string' ? record.status : 'draft'
  return {
    title,
    subtitle: t(`agreements.search.status.${status}`, status),
    icon: 'file-text',
    badge: t('agreements.search.badge', 'Agreement'),
  }
}

function buildAgreementSource(ctx: SearchBuildContext, presenter: SearchResultPresenter): SearchIndexSource | null {
  const title = typeof ctx.record.title === 'string' ? ctx.record.title : null
  if (!title) return null
  return {
    text: [`Title: ${title}`],
    presenter,
    checksumSource: { record: ctx.record, customFields: ctx.customFields },
  }
}

export const searchConfig: SearchModuleConfig = {
  entities: [
    {
      entityId: ENTITY_ID,
      enabled: true,
      priority: 5,
      aclFeatures: ['agreements.view'],
      buildSource: async (ctx) => {
        const { t } = await resolveTranslations()
        return buildAgreementSource(ctx, buildAgreementPresenter(t, ctx.record))
      },
      formatResult: async (ctx) => {
        const { t } = await resolveTranslations()
        return buildAgreementPresenter(t, ctx.record)
      },
      resolveUrl: (ctx) => `/backend/agreements/${encodeURIComponent(String(ctx.record.id))}/edit`,
      fieldPolicy: {
        searchable: ['title'],
        excluded: ['description', 'body_html'],
      },
    },
  ],
}

export default searchConfig
export const config = searchConfig
