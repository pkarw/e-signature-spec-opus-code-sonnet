import { Page, PageBody } from '@open-mercato/ui/backend/Page'
import { AgreementEditForm } from '../../../../components/AgreementForm'

export default function EditAgreementPage({ params }: { params?: { id?: string } }) {
  const id = params?.id
  if (!id) return null

  return (
    <Page>
      <PageBody>
        <AgreementEditForm id={id} />
      </PageBody>
    </Page>
  )
}
