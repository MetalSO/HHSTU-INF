import { el } from '../../scripts/dom'
import { matches, matchesEdition, searchQuery } from './matches'
import { excerpt } from './excerpt'
import { search } from './engine'
import { findPlaces } from '../campus/places'
const dialog = el<HTMLDialogElement>('dialog')
const input = el<HTMLInputElement>('dialog input')

const results = el('dialog section')
const status = el('dialog .search-status')
const links = [...results.querySelectorAll('a')]
const editions = [...el<HTMLTemplateElement>('#edition-links').content.querySelectorAll('a')]
const campusLinks = [...el<HTMLTemplateElement>('#campus-links').content.querySelectorAll('a')]
const base = document.body.dataset.base!

function open() {
  dialog.showModal()
  input.focus()
  input.select()
  if (results.getAttribute('aria-busy') === 'true') refresh()
}
results.onclick = (event) => {
  if (event.target instanceof Element && event.target.closest('a')) dialog.close()
}
dialog.addEventListener('keydown', (event) => {
  if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
  // 搜索框原生的 Esc 只会清空文字。关闭弹窗并保留查询，方便下次接着查。
  if (event.key === 'Escape') {
    event.preventDefault()
    dialog.close()
    return
  }
  if (event.key === 'Enter' && event.target === input) {
    results.querySelector('a')?.click()
    return
  }
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
  const items = [input, ...results.querySelectorAll('a')]
  const current = items.findIndex((item) => item === event.target)
  if (current < 0) return
  event.preventDefault()
  const step = event.key === 'ArrowDown' ? 1 : -1
  items[(current + step + items.length) % items.length].focus()
})
for (const trigger of document.querySelectorAll<HTMLElement>('#search, [data-open-search]')) {
  trigger.hidden = false
  trigger.onclick = open
}
el('[data-close-search]').onclick = () => dialog.close()
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() !== 'k')
    return
  if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]'))
    return
  e.preventDefault()
  open()
})

let version = 0
let timer: number
// 关闭弹窗后停止后续批次，重新打开时仅恢复未完成的查询。
dialog.addEventListener('close', () => {
  if (dialog.open) return
  clearTimeout(timer)
  version++
})
input.oninput = refresh
// 在本地同步匹配，全文索引离线时也能直接打开地点。
function placeLinks(q: string) {
  return findPlaces(q).map(({ id, label, name, note }) => {
    const link = document.createElement('a')
    link.href = base + 'campus/#' + id
    link.textContent = label + ' / ' + name
    if (note) {
      const detail = document.createElement('small')
      detail.textContent = note
      link.append(detail)
    }
    return link
  })
}
function refresh() {
  const current = ++version
  clearTimeout(timer)
  const q = searchQuery(input.value)
  const direct = q ? [
    ...editions.filter(a => matchesEdition(a.dataset.parent!, a.dataset.edition!, q)),
    ...placeLinks(q),
    ...[...links, ...campusLinks].filter(a => matches(a.textContent || '', q)),
  ] : links
  results.setAttribute('aria-busy', String(!!q))
  status.textContent = q ? '正在搜索全文…' : ''
  results.replaceChildren(...direct)
  results.scrollTop = 0
  if (!q) return
  timer = window.setTimeout(async () => {
    const stale = () => current !== version || !dialog.open
    const result = await search(q, stale, new Set(direct.map((a) => a.getAttribute('href'))))
    if (!result || stale()) return
    const { hits, warning } = result
    results.setAttribute('aria-busy', 'false')
    for (const h of hits.slice(0, 30)) {
      const a = document.createElement('a')
      a.href = base + h.path + '#' + h.anchor
      a.textContent = h.title + (h.chapter ? ' / ' + h.chapter : '')
      if (h.text) a.append(excerpt(h.text, q))
      results.append(a)
    }
    const count = direct.length + Math.min(30, hits.length)
    status.textContent = `显示 ${count} 条结果`
    if (hits.length > 30) results.append('仅显示前 30 条全文结果，请缩小搜索范围。')
    if (warning) {
      const notice = document.createElement('p')
      notice.setAttribute('role', 'alert')
      notice.textContent = warning
      results.prepend(notice)
    }
    if (!results.childElementCount && !warning) {
      const message = document.createElement('p')
      message.className = 'empty'
      const cat = new Image(56, 56)
      cat.alt = ''
      cat.src = base + 'cat-small.webp'
      message.append(cat, '没有匹配的资源。试试更短的关键词。')
      results.append(message)
    }
  }, 120)
}
