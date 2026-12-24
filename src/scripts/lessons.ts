import type { Lesson } from '../lib/lessons'

export function mountLessons() {
  for (const figure of document.querySelectorAll<HTMLElement>('[data-lesson]')) {
    const heading = document.getElementById(figure.dataset.lesson!)
    if (!heading) continue
    const first = heading.nextElementSibling
    const anchor = first?.matches('p') ? first : heading
    anchor.after(figure)
    figure.hidden = false
    const notes: string[] = JSON.parse(figure.dataset.notes!)
    const visible: number[] = JSON.parse(figure.dataset.visible!)
    const highlights: Lesson['highlights'] = JSON.parse(figure.dataset.highlights!)
    const [prev, play, next, reset] = figure.querySelectorAll<HTMLButtonElement>('.actions button')
    const paths = figure.querySelectorAll<HTMLButtonElement>('[data-path]')
    const rows = figure.querySelectorAll<HTMLElement>('.row')
    const nodes = figure.querySelectorAll('[data-node]')
    const edges = figure.querySelectorAll<SVGGElement>('[data-edge]')
    const last = notes.length - 1
    let step = 0
    let timer: number | undefined
    function stop() {
      clearInterval(timer)
      timer = undefined
      play.textContent = step === last ? '重播' : '播放'
    }
    function show(index: number) {
      paths.forEach((button) => button.setAttribute('aria-pressed', 'false'))
      edges.forEach((edge) => edge.classList.remove('trace'))
      step = index
      if (step === last || !timer) stop()
      prev.disabled = step === 0
      next.disabled = step === last
      figure.querySelector('small')!.textContent = `${step + 1} / ${notes.length}`
      figure.querySelector('.note')!.textContent = notes[step]
      rows.forEach((row, i) => (row.hidden = step !== i))
      const count = visible[step] ?? nodes.length
      edges.forEach((edge) => edge.classList.toggle('off', Number(edge.dataset.edge) >= count))
      nodes.forEach((node, i) => {
        node.classList.toggle('off', i >= count)
        node.classList.toggle('hot', (highlights?.[step] ?? [step]).includes(i))
      })
    }
    paths.forEach(
      (button) =>
        (button.onclick = () => {
          stop()
          show(last)
          button.setAttribute('aria-pressed', 'true')
          const path = button.dataset.path!.split(',').map(Number)
          nodes.forEach((node, i) => node.classList.toggle('hot', path.includes(i)))
          edges.forEach((edge, i) => edge.classList.toggle('trace', path.includes(i)))
          const code = button.dataset.code!
          const weight = Number(button.textContent)
          figure.querySelector('.note')!.textContent =
            `权值 ${weight} 的编码是 ${code}。从根出发经过 ${code.length} 条边，对 WPL 的贡献为 ${weight} × ${code.length} = ${weight * code.length}。`
        }),
    )
    prev.onclick = () => {
      stop()
      show(step - 1)
    }
    next.onclick = () => {
      stop()
      show(step + 1)
    }
    reset.onclick = () => {
      stop()
      show(0)
    }
    play.onclick = () => {
      if (timer) return stop()
      if (step === last) show(0)
      play.textContent = '暂停'
      timer = window.setInterval(() => show(step + 1), 2800)
    }
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop()
    }).observe(figure)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop()
    })
    show(0)
  }
}
