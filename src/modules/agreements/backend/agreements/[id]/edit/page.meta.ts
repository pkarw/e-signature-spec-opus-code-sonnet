export const metadata = {
  requireAuth: true,
  requireFeatures: ['agreements.manage'],
  pageTitle: 'Edit agreement',
  pageTitleKey: 'agreements.edit.title',
  pageGroup: 'Documents',
  pageGroupKey: 'agreements.nav.group',
  pageOrder: 202,
  navHidden: true,
  icon: 'file-cog',
  breadcrumb: [
    { label: 'Agreements', labelKey: 'agreements.page.title', href: '/backend/agreements' },
    { label: 'Edit', labelKey: 'agreements.edit.title' },
  ],
}
