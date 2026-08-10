/**
 * Reduces the module's sanitized rich-text HTML (see
 * `sanitizeRichTextHtml` / `RICH_TEXT_ALLOWED_TAGS`) to the "constrained
 * typographic subset" the PDF composer actually renders: headings,
 * paragraphs, list items, and inline bold/italic/link runs. Anything
 * outside that subset (tables, images, custom styling) is dropped to its
 * text content rather than reproduced — a documented Phase 4 limitation
 * (spec "Known limitation entering this phase"), not a bug: the evidence
 * (content hash, consent, audit trail) covers the sanitized source HTML,
 * not this rendering.
 *
 * Deliberately hand-rolled instead of pulling in a full HTML/DOM parser:
 * the input is already tag-constrained by the sanitizer, so a linear
 * block/inline scanner is sufficient and keeps this module dependency-free
 * besides `pdf-lib` itself.
 */

export type InlineRun = {
  text: string
  bold: boolean
  italic: boolean
  link: string | null
}

export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; runs: InlineRun[] }
  | { kind: 'paragraph'; runs: InlineRun[] }
  | { kind: 'listItem'; ordered: boolean; index: number; runs: InlineRun[] }
  | { kind: 'rule' }

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, ' ')
}

/** Splits one block's inner HTML into bold/italic/link-aware inline runs. */
function parseInlineRuns(innerHtml: string): InlineRun[] {
  const runs: InlineRun[] = []
  const tokenRe = /<(strong|b|em|i)\b[^>]*>([\s\S]*?)<\/\1\s*>|<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a\s*>|<br\s*\/?>|([^<]+)/gi
  let match: RegExpExecArray | null
  while ((match = tokenRe.exec(innerHtml))) {
    const [, boldItalicTag, boldItalicInner, linkHref, linkInner, plainText] = match
    if (boldItalicTag) {
      const bold = /^(strong|b)$/i.test(boldItalicTag)
      const text = decodeEntities(stripTags(boldItalicInner)).trim()
      if (text) runs.push({ text, bold, italic: !bold, link: null })
    } else if (linkHref !== undefined) {
      const text = decodeEntities(stripTags(linkInner)).trim()
      if (text) runs.push({ text, bold: false, italic: false, link: linkHref })
    } else if (plainText) {
      const text = decodeEntities(plainText)
      if (text.trim()) runs.push({ text, bold: false, italic: false, link: null })
    }
  }
  return runs
}

function parseListItems(listHtml: string, ordered: boolean): Block[] {
  const items: Block[] = []
  const itemRe = /<li\b[^>]*>([\s\S]*?)<\/li\s*>/gi
  let match: RegExpExecArray | null
  let index = 1
  while ((match = itemRe.exec(listHtml))) {
    const runs = parseInlineRuns(match[1])
    if (runs.length) items.push({ kind: 'listItem', ordered, index, runs })
    index += 1
  }
  return items
}

/**
 * Top-level block scanner. Lists (`ul`/`ol`) are unwrapped into individual
 * `listItem` blocks up front, replaced in place with a positional
 * placeholder, so the remaining scan only deals with
 * heading/paragraph/hr/blockquote tags while preserving document order.
 */
export function parseConstrainedBlocks(sanitizedHtml: string): Block[] {
  const listItemBlocks: Block[] = []
  const withPlaceholders = sanitizedHtml.replace(
    /<(ul|ol)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi,
    (_all, listTag: string, inner: string) => {
      const ordered = listTag.toLowerCase() === 'ol'
      const items = parseListItems(inner, ordered)
      const placeholder = items.map((_, i) => ` LIST_ITEM_${listItemBlocks.length + i} `).join('')
      listItemBlocks.push(...items)
      return placeholder
    },
  )

  const blocks: Block[] = []
  const combinedRe = / LIST_ITEM_(\d+) |<(h[1-6]|p|blockquote)\b[^>]*>([\s\S]*?)<\/\2\s*>|<hr\s*\/?>/gi
  let match: RegExpExecArray | null
  let cursor = 0

  // Text sitting outside any recognized block tag (e.g. a single-paragraph
  // rich-text body some editors emit as bare text with no wrapping <p>)
  // would otherwise be silently skipped by a match-only scan — treat it as
  // an implicit paragraph instead of dropping it.
  const flushGap = (end: number) => {
    const gap = withPlaceholders.slice(cursor, end)
    if (!/LIST_ITEM_\d+/.test(gap)) {
      const runs = parseInlineRuns(gap)
      if (runs.length) blocks.push({ kind: 'paragraph', runs })
    }
  }

  while ((match = combinedRe.exec(withPlaceholders))) {
    flushGap(match.index)
    if (match[1] !== undefined) {
      blocks.push(listItemBlocks[Number(match[1])])
    } else if (match[2]) {
      const tag = match[2].toLowerCase()
      const runs = parseInlineRuns(match[3] ?? '')
      if (runs.length) {
        if (tag === 'blockquote' || tag === 'p') blocks.push({ kind: 'paragraph', runs })
        else blocks.push({ kind: 'heading', level: Number(tag[1]) as 1 | 2 | 3 | 4 | 5 | 6, runs })
      }
    } else {
      blocks.push({ kind: 'rule' })
    }
    cursor = match.index + match[0].length
  }
  flushGap(withPlaceholders.length)

  return blocks
}
