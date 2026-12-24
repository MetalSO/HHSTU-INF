import { describe, it, expect } from 'vitest'
import { chapters } from '../../scripts/chapters.mjs'
import { generateHuffman } from '../../src/features/visualization/huffman'
import { readState, writeState, pageRange, sortArticles } from '../../src/features/resources/state'

describe('Markdown records', () => {
  const node = (type: string, value: string) => ({ type, depth: 2, children: [{ type: 'text', value }] })
  it('keeps anchors stable and omits interactive markup from search', () => {
    const frontmatter: Record<string, unknown> = {}
    const file = { data: { astro: { frontmatter } } }
    const children = [
      node('paragraph', '介绍'),
      node('heading', '树 {#tree}'),
      node('paragraph', '::demo{type=“tree”}'),
      node('paragraph', '根'),
    ]
    chapters()({ children }, file)
    expect(frontmatter.searchSections).toEqual([
      { anchor: 'intro', chapter: '', text: '介绍 ' },
      { anchor: 'tree', chapter: '树', text: '根 ' },
    ])
    expect(frontmatter.demos).toEqual([{ chapter: 'tree', type: 'tree' }])
  })
  it('rejects directives outside chapters', () => {
    expect(() =>
      chapters()(
        { children: [node('paragraph', '::demo{type="queue"}')] },
        { data: { astro: { frontmatter: {} } } },
      ),
    ).toThrow(/directive/)
  })
})
describe('resource state', () => {
  it('round trips filters without losing unrelated parameters', () => {
    const url = new URL('https://example.org/resources/ai/?ref=x')
    const state = { q: '实践', tag: 'AI', sort: 'old' as const, page: 2 }
    const next = writeState(url, state)
    expect(next.searchParams.get('ref')).toBe('x')
    expect(readState(next, ['AI'])).toEqual(state)
    expect(url.search).toBe('?ref=x')
  })
  it('discards unknown tags, bad sorts and negative page numbers', () => {
    expect(readState(new URL('https://example.org/?sort=bad&tag=removed&page=-4'), [])).toEqual({
      q: '',
      tag: '',
      sort: 'default',
      page: 1,
    })
  })
  it('clamps the final page and handles an empty collection', () => {
    expect(pageRange(24, 999)).toEqual({ page: 2, pages: 2, start: 12, end: 24 })
    expect(pageRange(0, 1)).toEqual({ page: 1, pages: 0, start: 0, end: 0 })
  })
  it('keeps default ordering intact after a sort', () => {
    const items = [
      { date: '2026-01-02', title: 'B' },
      { date: '2025-01-01', title: 'A' },
    ]
    expect(sortArticles(items, 'old')[0].title).toBe('A')
    expect(sortArticles(items, 'title')[0].title).toBe('A')
    expect(items[0].title).toBe('B')
  })
})
describe('Huffman', () => {
  it('reproduces the worked example', () => {
    const { leaves, wpl } = generateHuffman('2,3,4,7')
    expect(wpl).toBe(30)
    expect(leaves.map((l) => l.code)).toEqual(['0', '10', '110', '111'])
  })
  it.each(['1 1', '3，3，3', '1 2 3 5 8 13', '99,99,99,99,99,99'])(
    'validates prefix codes and path costs for %s',
    (input) => {
      const { leaves, wpl } = generateHuffman(input)
      expect(leaves.reduce((sum, l) => sum + l.weight * l.code.length, 0)).toBe(wpl)
      for (const l of leaves)
        expect(leaves.some((other) => other !== l && other.code.startsWith(l.code))).toBe(false)
    },
  )
  it.each(['0,1', '1,-1', '1,2.5', '100,2', '2', '1 2 3 4 5 6 7'])('rejects %s', (input) => {
    expect(() => generateHuffman(input)).toThrow()
  })
})
