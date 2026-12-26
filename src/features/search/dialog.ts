import { el } from '../../scripts/dom'
import { matches } from './matches'
import { search } from './engine'
const dialog = el<HTMLDialogElement>('dialog')
const input = el<HTMLInputElement>('dialog input')

const results = el('dialog section')
const status = el('dialog .search-status')
const links = [...results.querySelectorAll('a')]
const campusLinks = [...el<HTMLTemplateElement>('#campus-links').content.querySelectorAll('a')]
const base = document.body.dataset.base!
// 摘要围绕正文中实际出现的关键词展开，标题里的词可能不在正文中。
function excerpt(text: string, query: string) {
  const p = document.createElement('small')
  const lower = text.toLowerCase()
  const words = [...new Set(query.split(/\s+/))].sort((a, b) => b.length - a.length)
  const first = Math.min(...words.map(word => lower.indexOf(word)).filter(at => at >= 0))
  const start = Number.isFinite(first) ? Math.max(0, first - 20) : 0
  const end = Math.min(text.length, start + 80)
  if (start) p.append('…')
  let plain = start
  for (let i = start; i < end;) {
    const word = words.find(w => lower.startsWith(w, i) && i + w.length <= end)
    if (!word) {
      i++
      continue
    }
    const mark = document.createElement('mark')
    mark.textContent = text.slice(i, i + word.length)
    p.append(text.slice(plain, i), mark)
    i += word.length
    plain = i
  }
  p.append(text.slice(plain, end), end < text.length ? '…' : '')
  return p
}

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
function refresh() {
  const current = ++version
  clearTimeout(timer)
  const q = input.value.trim().toLowerCase()
  const direct = q ? [...links, ...campusLinks].filter((a) => matches(a.textContent || '', q)) : links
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
