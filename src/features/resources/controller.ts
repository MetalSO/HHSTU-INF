// 首页按需载入课程 HTML，不会自动执行其中的组件脚本。
import './judge'
import { el, decodeHash } from '../../scripts/dom'
import { search, type Hit } from '../search/engine'
import { readState, writeState, pageSize, type ResourceState } from './state'

import { requestCollection, readCollection } from './collection'
import { filterResources } from './filter'
import { searchQuery } from '../search/matches'
import { showArticle } from './results'

const site = document.body.dataset.base!
const base = site + 'resources/'
const course = el('.shelf').dataset.course!
const categories = document.querySelector<HTMLElement>('.directory')
const query = el<HTMLInputElement>('#resource-query')
const sort = el<HTMLSelectElement>('#sort')
const tags = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')]
const topics = document.querySelector<HTMLElement>('.topics')
const filterToggle = document.querySelector<HTMLButtonElement>('#filter-tags')
const output = el('.controls output')
const collection = el('.collection')
const failure = el('.resource-error')
const stats = el('.listing .stats')
const reset = el<HTMLAnchorElement>('#reset')
const prev = el<HTMLButtonElement>('.pagination .prev')
const next = el<HTMLButtonElement>('.pagination .next')
let state: ResourceState
let version = 0
let timer: number
let loading: ReturnType<typeof requestCollection> | undefined

let { items, nodes } = readCollection(collection, site)

