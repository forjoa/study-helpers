import { describe, expect, it } from 'vitest'
import { loadMarkdown, saveMarkdown } from './preview-store'

const memory = () => {
  const map = new Map<string, string>()
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) }
}

describe('preview store', () => {
  it('round-trips the markdown by id', () => {
    const storage = memory()
    saveMarkdown('a', '# Notes', storage)
    expect(loadMarkdown('a', storage)).toBe('# Notes')
    expect(loadMarkdown('b', storage)).toBeNull()
  })

  it('keeps an empty conversion (distinct from missing)', () => {
    const storage = memory()
    saveMarkdown('empty', '', storage)
    expect(loadMarkdown('empty', storage)).toBe('')
  })

  it('never throws when storage is unavailable', () => {
    const broken = {
      getItem: () => { throw new Error('disabled') },
      setItem: () => { throw new DOMException('full', 'QuotaExceededError') },
    }
    expect(() => saveMarkdown('a', 'x', broken)).not.toThrow()
    expect(loadMarkdown('a', broken)).toBeNull()
  })
})
