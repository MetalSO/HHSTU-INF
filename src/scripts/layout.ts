import { get, saveSetting } from './storage'
import { el } from './dom'

el('.skip').onclick = (event) => {
  event.preventDefault()
  el('main').focus()
  el('main').scrollIntoView()
}

const toggle = el<HTMLButtonElement>('#theme')
const systemTheme = matchMedia('(prefers-color-scheme: dark)')
let preferred = get('theme')
function applyTheme() {
  const dark = preferred === 'dark' || (preferred !== 'light' && systemTheme.matches)
  toggle.setAttribute('aria-pressed', String(dark))
  toggle.title = dark ? '切换到浅色主题' : '切换到深色主题'
  document.documentElement.classList.toggle('dark', dark)
}
applyTheme()
toggle.hidden = false
toggle.onclick = () => {
  preferred = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
  applyTheme()
  saveSetting('theme', preferred)
}
// 手动设置优先。标签页之间同步，禁用存储时也保留本页选择。
systemTheme.addEventListener('change', applyTheme)
addEventListener('storage', (event) => {
  if (event.key !== 'theme' && event.key !== null) return
  preferred = event.newValue ?? ''
  applyTheme()
})
addEventListener('pageshow', (event) => {
  if (!event.persisted) return
  preferred = get('theme') || preferred
  applyTheme()
})

const header = el('header')
function scroll() { header.classList.toggle('compact', scrollY > 35) }
addEventListener('scroll', scroll, { passive: true })
scroll()
