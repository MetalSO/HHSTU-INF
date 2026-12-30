import { el } from '../../scripts/dom'
import { directResults, type SearchLink } from './direct'
import { searchQuery } from './matches'
import { excerpt, highlight } from './excerpt'
import { search } from './engine'

const dialog = el<HTMLDialogElement>('.site-search')
const input = dialog.querySelector('input')!
const results = dialog.querySelector('section')!
const shortcuts = el('.search-start')
const status = el('.search-status')
const base = document.body.dataset.base!
let index: SearchLink[] | undefined
let version = 0
let timer: number
let openFirst = false

function open() {
  dialog.showModal()
  input.focus()
  input.select()
  if (results.getAttribute('aria-busy') === 'true') refresh()
}
for (const trigger of document.querySelectorAll<HTMLElement>('#search, [data-open-search]')) {
  trigger.hidden = false
  trigger.onclick = open
}
el('[data-close-search]').onclick = () => dialog.close()
results.onclick = (event) => {
  if (event.target instanceof Element && event.target.closest('a')) dialog.close()
}
dialog.onclick = (event) => {
  if (event.target !== dialog) return
  // 仅点击遮罩关闭，点弹窗内部的留白不会丢失输入焦点。
  const box = dialog.getBoundingClientRect()
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
    dialog.close()
}
document.addEventListener('keydown', (event) => {
  if (dialog.open || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.key.toLowerCase() !== 'k') return
  if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
  event.preventDefault()
  open()
})
dialog.addEventListener('keydown', (event) => {
  if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
  // 搜索框原生的 Esc 只清空文字，关闭弹窗时保留查询以便下次接着查。
  if (event.key === 'Escape') {
    event.preventDefault()
    dialog.close()
    return
  }
  if (event.key === 'Enter' && event.target === input) {
    event.preventDefault()
    if (!input.value.trim()) return
    const first = results.querySelector('a')
    if (first) first.click()
    else openFirst = results.getAttribute('aria-busy') === 'true'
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

function resultLink(kind: string, title: string, url: string, q: string) {
  const link = document.createElement('a')
  link.href = url
  link.className = 'search-hit'
  const label = document.createElement('span')
  label.textContent = kind
  const heading = document.createElement('strong')
  heading.append(highlight(title, q))
  link.append(label, heading)
  return link
}

function cancel() {
  clearTimeout(timer)
  openFirst = false
  version++
}
// 取消旧请求的展示和待执行的回车操作，避免关窗、换词或输入法选词后跳错页面。
dialog.addEventListener('close', () => { if (!dialog.open) cancel() })
input.onblur = () => { openFirst = false }
input.oninput = (event) => {
  if (event instanceof InputEvent && event.isComposing) {
    cancel()
    results.replaceChildren()
    results.setAttribute('aria-busy', 'false')
    status.textContent = ''
  } else refresh()
}
input.addEventListener('compositionend', refresh)

function refresh() {
  cancel()
  const current = version
  const q = searchQuery(input.value)
  status.textContent = q ? '正在搜索全文…' : ''
  results.setAttribute('aria-busy', String(!!q))
  results.scrollTop = 0
  if (!q) {
    results.replaceChildren(shortcuts)
    return
  }
  index ??= JSON.parse(el('[data-search-index]').textContent!) as SearchLink[]
  const direct = directResults(index, q, base)
  results.replaceChildren(...direct.map(({ kind, title, url, filename, note }) => {
    const link = resultLink(kind, title, url, q)
    if (filename) link.download = filename
    if (note && !title.includes(note)) link.append(excerpt(note, q))
    return link
  }))

  timer = window.setTimeout(async () => {
    const stale = () => current !== version || !dialog.open
    const result = await search(q, stale, new Set(direct.map(({ url }) => url)))
    if (!result || stale()) return
    const { hits, warning } = result
    for (const h of hits.slice(0, 30)) {
      const link = resultLink(h.chapter ? '章节' : '阅读', h.chapter || h.title, base + h.path + '#' + h.anchor, q)
      if (h.chapter) {
        const source = document.createElement('small')
        source.textContent = h.title
        link.append(source)
      }
      if (h.text) link.append(excerpt(h.text, q))
      results.append(link)
    }
    const count = direct.length + Math.min(30, hits.length)
    status.textContent = `显示 ${count} 条结果`
    if (hits.length > 30) results.append('仅显示前 30 条全文结果，请缩小搜索范围。')
    if (warning) {
      const notice = document.createElement('p')
      notice.setAttribute('role', 'alert')
      notice.textContent = warning + '，仍可查找校园地点、标题和附件名。'
      results.prepend(notice)
    }
    if (!count) {
      const message = document.createElement('p')
      message.className = 'empty'
      const cat = new Image(56, 56)
      cat.alt = ''
      cat.src = base + 'cat-small.webp'
      message.append(cat, '没有匹配的结果。试试更短的关键词，或用空格分开多个词。')
      results.append(message)
    }
    results.setAttribute('aria-busy', 'false')
    if (openFirst && document.activeElement === input) results.querySelector('a')?.click()
    openFirst = false
  }, 120)
}
