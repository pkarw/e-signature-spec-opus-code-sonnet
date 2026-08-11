import { Page, PageBody } from '@open-mercato/ui/backend/Page'
import { AgreementCreateForm } from '../../../components/AgreementForm'

export default function CreateAgreementPage() {
  return (
    <Page>
      <PageBody>
        <AgreementCreateForm />
      </PageBody>
    </Page>
  )
}
