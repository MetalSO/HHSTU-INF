import { tokens } from '../../lib/tokens.mjs'
const base = document.body.dataset.base!
export type Hit = Record<'path' | 'title' | 'chapter' | 'anchor' | 'category' | 'tags' | 'text', string>
type Result = { data: () => Promise<{ meta: Hit }> }
export function matches(text: string, q: string) {
  return q.split(/\s+/).every((w) => text.toLowerCase().includes(w))
}

export async function search(q: string, stale: () => boolean, direct?: Set<string | null>) {
  const hits: Hit[] = []
  let failed = false
  function relevant(h: Hit) {
    if (!h.chapter) return !direct?.has(base + h.path)
    return (
      !matches([h.title, h.category, h.tags].join(' '), q) ||
      q.split(/\s+/).some((word) => matches(h.chapter + ' ' + h.text, word))
    )
  }
  const terms = tokens(q)
  if (terms) {
    let timer: number
    let expired = false
    const deadline = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => {
        expired = true
        reject(Error('Search timeout'))
      }, 4000)
    })
    const bounded = <T>(work: Promise<T>) => Promise.race([work, deadline])
    try {
      const path = base + 'pagefind/pagefind.js'
      const api = await bounded(import(/* @vite-ignore */ path))
      if (stale()) return
      const { results }: { results: Result[] } = await bounded(api.search(terms))
      // The resource grid needs every matching article. The dialog needs only 30 plus one.
      for (let i = 0; i < results.length; i += 6) {
        if (stale()) return
        const batch = await Promise.allSettled(
          results.slice(i, i + 6).map(async (r) => {
            const h = (await bounded(r.data())).meta
            if (!h || typeof h.text !== 'string') throw Error('Missing search metadata')
            return h
          }),
        )
        for (const item of batch) {
          if (item.status === 'rejected') {
            failed = true
            continue
          }
          const h = item.value
          if (
            matches([h.title, h.category, h.tags, h.chapter, h.text].join(' '), q) &&
            (!direct || relevant(h))
          )
            hits.push(h)
        }
        if (expired || (direct && hits.length > 30)) break
      }
    } catch {
      failed = true
    } finally {
      clearTimeout(timer!)
    }
  }

  const warning = failed ? (hits.length ? '部分全文结果加载失败' : '全文索引不可用') : ''
  return { hits, warning }
}
