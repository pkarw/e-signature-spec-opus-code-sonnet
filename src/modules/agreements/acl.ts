export const features = [
  { id: 'agreements.backend', title: 'Access agreements backend', module: 'agreements' },
  { id: 'agreements.view', title: 'View agreements', module: 'agreements' },
  {
    id: 'agreements.manage',
    title: 'Manage agreements',
    module: 'agreements',
    dependsOn: ['agreements.view'],
  },
  {
    id: 'agreements.send',
    title: 'Send agreements for signature',
    module: 'agreements',
    dependsOn: ['agreements.view'],
  },
  {
    id: 'agreements.void',
    title: 'Void agreement envelopes',
    module: 'agreements',
    dependsOn: ['agreements.send'],
  },
  {
    id: 'agreements.signatures.view',
    title: 'View agreement signatures and evidence',
    module: 'agreements',
    dependsOn: ['agreements.view'],
  },
]

export default features
