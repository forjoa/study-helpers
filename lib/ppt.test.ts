import { describe, expect, it } from 'vitest'
import { extractSlideNumber, pptxFilesToMarkdown } from './ppt'

const slide = (title: string, body: string, bodyName = 'Content 2') => `<?xml version="1.0" encoding="UTF-8"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree>
<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>${title}</a:t></a:r></a:p></p:txBody></p:sp>
<p:sp><p:nvSpPr><p:cNvPr id="3" name="${bodyName}"/><p:cNvSpPr/><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>${body}</a:t></a:r></a:p></p:txBody></p:sp>
</p:spTree></p:cSld></p:sld>`

const files = (entries: Record<string, string>) =>
  Object.fromEntries(Object.entries(entries).map(([name, text]) => [name, { asText: () => text }]))

describe('extractSlideNumber', () => {
  it('reads the number and ignores relationship files', () => {
    expect(extractSlideNumber('ppt/slides/slide12.xml')).toBe(12)
    expect(extractSlideNumber('ppt/slides/_rels/slide1.xml.rels')).toBe(0)
  })
})

describe('pptxFilesToMarkdown', () => {
  it('matches the production output, in numeric slide order', () => {
    const markdown = pptxFilesToMarkdown(
      files({
        'ppt/slides/slide10.xml': slide('Summary', 'Ten comes after two'),
        'ppt/slides/slide2.xml': slide('Calvin cycle', 'Fixes CO2 into sugar'),
        'ppt/slides/_rels/slide1.xml.rels': '<Relationships/>',
        'ppt/slides/slide1.xml': slide('Photosynthesis', 'Light becomes chemical energy'),
        'ppt/presentation.xml': '<p:presentation/>',
      }),
    )
    expect(markdown).toBe(
      '### Diapositiva 1\n\n# Photosynthesis \n\nLight becomes chemical energy\n\n\n' +
        '### Diapositiva 2\n\n# Calvin cycle \n\nFixes CO2 into sugar\n\n\n' +
        '### Diapositiva 10\n\n# Summary \n\nTen comes after two\n\n\n',
    )
  })

  it('turns a shape named "Subtítulo" into a heading', () => {
    const markdown = pptxFilesToMarkdown(files({ 'ppt/slides/slide1.xml': slide('Tema 1', 'Introducción', 'Subtítulo 2') }))
    expect(markdown).toContain('### Introducción\n\n')
  })

  it('returns nothing for a file without slides', () => {
    expect(pptxFilesToMarkdown(files({ 'ppt/presentation.xml': '<p:presentation/>' }))).toBe('')
  })
})
