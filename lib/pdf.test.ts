import { describe, expect, it } from 'vitest'
import type { Page } from 'pdf2json'
import { pageToMarkdown } from './pdf'

/** A pdf2json page from [y, text, fontSize] runs (texts arrive URL-encoded) */
const page = (runs: [number, string, number][]) =>
  ({ Texts: runs.map(([y, text, size]) => ({ x: 0, y, R: [{ T: encodeURIComponent(text), TS: [0, size, 0, 0] }] })) }) as unknown as Page

describe('pageToMarkdown', () => {
  it('detects a title and a subtitle by font size', () => {
    const markdown = pageToMarkdown(
      page([
        [1, 'Cell biology', 24],
        [2, 'Unit 3', 14],
        [3, 'Cells are the basic unit of life.', 12],
        [4, 'They divide by mitosis.', 12],
        [5, 'Or by meiosis.', 12],
      ]),
    )
    expect(markdown).toBe(
      '# Cell biology\n\n### Unit 3\n\nCells are the basic unit of life.\n\nThey divide by mitosis.\n\nOr by meiosis.',
    )
  })

  it('joins runs on the same line and decodes the text', () => {
    expect(pageToMarkdown(page([[2.04, '50% off', 12], [2.01, 'today', 12]]))).toBe('50% off today')
  })

  it('orders lines top to bottom and keeps plain pages as paragraphs', () => {
    expect(pageToMarkdown(page([[5, 'second', 12], [1, 'first', 12]]))).toBe('first\n\nsecond')
  })

  it('returns an empty string for an empty page', () => {
    expect(pageToMarkdown(page([]))).toBe('')
  })
})
