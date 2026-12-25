import { el, decodeHash } from '../../scripts/dom'
import { search, matches, type Hit } from '../search/engine'
import { readState, writeState, pageRange, pageSize, sortArticles, type ResourceState } from './state'

const base = document.body.dataset.base + 'resources/'
const course = el('.shelf').dataset.course!
const categories = document.querySelector<HTMLElement>('.categories')
const query = el<HTMLInputElement>('#resource-query')
const sort = el<HTMLSelectElement>('#sort')
const tags = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')]
const output = el('output')
const collection = el('.collection')
const reset = el<HTMLAnchorElement>('#reset')
const prev = el<HTMLButtonElement>('.pagination .prev')
const next = el<HTMLButtonElement>('.pagination .next')
let state: ResourceState
let version = 0
let timer: number
let loading: Promise<void> | undefined

// Only fetch the cross-course collection when someone searches from the directory.
async function loadAll() {
  const res = await fetch(base + 'all/')
  if (!res.ok) throw Error('Resource collection unavailable')
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html')
  const source = doc.querySelector('.collection')
  if (!source) throw Error('Missing collection')
  collection.replaceChildren(...source.children)
}
function entries() {
  return [...collection.querySelectorAll<HTMLAnchorElement>('[data-category]')].map((node) => ({
    node,
    path: node.getAttribute('href')!.split('#')[0],
    labels: JSON.parse(node.dataset.tags || '[]') as string[],
    date: node.querySelector('time')?.dateTime ?? '',
    title: node.querySelector('h2')?.textContent ?? '',
  }))
}
let items = entries()
function busy(value: boolean) {
  for (const area of document.querySelectorAll<HTMLElement>(
    '.collection,.grid,.attachments,.pagination',
  )) {
    area.inert = value
    area.setAttribute('aria-busy', String(value))
  }
}
function persist() {
  const url = writeState(new URL(location.href), state)
  if (url.href !== location.href) history.replaceState(history.state, '', url)
  const back = new URL(url)
  back.pathname = base
  back.hash = ''
  reset.href = writeState(back, { ...state, q: '', tag: '', page: 1 }).href
}
let hits: Hit[] = []
let warning = ''
function render() {
  const byPath = new Map<string, Hit>()
  for (const hit of hits) {
    const url = document.body.dataset.base + hit.path
    if (!byPath.has(url) || !hit.chapter) byPath.set(url, hit)
  }
  const articles = sortArticles(
    items.filter((item) => item.date),
    state.sort,
  )
  el('.grid').replaceChildren(...articles.map((a) => a.node))
  const sorted = [...articles, ...items.filter((item) => !item.date)]
  const filtered = sorted.filter(({ node, labels, path, date }) => {
    const hit = byPath.get(path)
    if (date) node.setAttribute('href', path + (hit?.chapter ? '#' + hit.anchor : ''))
    return (
      (!state.tag || labels.includes(state.tag)) &&
      (hit || matches(node.dataset.search + ' ' + labels.join(' '), state.q.trim().toLowerCase()))
    )
  })
  const count = filtered.length
  const { page, pages, start, end } = pageRange(count, state.page)
  state.page = page
  const visible = new Set(filtered.slice(start, end))
  for (const item of items) item.node.hidden = !visible.has(item)
  el('.grid').hidden = !collection.querySelector('.card:not([hidden])')
  el('.attachments').hidden = !collection.querySelector('.file-row:not([hidden])')
  el('.empty').hidden = count > 0
  el('.pagination').hidden = pages <= 1
  prev.disabled = page <= 1
  next.disabled = page >= pages
  el('.pagination span').textContent = String(page)
  el('.pagination p').textContent = `第 ${page} 页 / 共 ${pages} 页 · ${pageSize} 项/页`
  el('.stats').textContent =
    `共 ${items.length} 项 · 显示 ${pages > 1 ? start + 1 + '–' + end : count} 项`
  el('.listing .tag').textContent = [course, state.tag].filter(Boolean).join(' / ') || '搜索结果'
  output.textContent = warning || count + ' 项'
  persist()
  busy(false)
}
function update(change: Partial<ResourceState>, delay = 0) {
  const current = ++version
  const stale = () => current !== version
  clearTimeout(timer)
  state = { ...state, page: 1, ...change }
  persist()
  const q = state.q.trim().toLowerCase()
  const browsing = Boolean(course || q || state.tag)
  if (categories) categories.hidden = browsing
  el('.results').hidden = !browsing
  el('.controls label:has(select)').hidden = !browsing
  el('.tags').hidden = !browsing || tags.length < 2
  tags.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.filter === state.tag)),
  )
  if (!browsing) {
    busy(false)
    output.textContent = ''
    return
  }
  busy(true)
  async function run() {
    try {
      if (!course && !items.length) {
        await (loading ??= loadAll())
        if (stale()) return
        items = entries()
        busy(true)
      }
      const result = q ? await search(q, stale) : { hits: [], warning: '' }
      if (stale() || !result) return
      hits = result.hits
      warning = result.warning
      render()
    } catch (error) {
      loading = undefined
      if (stale()) return
      busy(false)
      output.textContent = '资源加载失败，请重试'
      console.error(error)
    }
  }
  if (delay && q) timer = window.setTimeout(run, delay)
  else void run()
}
function restore() {
  const url = new URL(location.href)
  if (!course) {
    const hash = decodeHash()
    const target = [...document.querySelectorAll<HTMLAnchorElement>('[data-tag]')].find(
      (a) => a.id === hash || JSON.parse(a.dataset.aliases ?? "[]").includes(hash),
    )
    if (target || url.hash === '#all' || url.searchParams.has('page')) {
      url.pathname = target?.pathname ?? base + 'all/'
      url.hash = ''
      location.replace(url)
      return
    }
  }
  state = readState(
    url,
    tags.map((t) => t.dataset.filter!),
  )
  query.value = state.q
  sort.value = state.sort
  update(state)
}
function go(delta: number) {
  state.page += delta
  render()
  el('.listing').scrollIntoView()
  el('.collection [data-category]:not([hidden])').focus({ preventScroll: true })
}
el('.controls').hidden = false
query.oninput = () => update({ q: query.value }, 120)
sort.onchange = () => update({ sort: sort.value as ResourceState['sort'] })
tags.forEach((button) => (button.onclick = () => update({ tag: button.dataset.filter! })))
prev.onclick = () => go(-1)
next.onclick = () => go(1)
addEventListener('popstate', restore)
addEventListener('pageshow', (event) => {
  if (event.persisted) restore()
})
restore()
if (!course && document.referrer.startsWith(location.origin + base)) query.focus({ preventScroll: true })
