import { expect, it } from 'vitest'
import { filterResources } from '../../src/features/resources/filter'

const article = {
  id: 'a',
  title: 'Trees',
  date: '2025-01-01',
  tags: ['算法'],
  path: 'read/a/',
  search: '结构',
}
const file = { id: 'b', title: 'Notes', date: '', tags: [], path: 'notes.pdf', search: 'PDF' }
const state = { q: 'needle', tag: '', sort: 'default' as const, page: 1 }
const hit = { path: article.path, chapter: '树', anchor: 'tree' }

it('selects the first matching chapter and prefers an article hit in either order', () => {
  const run = (hits: (typeof hit)[]) => filterResources([article, file], state, hits)
  expect(run([hit, { ...hit, anchor: 'next' }]).anchors.get(article.path)).toBe('#tree')
  const intro = { ...hit, chapter: '', anchor: 'intro' }
  for (const hits of [
    [hit, intro],
    [intro, hit],
  ])
    expect(run(hits).anchors.get(article.path)).toBe('')
  expect(run([]).count).toBe(0)
})
it('combines metadata and tags, clamping pages after filtering', () => {
  const result = filterResources(
    [article, file],
    { ...state, q: 'TREES 结构', tag: '算法', page: 4 },
    [],
  )
  expect(result.page).toBe(1)
  expect([...result.visible]).toEqual(['a'])
  expect(filterResources([article, file], { ...state, q: 'pdf' }, []).visible).toEqual(new Set(['b']))
  expect(filterResources([article], { ...state, tag: '其他' }, [hit]).count).toBe(0)
})