async function prepareCollection(stale: () => boolean) {
  const request = loading ??= requestCollection(base + 'all/', site)
  try {
    const data = await request.result
    // 新词可能尚在防抖等待中，保留成功响应供下一次查询接管。
    if (stale()) return
    collection.replaceChildren(data.grid, data.files)
    items = data.items
    nodes = data.nodes
    busy(true)
  } catch (error) {
    if (loading === request) loading = undefined
    throw error
  }
  loading = undefined
}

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
// 长讲义的主题只筛选章目录，点击后保留真实章号与深链接。
function renderTopics() {
  if (!topics) return
  const selected = tags.find((button) => button.dataset.filter === state.tag)
  const slugs = selected?.dataset.chapters?.split(' ')
  const index = topics.closest('details')!
  topics.hidden = false
  if (slugs) index.open = true
  const chapters = index.querySelectorAll<HTMLElement>('[data-chapter]')
  for (const chapter of chapters) chapter.hidden = !!slugs && !slugs.includes(chapter.dataset.chapter!)
  index.querySelector('summary small')!.textContent = slugs
    ? slugs.length + ' / ' + chapters.length + ' 章'
    : chapters.length + ' 章'
}
let hits: Hit[] = []
let warning = ''
function render(preview = false) {
  const { articles, visible, anchors, editions, count, page, pages, start, end } = filterResources(
    items,
    state,
    hits,
  )
  if (preview && !count) return
  state.page = page
  const grid = el('.grid')
  const ordered = articles.map((a) => nodes.get(a.id)!.closest('.resource-item')!)
  // 正文晚到时保留已聚焦的讲义和下载按钮，只有排序改变才移动卡片。
  if (ordered.some((node, index) => grid.children[index] !== node)) grid.replaceChildren(...ordered)
  const q = searchQuery(state.q)
  for (const item of items) {
    const node = nodes.get(item.id)!
    node.hidden = !visible.has(item.id)
    if (item.date) {
      node.closest<HTMLElement>('.resource-item')!.hidden = node.hidden
      if (!node.hidden) showArticle(node, site + item.path, anchors.get(item.path) ?? '',
        hits.filter(h => h.path === item.path), q, editions.get(item.id))
    }
  }
  renderTopics()
  const posts = collection.querySelectorAll('.card:not([hidden])').length
  const files = collection.querySelectorAll('.file-row:not([hidden])').length
  grid.hidden = !posts
  el('.attachments').hidden = !files
  el('.attachments > summary small').textContent = files + ' 份'
  el('.empty').hidden = count > 0
  el('.pagination').hidden = preview || pages <= 1
  prev.disabled = page <= 1
  next.disabled = page >= pages
  el('.pagination span').textContent = String(page)
  el('.pagination p').textContent = `第 ${page} 页 / 共 ${pages} 页 · ${pageSize} 项/页`
  // 在课程内分开统计阅读篇数和附件份数，跨课分页保留合计范围。
  const searching = !!q || !course
  stats.hidden = false
  stats.textContent = pages > 1
    ? `显示 ${start + 1}–${end} 项，共 ${count} 项`
    : searching ? count + ' 项' : posts + ' 篇'
  el('.listing h2').textContent = searching ? '搜索结果' : '在线阅读'
  el('.listing .tag').textContent = [course, state.tag].filter(Boolean).join(' / ') || '搜索结果'
  output.classList.toggle('warning', !!warning)
  output.classList.toggle('pending', preview)
  output.textContent = preview ? '正在搜索正文…' : warning || (state.q.trim() ? count + ' 项' : '')
  if (!preview) persist()
  busy(false)
}
function update(change: Partial<ResourceState>, delay = 0) {
  const current = ++version
  const stale = () => current !== version
  clearTimeout(timer)
  state = { ...state, page: 1, ...change }
  // 输入关键词即进入全文搜索，避免用收起的目录主题暗中限制结果。
  if (topics && state.q.trim()) state.tag = ''
  persist()
  const q = searchQuery(state.q)
  failure.hidden = true
  collection.hidden = false
  output.classList.remove('warning', 'pending')
  collection.classList.toggle('searching', !!q)
  const browsing = Boolean(course || q || state.tag)
  if (categories) categories.hidden = browsing
  el('.results').hidden = !browsing
  // 只有两篇时收起排序，搜索或恢复带有排序的旧链接时仍能更改。
  if (sort.hasAttribute('data-short')) sort.hidden = !q && state.sort === 'default'
  el('.refine').hidden = !browsing || (sort.hidden && (tags.length < 2 || !!topics))
  if (filterToggle) filterToggle.textContent = state.tag ? '标签 · ' + state.tag : '按标签筛选'
  el('.tags').hidden = !browsing || tags.length < 2 || !!topics ||
    filterToggle?.getAttribute('aria-expanded') === 'false'
  tags.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.filter === state.tag)),
  )
  if (!browsing) {
    loading?.cancel()
    loading = undefined
    busy(false)
    output.textContent = ''
    return
  }
  hits = []
  warning = ''
  stats.hidden = true
  el('.empty').hidden = el('.pagination').hidden = true
  output.textContent = q ? '搜索中…' : ''
  busy(true)
  async function run() {
    let preview: number | undefined
    try {
      // 资源目录与正文并行加载。索引慢时先开放标题与文件匹配，避免空结果闪现。
      const fullText = q ? search(q, stale) : undefined
      if (!course && !items.length) await prepareCollection(stale)
      if (stale()) return
      if (q && state.page === 1) {
        preview = window.setTimeout(() => { if (!stale()) render(true) }, 220)
      }
      const result = fullText ? await fullText : { hits: [], warning: '' }
      if (stale() || !result) return
      hits = result.hits
      warning = result.warning
      render()
    } catch {
      if (stale()) return
      busy(false)
      collection.hidden = true
      output.classList.remove('pending')
      output.textContent = ''
      const fallback = new URL(location.href)
      fallback.pathname = base + 'all/'
      fallback.hash = ''
      failure.querySelector('a')!.href = fallback.href
      failure.hidden = false
    } finally {
      clearTimeout(preview)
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
      (a) => a.id === hash || JSON.parse(a.dataset.aliases ?? '[]').includes(hash),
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
filterToggle?.addEventListener('click', () => {
  const expanded = filterToggle.getAttribute('aria-expanded') === 'true'
  filterToggle.setAttribute('aria-expanded', String(!expanded))
  el('.tags').hidden = expanded
})
el('#clear-filters').onclick = () => {
  query.value = ''
  update({ q: '', tag: '' })
  query.focus()
}
el('#retry-resources').onclick = () => {
  el('.listing').focus({ preventScroll: true })
  update(state)
}
document.querySelector('.jump')?.addEventListener('click', () => {
  el<HTMLDetailsElement>('.attachments').open = true
})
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
