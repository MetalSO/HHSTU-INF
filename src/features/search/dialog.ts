import { el } from '../../scripts/dom'
import { matches } from './matches'
import { search } from './engine'
const dialog = el<HTMLDialogElement>('dialog')
const input = el<HTMLInputElement>('dialog input')

const results = el('dialog section')
const links = [...results.querySelectorAll('a')]
const campusLinks = [...el<HTMLTemplateElement>('#campus-links').content.querySelectorAll('a')]
const base = document.body.dataset.base!


function open() {
  dialog.showModal()
  input.focus()
  input.select()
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
input.oninput = () => {
  const current = ++version
  clearTimeout(timer)
  const q = input.value.trim().toLowerCase()
  const direct = q ? [...links, ...campusLinks].filter((a) => matches(a.textContent || '', q)) : links
  results.setAttribute('aria-busy', String(!!q))
  results.replaceChildren(...direct)
  results.scrollTop = 0
  if (!q) return
  timer = window.setTimeout(async () => {
    const stale = () => current !== version
    const result = await search(q, stale, new Set(direct.map((a) => a.getAttribute('href'))))
    if (!result || stale()) return
    const { hits, warning } = result
    results.setAttribute('aria-busy', 'false')
    for (const h of hits.slice(0, 30)) {
      const a = document.createElement('a')
      a.href = base + h.path + '#' + h.anchor
      a.textContent = h.title + (h.chapter ? ' / ' + h.chapter : '')
      const p = document.createElement('small')
      const needle = q.split(/\s+/)[0]
      const at = Math.max(0, h.text.toLowerCase().indexOf(needle))
      const snippet = h.text.slice(Math.max(0, at - 20), at + 60)
      const pos = snippet.toLowerCase().indexOf(needle)
      if (pos < 0) p.textContent = snippet
      else {
        const mark = document.createElement('mark')
        mark.textContent = snippet.slice(pos, pos + needle.length)
        p.append(snippet.slice(0, pos), mark, snippet.slice(pos + needle.length))
      }
      a.append(p)
      results.append(a)
    }
    if (hits.length > 30) results.append('仅显示前 30 条全文结果，请缩小搜索范围。')
    if (warning) results.append(warning)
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
