import { gsap } from 'gsap'

// 坐标都是相对原图的位移。把进出场、沿线绘制和数值变化放到同一时间轴，
// 逐步播放、向前拖动和反向拖动时，指针和数据始终对应同一步。
export function animateDiagram(svg: SVGSVGElement, timeline: gsap.core.Timeline, count: number) {
  timeline.to({}, { duration: count - 1 }, 0)
  for (const el of svg.querySelectorAll<SVGElement>('[data-move]')) {
    const moves: [number, number][] = JSON.parse(el.dataset.move!)
    moves.forEach(([x, y], step) => {
      if (!step) gsap.set(el, { x, y })
      else if (x !== moves[step - 1][0] || y !== moves[step - 1][1])
        timeline.to(el, { x, y, duration: 0.76 }, step - 0.88)
    })
  }
  for (const el of svg.querySelectorAll<SVGElement>('[data-window]')) {
    // 左端点为首次出现的步骤，右端点为首次消失的步骤，省略则保留到最后。
    const [first, end] = el.dataset.window!.split(' ').map(Number)
    if (first) {
      gsap.set(el, { opacity: 0 })
      timeline.to(el, { opacity: 1, duration: 0.45 }, first - 0.5)
    }
    if (end && end < count) timeline.to(el, { opacity: 0, duration: 0.4 }, end - 1)
  }
  for (const path of svg.querySelectorAll<SVGElement>('[data-draw]')) {
    gsap.set(path, { strokeDasharray: 1, strokeDashoffset: 1 })
    timeline.to(path, { strokeDashoffset: 0, duration: 0.78 }, Number(path.dataset.draw) - 0.94)
  }
  for (const bar of svg.querySelectorAll<SVGElement>('[data-heights]')) {
    const heights: number[] = JSON.parse(bar.dataset.heights!)
    heights.forEach((height, i) => {
      const attr = { height, y: 155 - height }
      if (!i) gsap.set(bar, { attr })
      else timeline.to(bar, { attr, duration: 0.76 }, i - 0.88)
    })
  }
}
