import { Suspense } from 'react'
import { EnvelopeComposeForm } from '../../../../components/EnvelopeComposeForm'

export default function CreateEnvelopePage() {
  return (
    <Suspense>
      <EnvelopeComposeForm />
    </Suspense>
  )
}
