export const metadata = {
  requireAuth: true,
  requireFeatures: ['agreements.manage'],
  pageTitle: 'Create agreement',
  pageTitleKey: 'agreements.create.title',
  pageGroup: 'Documents',
  pageGroupKey: 'agreements.nav.group',
  pageOrder: 201,
  navHidden: true,
  icon: 'file-plus',
  breadcrumb: [
    { label: 'Agreements', labelKey: 'agreements.page.title', href: '/backend/agreements' },
    { label: 'Create', labelKey: 'agreements.create.title' },
  ],
}
