import { el } from '../../scripts/dom'
import { get, list } from '../../scripts/storage'
import { legacyKey, chapterId, clearHistory, recentIds, bookmarks } from './storage'

import type { LibraryEntry } from '../../lib/markdown'
const personal = el('.personal')
const resume = el<HTMLAnchorElement>('.continue-reading')
const courseId = el('.shelf').dataset.courseId
const saved = el('.saved')
const recent = el('.recent')
async function loadLibrary() {
  const response = await fetch(document.body.dataset.base + 'library.json')
  if (!response.ok) throw Error('Reading catalogue unavailable')
  const catalogue: LibraryEntry[] = await response.json()

  // 按当前课程展示书签和续读，仍以全站目录校验历史记录，避免误删其他课程。
  const published = new Set(catalogue.map((entry) => entry.id))
  const library = catalogue.filter((entry) => !courseId || entry.courseId === courseId)

  function link(entry: LibraryEntry, slug: string) {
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
    resume.hidden = true
    const history = recentIds(published).flatMap((id) => {
      const entry = library.find((p) => p.id === id)
      if (!entry) return []
      const last = get('reader:' + id) || (entry.legacy ? get(legacyKey(entry.legacy)) : '')
      const slug = chapterId(last, entry.legacyChapters)
      const row = link(entry, slug)
      if (resume.hidden) {
        const chapter = entry.chapters.find((c) => c.slug === slug && slug !== 'intro')
        resume.href = row.href
        resume.querySelector('small')!.textContent = '上次读到 · ' + entry.category
        resume.querySelector('strong')!.textContent = chapter?.text ?? entry.title
        resume.hidden = false
      }
      return [row]
    })
    recent.querySelector('div')!.replaceChildren(...history)
    recent.hidden = !history.length
    personal.hidden = saved.hidden && recent.hidden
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
  personal.hidden = recent.hidden = false
  recent.querySelector('div')!.textContent = '阅读记录暂时无法加载，请刷新重试。'
  el('#clear-history').hidden = true
})
