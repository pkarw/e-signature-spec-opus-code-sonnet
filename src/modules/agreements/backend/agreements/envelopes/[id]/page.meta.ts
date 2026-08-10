export const metadata = {
  requireAuth: true,
  requireFeatures: ['agreements.signatures.view'],
  pageTitle: 'Envelope',
  pageTitleKey: 'agreements.envelopes.detail.title',
  pageGroup: 'Documents',
  pageGroupKey: 'agreements.nav.group',
  pageOrder: 211,
  navHidden: true,
  icon: 'file-signature',
  breadcrumb: [
    { label: 'Agreements', labelKey: 'agreements.page.title', href: '/backend/agreements' },
    { label: 'Envelope', labelKey: 'agreements.envelopes.detail.title' },
  ],
}
