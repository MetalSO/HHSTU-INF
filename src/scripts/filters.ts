import { el, modified } from './dom'
import { paginate } from './pagination'

export function bindFilters(query: HTMLInputElement, search: (tag: string) => void) {
  let tag = ''
  const filters = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')]
  el('.controls').hidden = false
  el('.categories').hidden = false
  el('.tags').hidden = filters.length <= 1
  const grid = el('.grid')
  const sort = el<HTMLSelectElement>('#sort')
  const articles = [...grid.querySelectorAll<HTMLAnchorElement>('.card')].map((card) => ({
    card,
    date: card.querySelector('time')!.dateTime,
    title: card.querySelector('h2')!.textContent!,
  }))
  function sortArticles() {
    const sorted = [...articles]
    if (sort.value === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
    if (sort.value === 'new') sorted.sort((a, b) => b.date.localeCompare(a.date))
    if (sort.value === 'old') sorted.sort((a, b) => a.date.localeCompare(b.date))
    grid.replaceChildren(...sorted.map((item) => item.card))
  }

  const selectTag = (value: string) => {
    const active = filters.find((b) => b.dataset.filter === value) ?? filters[0]
    tag = active.dataset.filter!
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b === active)))
  }
  const persist = () => {
    const url = new URL(location.href)
    url.searchParams.delete('page')
    for (const [key, value] of Object.entries({
      q: query.value.trim(),
      tag,
      sort: sort.value === 'default' ? '' : sort.value,
    })) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url)
  }
  const restore = () => {
    const params = new URLSearchParams(location.search)
    query.value = params.get('q') ?? ''
    selectTag(params.get('tag') ?? '')
    sort.value = params.get('sort') ?? 'default'
    if (!sort.value) sort.value = 'default'
    sortArticles()
    search(tag)
  }
  function applyTag(value: string) {
    selectTag(value)
    persist()
    search(tag)
  }
  for (const button of filters) button.onclick = () => applyTag(button.dataset.filter!)
  sort.onchange = () => {
    sortArticles()
    paginate()
    persist()
  }
  query.addEventListener('input', persist)
  el('#reset').onclick = () => {
    query.value = ''
    history.pushState(null, '', location.pathname + location.search)
    applyTag('')
    query.focus()
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-tag]')) {
    link.addEventListener('click', (event) => {
      if (modified(event)) return
      event.preventDefault()
      const url = new URL(link.href)
      url.searchParams.delete('page')
      history.pushState(null, '', url)
      restore()
      el('.listing').focus({ preventScroll: true })
      el('.controls').scrollIntoView({block:'start'})
    })
  }
  addEventListener('popstate', restore)
  addEventListener('pageshow', (event) => { if (event.persisted) restore() })
  restore()
}
