import type { Lesson } from './types'
import { drawTree } from './renderers/tree'
import { bindWeights } from './weights'

export function mountLessons() {
  for (const figure of document.querySelectorAll<HTMLElement>('[data-lesson]')) {
    const slot = document.querySelector(`[data-demo-slot="${figure.dataset.slot}"]`)
    if (!slot) throw Error('Missing demo slot: ' + figure.dataset.lesson)
    slot.replaceWith(figure)
    figure.hidden = false
    mount(figure)
  }
}
function mount(figure: HTMLElement) {
  const button = (key: string) => figure.querySelector<HTMLButtonElement>(`[data-action="${key}"]`)!
  const prev = button('prev'),
    play = button('play'),
    next = button('next')
  const progress = figure.querySelector<HTMLInputElement>('.timeline')!
  const speed = figure.querySelector('select')!
  const note = figure.querySelector<HTMLElement>('.note')!
  const rows = figure.querySelectorAll<HTMLElement>('.row')
  let lesson: Lesson
  let draw: ReturnType<typeof drawTree> | undefined
  let step = 0,
    last = 0
  let timer: number | undefined
  function stop() {
    clearInterval(timer)
    timer = undefined
    play.textContent = step === last ? '重播' : '播放'
  }
  function show(index: number, trace?: number[]) {
    step = Math.max(0, Math.min(index, last))
    if (step === last || !timer) stop()
    progress.value = String(step)
    prev.disabled = step === 0
    next.disabled = step === last
    figure.querySelector('small')!.textContent = `${step + 1} / ${last + 1}`
    note.textContent = lesson.notes[step]
    rows.forEach((row, i) => (row.hidden = step !== i))
    // 拖动进度条时按目标步骤还原所有边，回退不依赖播放历史。
    draw?.(step, trace)
    figure
      .querySelectorAll('.paths button')
      .forEach((button) => button.setAttribute('aria-pressed', 'false'))
  }
  function load(value: Lesson) {
    stop()
    lesson = value
    last = lesson.notes.length - 1
    progress.max = String(last)
    if (value.tree) draw = drawTree(figure.querySelector('svg')!, value)
    show(0)
  }
  function jump(n: number) {
    stop()
    show(n)
  }
  // 键盘从正文进入播放控件时，同时让上方图解露出，避免干扰触摸拖动。
  figure.addEventListener('focusin', (event) => {
    if (event.target instanceof Element && event.target.matches(':focus-visible'))
      figure.scrollIntoView({ block: 'nearest' })
  })
  function start() {
    if (step === last) show(0)
    play.textContent = '暂停'
    timer = window.setInterval(() => show(step + 1), 2800 / Number(speed.value))
  }
  prev.onclick = () => jump(step - 1)
  next.onclick = () => jump(step + 1)
  button('reset').onclick = () => jump(0)
  play.onclick = () => (timer ? stop() : start())
  progress.oninput = () => jump(Number(progress.value))
  speed.onchange = () => {
    if (timer) {
      stop()
      start()
    }
  }
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) stop()
  }).observe(figure)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  if (figure.querySelector('form'))
    bindWeights(figure, load, (path, text) => {
      stop()
      show(last, path)
      note.textContent = text
    })
  else load(JSON.parse(figure.dataset.model!))
}
