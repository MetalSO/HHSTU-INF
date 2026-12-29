import { gsap } from 'gsap'

// 坐标都是相对原图的位移。把进出场、沿线绘制和数值变化放到同一时间轴，
// 逐步播放、向前拖动和反向拖动时，指针和数据始终对应同一步。
export function animateDiagram(svg: SVGSVGElement, timeline: gsap.core.Timeline, count: number) {
  timeline.to({}, { duration: count - 1 }, 0)
  for (const el of svg.querySelectorAll<SVGElement>('[data-move]')) {
    const moves: [number, number][] = JSON.parse(el.dataset.move!)
    moves.forEach(([x, y], step) => {
      if (!step) gsap.set(el, { x, y })
      else {
        const [fromX, fromY] = moves[step - 1]
        if (x === fromX && y === fromY) return
        // 堆中的父子交换时分两侧绕行，避免数值在中点完全重叠。
        if (el.hasAttribute('data-swap')) {
          const sign = Math.sign(y - fromY)
          timeline.to(el, {
            x: (fromX + x) / 2 + sign * 22, y: (fromY + y) / 2 - Math.sign(x - fromX) * 10,
            ease: 'power1.in', duration: 0.38,
          }, step - 0.88)
          timeline.to(el, { x, y, ease: 'power1.out', duration: 0.38 }, step - 0.5)
        } else timeline.to(el, { x, y, duration: 0.76 }, step - 0.88)
      }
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
  // 选框同时改变位置和大小，能从整列收缩到命中行的单元格。
  for (const rect of svg.querySelectorAll<SVGElement>('[data-regions]')) {
    const regions: Record<string, number>[] = JSON.parse(rect.dataset.regions!)
    regions.forEach((attr, i) => {
      if (i) timeline.to(rect, { attr, duration: 0.76 }, i - 0.88)
    })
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
