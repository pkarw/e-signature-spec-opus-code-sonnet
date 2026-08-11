export const metadata = {
  requireAuth: true,
  requireFeatures: ['agreements.send'],
  pageTitle: 'Send for signature',
  pageTitleKey: 'agreements.envelopes.compose.title',
  pageGroup: 'Documents',
  pageGroupKey: 'agreements.nav.group',
  pageOrder: 210,
  navHidden: true,
  icon: 'send',
  breadcrumb: [
    { label: 'Agreements', labelKey: 'agreements.page.title', href: '/backend/agreements' },
    { label: 'Send for signature', labelKey: 'agreements.envelopes.compose.title' },
  ],
}
