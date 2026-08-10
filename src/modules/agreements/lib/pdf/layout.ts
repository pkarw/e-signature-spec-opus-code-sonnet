import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb } from 'pdf-lib'
import type { Block, InlineRun } from './htmlBlocks'

const PAGE_WIDTH = 612 // US Letter, points
const PAGE_HEIGHT = 792
const MARGIN = 54
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2

const BODY_SIZE = 11
const LINE_HEIGHT = 15
const LINK_COLOR = rgb(0.22, 0.35, 0.85)
const TEXT_COLOR = rgb(0.07, 0.07, 0.09)
const MUTED_COLOR = rgb(0.4, 0.4, 0.45)

export type Fonts = {
  regular: PDFFont
  bold: PDFFont
  italic: PDFFont
  boldItalic: PDFFont
}

export async function embedFonts(doc: PDFDocument): Promise<Fonts> {
  return {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    boldItalic: await doc.embedFont(StandardFonts.HelveticaBoldOblique),
  }
}

/**
 * Simple top-down text layout cursor over a growing set of pages — the
 * "constrained typographic subset" renderer has no need for the general
 * pagination/flow-object machinery a real layout engine would carry.
 */
export class LayoutCursor {
  private page: PDFPage
  private y: number

  constructor(private doc: PDFDocument, private fonts: Fonts) {
    this.page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
    this.y = PAGE_HEIGHT - MARGIN
  }

  private ensureSpace(height: number) {
    if (this.y - height < MARGIN) {
      this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
      this.y = PAGE_HEIGHT - MARGIN
    }
  }

  private fontFor(bold: boolean, italic: boolean): PDFFont {
    if (bold && italic) return this.fonts.boldItalic
    if (bold) return this.fonts.bold
    if (italic) return this.fonts.italic
    return this.fonts.regular
  }

  drawGap(height: number) {
    this.ensureSpace(height)
    this.y -= height
  }

  drawRule() {
    this.ensureSpace(LINE_HEIGHT)
    this.page.drawLine({
      start: { x: MARGIN, y: this.y - 4 },
      end: { x: PAGE_WIDTH - MARGIN, y: this.y - 4 },
      thickness: 0.75,
      color: MUTED_COLOR,
    })
    this.y -= LINE_HEIGHT
  }

  drawHeading(runs: InlineRun[], level: 1 | 2 | 3 | 4 | 5 | 6) {
    const size = Math.max(13, 20 - (level - 1) * 2)
    this.drawWrappedRuns(runs, { size, lineHeight: size + 6, bold: true, indent: 0 })
    this.drawGap(4)
  }

  drawParagraph(runs: InlineRun[]) {
    this.drawWrappedRuns(runs, { size: BODY_SIZE, lineHeight: LINE_HEIGHT, bold: false, indent: 0 })
    this.drawGap(6)
  }

  drawListItem(runs: InlineRun[], ordered: boolean, index: number) {
    const marker = ordered ? `${index}.` : '•'
    this.drawWrappedRuns(runs, { size: BODY_SIZE, lineHeight: LINE_HEIGHT, bold: false, indent: 18, marker })
    this.drawGap(2)
  }

  /** Word-by-word wrap so mixed bold/italic/link runs can share one line. */
  private drawWrappedRuns(
    runs: InlineRun[],
    opts: { size: number; lineHeight: number; bold: boolean; indent: number; marker?: string },
  ) {
    type Word = { text: string; bold: boolean; italic: boolean; link: string | null }
    const words: Word[] = []
    for (const run of runs) {
      for (const part of run.text.split(/\s+/).filter(Boolean)) {
        words.push({ text: part, bold: run.bold || opts.bold, italic: run.italic, link: run.link })
      }
    }
    if (!words.length) return

    const startX = MARGIN + opts.indent
    const maxWidth = CONTENT_WIDTH - opts.indent
    const spaceWidth = this.fonts.regular.widthOfTextAtSize(' ', opts.size)

    this.ensureSpace(opts.lineHeight)
    let x = startX
    if (opts.marker) {
      this.page.drawText(opts.marker, { x: MARGIN, y: this.y - opts.size, size: opts.size, font: this.fonts.regular, color: TEXT_COLOR })
    }

    for (const word of words) {
      const font = this.fontFor(word.bold, word.italic)
      const width = font.widthOfTextAtSize(word.text, opts.size)
      if (x + width > MARGIN + maxWidth && x > startX) {
        this.y -= opts.lineHeight
        this.ensureSpace(opts.lineHeight)
        x = startX
      }
      this.page.drawText(word.text, {
        x,
        y: this.y - opts.size,
        size: opts.size,
        font,
        color: word.link ? LINK_COLOR : TEXT_COLOR,
      })
      if (word.link) {
        this.page.drawLine({
          start: { x, y: this.y - opts.size - 1 },
          end: { x: x + width, y: this.y - opts.size - 1 },
          thickness: 0.5,
          color: LINK_COLOR,
        })
      }
      x += width + spaceWidth
    }
    this.y -= opts.lineHeight
  }

  drawKeyValue(label: string, value: string) {
    this.ensureSpace(LINE_HEIGHT)
    this.page.drawText(label, { x: MARGIN, y: this.y - BODY_SIZE, size: BODY_SIZE, font: this.fonts.bold, color: TEXT_COLOR })
    const labelWidth = this.fonts.bold.widthOfTextAtSize(label, BODY_SIZE)
    this.page.drawText(value, {
      x: MARGIN + labelWidth + 6,
      y: this.y - BODY_SIZE,
      size: BODY_SIZE,
      font: this.fonts.regular,
      color: TEXT_COLOR,
      maxWidth: CONTENT_WIDTH - labelWidth - 6,
    })
    this.y -= LINE_HEIGHT
  }

  drawImage(image: PDFImage, width: number, height: number) {
    this.ensureSpace(height)
    this.page.drawImage(image, { x: MARGIN, y: this.y - height, width, height })
    this.y -= height
  }

  drawSectionTitle(text: string) {
    this.drawGap(10)
    this.ensureSpace(LINE_HEIGHT + 4)
    this.page.drawText(text, { x: MARGIN, y: this.y - 14, size: 14, font: this.fonts.bold, color: TEXT_COLOR })
    this.y -= 14 + 6
    this.drawRule()
  }

  newPage() {
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
    this.y = PAGE_HEIGHT - MARGIN
  }
}

export function renderBlocks(cursor: LayoutCursor, blocks: Block[]) {
  for (const block of blocks) {
    if (block.kind === 'heading') cursor.drawHeading(block.runs, block.level)
    else if (block.kind === 'paragraph') cursor.drawParagraph(block.runs)
    else if (block.kind === 'listItem') cursor.drawListItem(block.runs, block.ordered, block.index)
    else cursor.drawRule()
  }
}

export const PAGE_DIMENSIONS = { width: PAGE_WIDTH, height: PAGE_HEIGHT, margin: MARGIN }
