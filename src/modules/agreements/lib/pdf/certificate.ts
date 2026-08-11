import { PDFDocument } from 'pdf-lib'
import { embedFonts, LayoutCursor, renderBlocks } from './layout'
import { parseConstrainedBlocks } from './htmlBlocks'

export type CertificateSignerEvidence = {
  fullName: string
  email: string
  method: string
  typedName: string | null
  signatureImageBytes: Buffer | null
  consentedAt: Date
  signedAt: Date
  signerIp: string
  consentTextVersion: string
}

export type CertificateAuditRow = {
  eventType: string
  actorType: string
  occurredAt: Date
}

export type ComposeCertificateInput = {
  agreementTitle: string
  envelopeId: string
  versionNumber: number
  contentHash: string
  bodyHtml: string | null
  sourcePdfBytes: Buffer | null
  signers: CertificateSignerEvidence[]
  auditTrail: CertificateAuditRow[]
  completedAt: Date
}

function formatDate(date: Date): string {
  return date.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')
}

/**
 * Composes the signed document + Certificate of Completion into one PDF.
 * When a source PDF exists it is merged verbatim (its pages copied as-is);
 * otherwise the sanitized rich-text body is rendered through the
 * constrained typographic subset (see `htmlBlocks.ts`) — never both, and
 * never a re-encoded/rasterized copy of an uploaded PDF, so the merged
 * bytes are byte-identical to what the signer actually saw.
 */
export async function composeCertificatePdf(input: ComposeCertificateInput): Promise<Buffer> {
  const doc = await PDFDocument.create()
  const fonts = await embedFonts(doc)

  if (input.sourcePdfBytes) {
    const source = await PDFDocument.load(input.sourcePdfBytes)
    const copied = await doc.copyPages(source, source.getPageIndices())
    for (const page of copied) doc.addPage(page)
  } else {
    const bodyCursor = new LayoutCursor(doc, fonts)
    bodyCursor.drawHeading([{ text: input.agreementTitle, bold: true, italic: false, link: null }], 1)
    bodyCursor.drawGap(6)
    if (input.bodyHtml) renderBlocks(bodyCursor, parseConstrainedBlocks(input.bodyHtml))
  }

  // Certificate of Completion — always starts on its own fresh page,
  // whichever path produced the content above.
  const cert = new LayoutCursor(doc, fonts)
  cert.drawHeading([{ text: 'Certificate of Completion', bold: true, italic: false, link: null }], 1)
  cert.drawGap(4)
  cert.drawKeyValue('Document:', input.agreementTitle)
  cert.drawKeyValue('Envelope ID:', input.envelopeId)
  cert.drawKeyValue('Document version:', String(input.versionNumber))
  cert.drawKeyValue('Content hash (SHA-256):', input.contentHash)
  cert.drawKeyValue('Completed:', formatDate(input.completedAt))

  cert.drawSectionTitle('Signatures')
  for (const signer of input.signers) {
    cert.drawParagraph([{ text: `${signer.fullName} <${signer.email}>`, bold: true, italic: false, link: null }])
    cert.drawKeyValue('Method:', signer.method === 'typed' ? `Typed — "${signer.typedName ?? ''}"` : 'Drawn')
    cert.drawKeyValue('Consented:', formatDate(signer.consentedAt))
    cert.drawKeyValue('Signed:', formatDate(signer.signedAt))
    cert.drawKeyValue('IP address:', signer.signerIp)
    cert.drawKeyValue('Consent disclosure version:', signer.consentTextVersion)
    if (signer.signatureImageBytes) {
      try {
        const png = await doc.embedPng(signer.signatureImageBytes)
        const scale = Math.min(1, 200 / png.width)
        cert.drawGap(4)
        cert.drawImage(png, png.width * scale, png.height * scale)
      } catch {
        // A corrupt/unreadable signature image never blocks certificate
        // generation — the textual evidence above is already sufficient.
      }
    }
    cert.drawGap(12)
  }

  cert.drawSectionTitle('Audit Trail')
  for (const row of input.auditTrail) {
    cert.drawParagraph([{
      text: `${formatDate(row.occurredAt)} — ${row.eventType} (${row.actorType})`,
      bold: false,
      italic: false,
      link: null,
    }])
  }

  const bytes = await doc.save()
  return Buffer.from(bytes)
}
