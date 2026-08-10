import { EnvelopeDetail } from '../../../../components/EnvelopeDetail'

export default function EnvelopeDetailPage({ params }: { params?: { id?: string } }) {
  const id = params?.id
  if (!id) return null
  return <EnvelopeDetail id={id} />
}
