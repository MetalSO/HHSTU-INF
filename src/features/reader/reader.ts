import { readingBar } from './reading-bar'
import { mountLessons } from '../visualization/player'
import { el, decodeHash, modified } from '../../scripts/dom'
import { get, list, save, saveSetting, warnStorage } from '../../scripts/storage'
import { resetKey, legacyKey, chapterId, recentIds, bookmarks } from './storage'
const root = el('.reader')
const links = [...root.querySelectorAll<HTMLAnchorElement>('.toc a')]
const ids = links.map((a) => a.hash.slice(1))
const old = root.dataset.map!.split(',')
const key = 'reader:' + root.dataset.id
const legacy = legacyKey(root.dataset.legacy)
const translate = (id: string) => chapterId(id, old)
const marksKey = key + ':marks'
const pending = new Map<string, boolean>()
function loadMarks() {
  const marks = bookmarks(marksKey, ids, legacy ? list(legacy + ':marks').map(translate) : [])
  for (const [id, marked] of pending) {
    if (marked) marks.add(id)
    else marks.delete(id)
  }
  return marks
}
let saved = loadMarks()
if (legacy && saved.size && !list(marksKey).length && list(legacy + ':marks').length)
  save(marksKey, JSON.stringify([...saved]))
const resume = el<HTMLAnchorElement>('.resume')
function syncResume() {
  const last = translate(get(key) || (legacy && get(legacy)))
  resume.hidden = !ids.includes(last)
  if (!resume.hidden) resume.href = '#' + last
}
syncResume()
const generation = get(resetKey)
recentIds(new Set(root.dataset.published!.split(',')), root.dataset.id)
const bar = readingBar(links)
const body = el('.body')
const intro = el('#intro')
const pages = [intro]
for (const child of [...body.childNodes]) {
  if (child instanceof HTMLHeadingElement && child.tagName === 'H2') {
    const section = document.createElement('section')
    body.append(section)
    pages.push(section)
  }
  pages.at(-1)!.append(child)
}
mountLessons()
// 在长章节开头列出小节，保留章节级的阅读进度和书签。
for (const section of pages.slice(1)) {
  const headings = section.querySelectorAll('h3[id]')
  if (headings.length < 2) continue
  const navigation = document.createElement('div')
  navigation.setAttribute('role', 'navigation')
  navigation.className = 'section-links'
  navigation.setAttribute('aria-label', '本章小节')
  for (const heading of headings) {
    const link = document.createElement('a')
    link.href = '#' + heading.id
    link.textContent = heading.textContent
    navigation.append(link)
  }
  section.querySelector('h2')!.after(navigation)
}
// 从静态题解构建原生单选题，关闭脚本时也能阅读题目和答案。
body.querySelectorAll<HTMLElement>('[data-exercise]').forEach((slot, index) => {
  const quiz = JSON.parse(slot.dataset.exercise!) as {
    question: string; options: string[]; answer: number; explanation: string
  }
  const box = document.createElement('fieldset')
  box.className = 'practice'
  const legend = document.createElement('legend')
  legend.textContent = '随堂练习'
  const result = document.createElement('output')
  box.append(legend, quiz.question)
  quiz.options.forEach((option, i) => {
    const label = document.createElement('label')
    const radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = 'practice-' + index
    radio.onchange = () => {
      // 颜色只作提示，读屏和纯文字场景下仍能区分对错。
      const correct = i + 1 === quiz.answer
      box.dataset.result = correct ? 'correct' : 'retry'
      result.value = (correct ? '答对了。' : '再试一次。') + quiz.explanation
    }
    label.append(radio, option)
    box.append(label)
  })
  box.append(result)
  slot.replaceWith(box)
})
// 两种阅读模式下，下载提示与附件始终紧邻，放在介绍之后。
const files = intro.querySelector('.reader-downloads')
if (files) intro.append(files)
const mode = el('#mode'), bookmark = el('.bookmark'), pager = el('.pager')
let book = (get(key + ':mode') || root.dataset.layout) === 'book'
let current = -1
function renderMarks(i: number) {
  links.forEach((a, n) => {
    a.classList.toggle('marked', saved.has(ids[n]))
    a.setAttribute('aria-current', n === i ? 'page' : 'false')
  })
  const marked = saved.has(ids[i])
  bookmark.setAttribute('aria-pressed', String(marked))
  bookmark.textContent = marked ? '已加书签' : '书签'
  bookmark.title = marked ? '移除本章书签' : '为本章添加书签'
  if (pending.has(ids[i])) {
    const hint = document.createElement('span')
    hint.className = 'temporary'
    hint.textContent = '（仅本次有效）'
    bookmark.append(hint)
  }
}
function syncStorage() {
  saved = loadMarks()
  renderMarks(current)
  syncResume()
}
addEventListener('storage', (event) => {
  if (
    !event.key ||
    event.key.startsWith(marksKey + ':') ||
    [resetKey, marksKey, key, legacy, legacy + ':marks'].includes(event.key)
  )
    syncStorage()
})
addEventListener('pageshow', (event) => { if (event.persisted) syncStorage() })
function select(i: number) {
  current = i
  renderMarks(i)
  if (i && get(resetKey) !== generation) {
    resume.hidden = true
  } else if (i && saveSetting(key, ids[i])) {
    resume.href = '#' + ids[i]
    resume.hidden = false
  }
  bar.select(i)
}
let requested = -1
function read() {
  const hash = translate(decodeHash())
  const target = document.getElementById(hash)
  const index = Math.max(
    0,
    pages.findIndex((p) => target && p.contains(target)),
  )
  requested = target ? index : -1
  select(index)
  showPages(index)
  bar.navigate(target)
  progress()
}
// 切换阅读模式只改变排版。只有用户实际跳转时才滚到指定锚点。
function showPages(index: number) {
  pages.forEach((p, n) => (p.hidden = book && n !== index))
  mode.textContent = book ? '连续阅读' : '分章阅读'
  mode.title = book ? '切换到连续阅读' : '切换到分章阅读'
  pager.hidden = !book || !index
  const [prev, , next] = pager.querySelectorAll('a')
  prev.textContent = index === 1 ? '← 介绍' : '← 上一章'
  prev.href = '#' + (ids[index - 1] ?? 'intro')
  next.hidden = index === ids.length - 1
  if (next.hidden) next.removeAttribute('href')
  else next.href = '#' + ids[index + 1]
}
bookmark.onclick = () => {
  const id = ids[current]
  const marked = !saved.has(id)
  if (save(marksKey + ':' + id, marked ? '1' : '0')) pending.delete(id)
  else {
    pending.set(id, marked)
    warnStorage('书签更改仅本次有效')
  }
  if (marked) saved.add(id)
  else saved.delete(id)
  renderMarks(current)
}
mode.onclick = () => {
  book = !book
  saveSetting(key + ':mode', book ? 'book' : 'article')
  const section = pages[current]
  const target = document.getElementById(translate(decodeHash()))
  if (!target || !section.contains(target)) history.replaceState(history.state, '', '#' + ids[current])
  requested = current
  bar.preserve(section, () => showPages(current), !book && current > 0)
  progress()
}
// 连续模式按文档顺序二分查找越过阅读线的章节。
function chapterAt(top: number) {
  let low = 0, high = pages.length
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (pages[mid].getBoundingClientRect().top <= top) low = mid + 1
    else high = mid
  }
  return Math.max(0, low - 1)
}
const progressBar = el('.progress')
function progress() {
  const height = document.documentElement.scrollHeight - innerHeight
  progressBar.style.transform = 'scaleX(' + scrollY / Math.max(1, height) + ')'
  if (!book) {
    const top = bar.line()
    const bottom = height > 0 && scrollY >= height - 1
    // 末尾的短章无法始终贴近阅读线，保留明确跳转到的章节。
    if (bottom && requested > 0 && pages[requested].getBoundingClientRect().top >= top - 12) return
    requested = -1
    let i = 0
    if (scrollY > 0) i = bottom ? pages.length - 1 : chapterAt(top)
    if (i !== current) select(i)
  }
}
const article = el('article')
let size = Number(get('size')) || 17
function font(delta: number) {
  size = Math.min(26, Math.max(14, size + delta))
  article.style.fontSize = size + 'px'
  el<HTMLButtonElement>('#minus').disabled = size === 14
  el<HTMLButtonElement>('#plus').disabled = size === 26
  if (delta) saveSetting('size', String(size))
}
font(0)
function reflow(change: () => void) {
  bar.preserve(pages[current], change)
  progress()
}
el('#minus').onclick = () => reflow(() => font(-1))
el('#plus').onclick = () => reflow(() => font(1))
const spacing = el('#spacing')
function setSpacing(value: string) {
  article.style.lineHeight = value === '2.2' || value === '1.75' ? value : ''
  spacing.setAttribute('aria-pressed', String(value === '2.2'))
}
setSpacing(get('spacing'))
spacing.onclick = () => {
  reflow(() => setSpacing(article.style.lineHeight === '2.2' ? '1.75' : '2.2'))
  saveSetting('spacing', article.style.lineHeight)
}
el('.tools').hidden = false
// 点击当前地址的锚点不会触发 hashchange，仍应重新对齐目标。
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || modified(event)) return
  const link = event.target instanceof Element && event.target.closest('a')
  if (link && link.hash && link.href === location.href) {
    event.preventDefault()
    read()
  }
})
addEventListener('hashchange', read)
addEventListener('resize', progress)
addEventListener('scroll', progress, { passive: true })
read()
