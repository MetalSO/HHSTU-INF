import { decodeHash, el, modified } from '../../scripts/dom'
import { findPlaces } from './places'
import { mapViewport } from './viewport'

const choices = [...document.querySelectorAll<HTMLInputElement>('.choices input')]
const panels = choices.map(({ value }) => el('.maps .' + value))
const display = panels.map(mapViewport)
const query = el<HTMLInputElement>('#place-search')
const directory = el('.place-index')
const groups = [...directory.querySelectorAll<HTMLElement>('.place-group')]
const list = [...directory.querySelectorAll<HTMLAnchorElement>('a')]
const links = new Map(list.map((link) => [link.hash.slice(1), link]))
const status = el('.place-index [role=status]')
const results = el('.place-matches')
const clear = el<HTMLButtonElement>('.clear-places')
let active = 0
el('.place-search').hidden = false

function filter() {
  const term = query.value.trim()
  const matches = findPlaces(term)
  for (const group of groups) group.hidden = !!term || group.dataset.map !== choices[active].value
  // 按相关度显示跨图结果，让回车始终打开屏幕上的第一项。
  results.replaceChildren(...matches.map(({ id }) => links.get(id)!.cloneNode(true)))
  status.hidden = !term
  clear.hidden = !term
  status.textContent = matches.length ? '找到 ' + matches.length + ' 个地点' : '没有匹配的地点，试试楼号或快递公司。'
  directory.scrollTop = 0
  directory.classList.toggle('filtering', !!term)
}
function resetFilter() {
  query.value = ''
  filter()
}
clear.onclick = () => {
  resetFilter()
  query.focus()
}
query.oninput = filter
query.onkeydown = (event) => {
  if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
  if (event.key === 'Escape') resetFilter()
  const first = results.querySelector('a')
  if (!first) return
  if (event.key === 'Enter' || event.key === 'ArrowDown') {
    event.preventDefault()
    if (event.key === 'Enter') first.click()
    else first.focus()
  }
}

// 选图、点目录、全站搜索和历史前进后退共用同一条定位路径。
function sync(hash: string, focus = false) {
  const link = links.get(hash)
  const map = link?.closest<HTMLElement>('[data-map]')?.dataset.map ?? hash
  active = Math.max(0, choices.findIndex(({ value }) => value === map))
  choices[active].checked = true
  resetFilter()
  directory.querySelector('[aria-current]')?.removeAttribute('aria-current')
  const pin = link ? document.getElementById(hash)! : undefined
  const label = link ? [...link.children].map((node) => node.textContent).join(' · ') : ''
  display[active](pin, label, focus)
  if (link) {
    link.setAttribute('aria-current', 'location')
    directory.scrollTop = link.offsetTop - (directory.clientHeight - link.offsetHeight) / 2
  }
  if (link || focus) {
    const panel = panels[active]
    // 横屏高度受限时优先让所选地点和图钉紧邻导航下方。
    if (link && panel.offsetHeight > innerHeight - 100) panel.querySelector('.selection')!.scrollIntoView({ block: 'start' })
    else panel.scrollIntoView({ block: 'nearest' })
  }
}
function navigate(hash: string, focus: boolean) {
  if (hash !== decodeHash()) history.pushState(history.state, '', '#' + hash)
  sync(hash, focus)
}
for (const radio of choices) radio.onchange = () => navigate(radio.value, false)
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || modified(event) || !(event.target instanceof Element)) return
  const link = event.target.closest('a')
  if (!link || link.origin !== location.origin || link.pathname !== location.pathname || !link.hash) return
  const hash = link.hash.slice(1)
  if (!links.has(hash) && !choices.some(({ value }) => value === hash)) return
  event.preventDefault()
  navigate(hash, true)
})
addEventListener('hashchange', () => sync(decodeHash()))
addEventListener('pageshow', (event) => { if (event.persisted) sync(decodeHash()) })
sync(decodeHash())
