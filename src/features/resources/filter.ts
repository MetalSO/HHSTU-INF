import { matches, matchesEdition, searchQuery } from '../search/matches'
import type { Hit } from '../search/engine'
import { pageRange, sortArticles, type ResourceState } from './state'

export type Resource = {
  id: string
  path: string
  title: string
  tags: string[]
  date: string
  search: string
  editions?: { key: string; text: string }[]
}

export function filterResources(
  items: Resource[],
  state: ResourceState,
  hits: Pick<Hit, 'path' | 'chapter' | 'anchor'>[],
) {
  const anchors = new Map<string, string>()
  for (const hit of hits) {
    if (!anchors.has(hit.path) || !hit.chapter)
      anchors.set(hit.path, hit.chapter ? '#' + hit.anchor : '')
  }
  const q = searchQuery(state.q)
  const editions = new Map<string, Set<string>>()
  const articles = sortArticles(
    items.filter((item) => item.date),
    state.sort,
  )
  const sorted = [...articles, ...items.filter((item) => !item.date)]
  const filtered = sorted.filter(item => {
    if (state.tag && !item.tags.includes(state.tag)) return false
    const parent = [item.title, item.search, ...item.tags].join(' ')
    const matched = item.editions?.filter(pdf => matchesEdition(parent, pdf.text, q))
    if (matched?.length) editions.set(item.id, new Set(matched.map(pdf => pdf.key)))
    return !!matched?.length || anchors.has(item.path) || matches(parent, q)
  })
  const range = pageRange(filtered.length, state.page)
  const visible = new Set(filtered.slice(range.start, range.end).map((item) => item.id))
  return { ...range, count: filtered.length, articles, visible, anchors, editions }
}
