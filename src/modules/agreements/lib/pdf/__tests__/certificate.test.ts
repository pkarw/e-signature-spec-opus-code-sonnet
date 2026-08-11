import { describe, it, expect } from '@jest/globals'
import { PDFDocument } from 'pdf-lib'
import { composeCertificatePdf } from '../certificate'

describe('composeCertificatePdf', () => {
  it('renders a rich-text body plus a certificate page with signer and audit evidence', async () => {
    const bytes = await composeCertificatePdf({
      agreementTitle: 'Contractor NDA',
      envelopeId: '11111111-1111-1111-1111-111111111111',
      versionNumber: 1,
      contentHash: 'a'.repeat(64),
      bodyHtml: '<h1>Contractor NDA</h1><p>This is a <strong>binding</strong> agreement.</p><ul><li>Term one</li></ul>',
      sourcePdfBytes: null,
      signers: [{
        fullName: 'Jane Signer',
        email: 'jane@example.com',
        method: 'typed',
        typedName: 'Jane Signer',
        signatureImageBytes: null,
        consentedAt: new Date('2026-08-10T10:00:00Z'),
        signedAt: new Date('2026-08-10T10:00:00.001Z'),
        signerIp: '203.0.113.4',
        consentTextVersion: 'v1',
      }],
      auditTrail: [
        { eventType: 'created', actorType: 'staff', occurredAt: new Date('2026-08-10T09:00:00Z') },
        { eventType: 'signed', actorType: 'recipient', occurredAt: new Date('2026-08-10T10:00:00.001Z') },
      ],
      completedAt: new Date('2026-08-10T10:00:00.001Z'),
    })

    expect(bytes.length).toBeGreaterThan(0)
    // A real, loadable PDF with at least a content page and a certificate page.
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(2)
  })

  it('merges an existing source PDF verbatim instead of re-rendering it', async () => {
    const source = await PDFDocument.create()
    source.addPage([200, 200])
    source.addPage([200, 200])
    const sourceBytes = Buffer.from(await source.save())

    const bytes = await composeCertificatePdf({
      agreementTitle: 'Vendor Agreement',
      envelopeId: '22222222-2222-2222-2222-222222222222',
      versionNumber: 2,
      contentHash: 'b'.repeat(64),
      bodyHtml: null,
      sourcePdfBytes: sourceBytes,
      signers: [],
      auditTrail: [],
      completedAt: new Date('2026-08-10T12:00:00Z'),
    })

    const doc = await PDFDocument.load(bytes)
    // 2 source pages + at least 1 certificate page.
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(3)
  })
})
