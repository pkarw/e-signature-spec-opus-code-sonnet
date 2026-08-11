import { asValue } from 'awilix'
import type { AppContainer } from '@open-mercato/shared/lib/di/container'
import { generateCertificateForEnvelope } from './lib/pdf/generateCertificate'

export function register(container: AppContainer) {
  container.register({
    agreementsCertificateGenerator: asValue(generateCertificateForEnvelope),
  })
}
