import { el } from '../../scripts/dom'
import { get, list } from '../../scripts/storage'
import { legacyKey, chapterId, clearHistory, recentIds, bookmarks } from './storage'

type Entry = {
  id: string
  legacy?: string
  legacyChapters: string[]
  title: string
  url: string
  chapters: { slug: string; text: string }[]
}
const saved = el('.saved')
const recent = el('.recent')
async function loadLibrary() {
  const response = await fetch(document.body.dataset.base + 'library.json')
  if (!response.ok) throw Error('Reading catalogue unavailable')
  const library: Entry[] = await response.json()

  const published = new Set(library.map((entry) => entry.id))

  function link(entry: Entry, slug: string) {
    const chapter = entry.chapters.find((c) => c.slug === slug)
    const a = document.createElement('a')
    a.href = entry.url + (chapter ? '#' + chapter.slug : '')
    a.textContent = entry.title + (chapter ? ' / ' + chapter.text : '')
    return a
  }

  function refresh() {
    const marks = library.flatMap((entry) => {
      const old = entry.legacy ? list(legacyKey(entry.legacy) + ':marks') : []
      const ids = bookmarks(
        'reader:' + entry.id + ':marks',
        entry.chapters.map((c) => c.slug),
        old.map((id) => chapterId(id, entry.legacyChapters)),
      )
      return entry.chapters.filter((c) => ids.has(c.slug)).map((c) => link(entry, c.slug))
    })
    saved.querySelector('div')!.replaceChildren(...marks)
    saved.hidden = !marks.length
    const history = recentIds(published).flatMap((id) => {
      const entry = library.find((p) => p.id === id)
      if (!entry) return []
      const last = get('reader:' + id) || (entry.legacy ? get(legacyKey(entry.legacy)) : '')
      return [link(entry, chapterId(last, entry.legacyChapters))]
    })
    recent.querySelector('div')!.replaceChildren(...history)
    recent.hidden = !history.length
  }

  el('#clear-history').onclick = () => {
    if (clearHistory()) refresh()
    else el('#clear-history').textContent = '无法清除，请检查浏览器存储权限'
  }
  addEventListener('pageshow', refresh)
  addEventListener('storage', refresh)
  refresh()
}
loadLibrary().catch(() => {
  recent.hidden = false
  recent.querySelector('div')!.textContent = '阅读记录暂时无法加载，请刷新重试。'
  el('#clear-history').hidden = true
})
