import { get, saveSetting } from './storage'
import { el } from './dom'

el('.skip').onclick = (event) => {
  event.preventDefault()
  el('main').focus()
  el('main').scrollIntoView()
}

el('#theme').hidden = false
function theme(dark: boolean) {
  el('#theme').setAttribute('aria-pressed', String(dark))
  document.documentElement.classList.toggle('dark', dark)
  el('#theme').textContent = dark ? '☾' : '☼'
}
theme(get('theme') === 'dark')
el('#theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark')
  theme(dark)
  saveSetting('theme', dark ? 'dark' : 'light')
}

function scroll() { el('header').classList.toggle('compact', scrollY > 35) }
addEventListener('scroll', scroll, { passive: true })
scroll()
