import { describe, it, expect } from '@jest/globals'
import { parseConstrainedBlocks } from '../htmlBlocks'

describe('parseConstrainedBlocks', () => {
  it('parses a heading and a paragraph in order', () => {
    const blocks = parseConstrainedBlocks('<h1>Title</h1><p>Body text.</p>')
    expect(blocks).toEqual([
      { kind: 'heading', level: 1, runs: [{ text: 'Title', bold: false, italic: false, link: null }] },
      { kind: 'paragraph', runs: [{ text: 'Body text.', bold: false, italic: false, link: null }] },
    ])
  })

  it('marks bold and italic inline runs', () => {
    const blocks = parseConstrainedBlocks('<p>Plain <strong>bold</strong> and <em>italic</em>.</p>')
    expect(blocks).toHaveLength(1)
    const runs = blocks[0].kind === 'paragraph' ? blocks[0].runs : []
    expect(runs.find((r) => r.text === 'bold')).toMatchObject({ bold: true, italic: false })
    expect(runs.find((r) => r.text === 'italic')).toMatchObject({ bold: false, italic: true })
  })

  it('captures link href on anchor runs', () => {
    const blocks = parseConstrainedBlocks('<p>See <a href="https://example.com">this page</a>.</p>')
    const runs = blocks[0].kind === 'paragraph' ? blocks[0].runs : []
    const linkRun = runs.find((r) => r.link !== null)
    expect(linkRun).toMatchObject({ text: 'this page', link: 'https://example.com' })
  })

  it('unwraps ordered and unordered list items with correct indices', () => {
    const blocks = parseConstrainedBlocks('<ol><li>First</li><li>Second</li></ol><ul><li>Bullet</li></ul>')
    expect(blocks).toEqual([
      { kind: 'listItem', ordered: true, index: 1, runs: [{ text: 'First', bold: false, italic: false, link: null }] },
      { kind: 'listItem', ordered: true, index: 2, runs: [{ text: 'Second', bold: false, italic: false, link: null }] },
      { kind: 'listItem', ordered: false, index: 1, runs: [{ text: 'Bullet', bold: false, italic: false, link: null }] },
    ])
  })

  it('preserves document order when lists are interleaved with paragraphs', () => {
    const blocks = parseConstrainedBlocks('<p>Intro</p><ul><li>One</li></ul><p>Outro</p>')
    expect(blocks.map((b) => b.kind)).toEqual(['paragraph', 'listItem', 'paragraph'])
  })

  it('renders a horizontal rule as a rule block', () => {
    const blocks = parseConstrainedBlocks('<p>Before</p><hr><p>After</p>')
    expect(blocks.map((b) => b.kind)).toEqual(['paragraph', 'rule', 'paragraph'])
  })

  it('drops empty blocks rather than emitting blank runs', () => {
    const blocks = parseConstrainedBlocks('<p></p><p>Real content</p>')
    expect(blocks).toHaveLength(1)
  })

  it('decodes HTML entities in text content', () => {
    const blocks = parseConstrainedBlocks('<p>Terms &amp; Conditions</p>')
    const runs = blocks[0].kind === 'paragraph' ? blocks[0].runs : []
    expect(runs.map((r) => r.text).join(' ')).toContain('Terms & Conditions')
  })

  // Regression: a RichEditor body saved as bare text with no <p> wrapper at
  // all (confirmed live — a single-line agreement body stored exactly this
  // way in `agreement_versions.body_html`) was silently dropped entirely,
  // because the block scanner only emitted blocks for text INSIDE a
  // matched tag and skipped everything between/outside matches.
  it('treats unwrapped text with no block tag as an implicit paragraph', () => {
    const blocks = parseConstrainedBlocks('This is a plain body with no wrapping tag at all.')
    expect(blocks).toEqual([
      { kind: 'paragraph', runs: [{ text: 'This is a plain body with no wrapping tag at all.', bold: false, italic: false, link: null }] },
    ])
  })

  it('treats unwrapped text before/after a real block tag as implicit paragraphs too', () => {
    const blocks = parseConstrainedBlocks('Leading text <h1>Heading</h1> trailing text')
    expect(blocks.map((b) => b.kind)).toEqual(['paragraph', 'heading', 'paragraph'])
  })
})
