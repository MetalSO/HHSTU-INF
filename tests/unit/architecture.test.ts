import { describe, it, expect } from 'vitest'
import { focusLayout } from '../../src/features/visualization/focus'
import { indexedLayout } from '../../src/features/visualization/indexed'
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
  // 资料的图解直接跟着小节移动，索引中保留知识点，过滤代码围栏和绘图参数。
  it('shares the course player and the readable fallback with Markdown lessons', () => {
    const frontmatter: Record<string, unknown> = {}
    const data = { astro: { frontmatter } }
    const lesson = { type: 'code', lang: 'lesson', meta: 'rules facts', value: '验收\n目标 | 写月报 | 给投资人看。\n证据 | 当月表 | 核对数据。' }
    chapters()({ children: [node('heading', '说明 {#brief}'), lesson] }, { data })
    expect(frontmatter.demos).toMatchObject([{ chapter: 'brief', type: 'derive',
      derivation: { id: 'rules', format: 'facts', title: '验收', frames: [
        ['目标','写月报','给投资人看。'],['证据','当月表','核对数据。'],
      ] },
    }])
    expect(lesson).toMatchObject({ data: { hName: 'div' }, children: [
      { type: 'paragraph' }, { type: 'list', ordered: false },
    ] })
    expect(JSON.stringify(frontmatter.searchSections)).toContain('证据　当月表。核对数据。')
    expect(JSON.stringify(frontmatter.searchSections)).not.toContain('rules facts')
  })
  it('rejects incomplete frames and duplicate lesson identifiers', () => {
    const data = { astro: { frontmatter: {} } }
    const entry = () => node('heading', '输入 {#source}')
    const demo = () => ({ type: 'code', lang: 'lesson', meta: 'rules facts', value: '标题\n甲|一|说明\n乙|二|说明' })
    expect(() => chapters()({ children: [entry(), { ...demo(), value: '标题\n甲|一' }] }, { data })).toThrow(/three fields/)
    expect(() => chapters()({ children: [entry(), demo(), demo()] }, { data })).toThrow(/Duplicate lesson/)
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

// 剩余范围不可定位时在构建阶段报错，避免悄悄把下标从零开始重排。
it('按原下标定位缩小后的查找区间', () => {
  const layout = indexedLayout([['1 2 *3 4 5'], ['*4 5'], ['*5']], 0)
  expect(layout.columns[1]).toEqual(layout.columns[0].slice(3))
  expect(layout.columns[2][0]).toEqual(layout.cells[4].x)
  expect(() => indexedLayout([['1 2 3'], ['1 3']], 1)).toThrow(/唯一定位/)
})

// 选区按数据部分计数，最后一格可以选，表头和越界列不能混入。
it('拒绝超出示例表的范围和缺少的选框', () => {
  const rows = [['编号','分数'],['01','82'],['02','90']]
  expect(focusLayout({ rows, areas: [[2,2,1,1]] },1).regions[0].x).toBe(182)
  expect(() => focusLayout({ rows, areas: [[1,2,1,2]] },1)).toThrow(/超出/)
  expect(() => focusLayout({ rows, areas: [[1,1,1,1]] },2)).toThrow(/数量/)
})
