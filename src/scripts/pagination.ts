import { el } from './dom'

const pageSize = 12

export function paginate(page = 1) {
  const items = [...document.querySelectorAll<HTMLElement>('.shelf [data-category]')]
  const matches = items.filter((item) => !item.hasAttribute('data-excluded'))
  const count = matches.length
  const pages = Math.ceil(count / pageSize)
  page = Number.isSafeInteger(page) ? Math.max(1, Math.min(page, pages)) : 1
  const start = (page - 1) * pageSize
  const visible = new Set(matches.slice(start, start + pageSize))
  for (const item of items) item.hidden = !visible.has(item)
  const url = new URL(location.href)
  if (page > 1) url.searchParams.set('page', String(page))
  else url.searchParams.delete('page')
  if (url.href !== location.href) history.replaceState(history.state, '', url)
  el('.grid').hidden = !el('.card:not([hidden])')
  el('.attachments').hidden = !el('.file-row:not([hidden])')
  el('.pagination').hidden = pages <= 1
  const range = pages > 1 ? start + 1 + '–' + Math.min(count, start + pageSize) : count
  el('.stats').textContent = '共 ' + items.length + ' 项 · 显示 ' + range + ' 项'
  el('.pagination span').textContent = String(page)
  el('.pagination p').textContent = '第 ' + page + ' 页 / 共 ' + pages + ' 页 · ' + pageSize + ' 项/页'
  const prev = el<HTMLButtonElement>('.pagination .prev')
  const next = el<HTMLButtonElement>('.pagination .next')
  prev.disabled = page <= 1
  next.disabled = page >= pages
  function go(target: number) {
    paginate(target)
    el('.listing').scrollIntoView()
    el('.shelf [data-category]:not([hidden])').focus({ preventScroll: true })
  }
  prev.onclick = () => go(page - 1)
  next.onclick = () => go(page + 1)
  return count
}
