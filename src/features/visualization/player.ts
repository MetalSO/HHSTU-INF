import type { Lesson } from './types'
import { drawTree } from './renderers/tree'
import { bindWeights } from './weights'
import { factsTimeline, sceneTimeline } from './motion'

export function mountLessons() {
  for (const figure of document.querySelectorAll<HTMLElement>('[data-lesson]')) {
    const slot = document.querySelector(`[data-demo-slot="${figure.dataset.slot}"]`)
    if (!slot) throw Error('Missing demo slot: ' + figure.dataset.lesson)
    slot.replaceWith(figure)
    figure.hidden = false
    const table = slot.querySelector('table')
    if (table) figure.querySelector('.transcript')!.append(table)
    mount(figure, slot.querySelector('ol, ul'))
  }
}
function mount(figure: HTMLElement, fallback: Element | null) {
  // 直接复用静态讲义的分步内容，展开后无需等待播放就能看完全部公式及释义。
  const transcript = figure.querySelector<HTMLDetailsElement>('.transcript')!
  const steps = fallback ?? document.createElement('ol')
  transcript.append(steps)
  transcript.ontoggle = () => { if (transcript.open) stop() }
  const button = (key: string) => figure.querySelector<HTMLButtonElement>(`[data-action="${key}"]`)!
  const prev = button('prev'),
    play = button('play'),
    next = button('next')
  const progress = figure.querySelector<HTMLInputElement>('.timeline')!
  const speed = figure.querySelector('select')!
  const note = figure.querySelector<HTMLElement>('.note')!
  const scene = figure.querySelector<SVGSVGElement>('svg.scene')
  const facts = [...figure.querySelectorAll<HTMLButtonElement>('[data-fact]')]
  const continuous = !!scene || facts.length > 0
  // 较长的讲义只提前准备临近视口的场景。键盘跳步和程序定位也能同步初始化。
  let timeline: gsap.core.Timeline | undefined
  const prepare = () => {
    if (timeline) return
    if (scene) timeline = sceneTimeline(scene)
    else if (facts.length) timeline = factsTimeline(facts)
  }
  if (continuous) {
    const nearby = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        prepare()
        nearby.disconnect()
      }
    }, { rootMargin: '600px' })
    nearby.observe(figure)
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let transition: gsap.core.Tween | undefined
  let lesson: Lesson
  let draw: ReturnType<typeof drawTree> | undefined
  let step = 0,
    last = 0
  let timer: number | undefined
  let playing = false
  function stop() {
    playing = false
    transition?.kill()
    transition = undefined
    clearInterval(timer)
    timer = undefined
    play.textContent = step === last ? '重播' : '播放'
  }
  function show(index: number, trace?: number[], scrub = false) {
    step = Math.max(0, Math.min(index, last))
    if (!playing || (!scrub && step === last)) stop()
    progress.value = String(step)
    const sceneTime = timeline
    if (sceneTime && !scrub) {
      transition?.kill()
      if (reduced.matches || step === 0) sceneTime.time(step)
      else transition = sceneTime.tweenTo(step, {
        duration: 0.95 / Number(speed.value),
        onUpdate: () => { progress.value = String(sceneTime.time()) },
      })
    }
    prev.disabled = step === 0
    next.disabled = step === last
    figure.querySelector('small')!.textContent = `${step + 1} / ${last + 1}`
    note.textContent = lesson.notes[step]
    facts.forEach((item, n) => item.setAttribute('aria-current', n === step ? 'step' : 'false'))
    // 拖动进度条时按目标步骤还原所有边，回退不依赖播放历史。
    draw?.(step, trace)
    figure
      .querySelectorAll('.paths button')
      .forEach((button) => button.setAttribute('aria-pressed', 'false'))
  }
  function load(value: Lesson) {
    stop()
    lesson = value
    // 预设和自定义哈夫曼权值会在运行时生成讲解，更新时同步替换文字版。
    if (!fallback) steps.replaceChildren(...value.notes.map(text => {
      const row = document.createElement('li')
      row.textContent = text
      return row
    }))
    last = lesson.notes.length - 1
    progress.max = String(last)
    if (value.tree) draw = drawTree(figure.querySelector('svg')!, value)
    show(0)
  }
  function jump(n: number) {
    prepare()
    stop()
    show(n)
  }
  // 键盘从正文进入播放控件时，同时让上方图解露出，避免干扰触摸拖动。
  figure.addEventListener('focusin', (event) => {
    if (event.target instanceof Element && event.target.matches(':focus-visible'))
      figure.scrollIntoView({ block: 'nearest' })
  })
  function start() {
    prepare()
    if (timeline ? timeline.time() >= last : step === last) show(0)
    playing = true
    play.textContent = '暂停'
    // 连续场景从当前时间恢复，暂停和变速时不会跳过尚未播完的动作。
    const sceneTime = timeline
    if (sceneTime && !reduced.matches) {
      transition?.kill()
      transition = sceneTime.tweenTo(last, {
        duration: (last - sceneTime.time()) * 2.8 / Number(speed.value),
        onUpdate() {
          const position = sceneTime.time()
          const nearest = Math.round(position)
          if (step !== nearest) show(nearest, undefined, true)
          progress.value = String(position)
        },
        onComplete: stop,
      })
      return
    }
    timer = window.setInterval(() => show(step + 1), 2800 / Number(speed.value))
  }
  facts.forEach((item, n) => { item.onclick = () => jump(n) })
  prev.onclick = () => jump(step - 1)
  next.onclick = () => jump(step + 1)
  button('reset').onclick = () => jump(0)
  play.onclick = () => (playing ? stop() : start())
  // 手指拖动可以停在推导的任意位置，方向键仍按教学步骤跳转。
  if (continuous) {
    progress.step = '0.01'
    progress.onkeydown = (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      if (event.key === 'Home') jump(0)
      else if (event.key === 'End') jump(last)
      else jump(step + (['ArrowLeft', 'ArrowDown'].includes(event.key) ? -1 : 1))
    }
  }
  progress.oninput = () => {
    prepare()
    const position = Number(progress.value)
    if (!timeline || reduced.matches) return jump(Math.round(position))
    stop()
    show(Math.round(position), undefined, true)
    timeline.time(position)
    progress.value = String(position)
  }
  speed.onchange = () => {
    if (playing) {
      stop()
      start()
    }
  }
  reduced.onchange = () => {
    if (timeline || playing) jump(step)
  }
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && playing) stop()
  }).observe(figure)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) stop()
  })
  if (figure.querySelector('form'))
    bindWeights(figure, load, (path, text) => {
      stop()
      show(last, path)
      note.textContent = text
    })
  else load(JSON.parse(figure.dataset.model!))
}
