export const sorts = ['default', 'new', 'old', 'title'] as const
export type ResourceState = { q: string; tag: string; sort: (typeof sorts)[number]; page: number }
export function readState(url: URL, tags: string[]): ResourceState {
  const params = url.searchParams
  const page = Number(params.get('page'))
  return {
    q: params.get('q') ?? '',
    tag: tags.find((tag) => tag === params.get('tag')) ?? '',
    sort: sorts.find((sort) => sort === params.get('sort')) ?? 'default',
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  }
}
export function writeState(url: URL, { q, tag, sort, page }: ResourceState) {
  const next = new URL(url)
  for (const [key, value] of Object.entries({
    q: q.trim(),
    tag,
    sort: sort === 'default' ? '' : sort,
    page: page > 1 ? String(page) : '',
  })) {
    if (value) next.searchParams.set(key, value)
    else next.searchParams.delete(key)
  }
  return next
}
export const pageSize = 12
export function pageRange(count: number, requested: number) {
  const pages = Math.ceil(count / pageSize)
  const page = Math.max(1, Math.min(pages, requested))
  const start = (page - 1) * pageSize
  return { page, pages, start, end: Math.min(start + pageSize, count) }
}
export function sortArticles<T extends { date: string; title: string }>(
  articles: T[],
  sort: ResourceState['sort'],
) {
  const ordered = [...articles]
  if (sort === 'title') ordered.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
  if (sort === 'new') ordered.sort((a, b) => b.date.localeCompare(a.date))
  if (sort === 'old') ordered.sort((a, b) => a.date.localeCompare(b.date))
  return ordered
}
