import { gsap } from 'gsap'
import { animateDiagram } from './sequence'

// 同名符号按出现顺序匹配。行间移项时沿用原来的节点，重复的数字各自独立。
export function deriveTimeline(svg: SVGSVGElement, frames: string[][]) {
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
  const measure = document.createElement('canvas').getContext('2d')!
  measure.font = '600 21px system-ui, sans-serif'
  const nodes = new Map<string, SVGGElement>()
  const ns = 'http://www.w3.org/2000/svg'
  // 沿链行走、补边、改变映射都和下方的式子共享时间坐标。
  const diagram = svg.dataset.diagram
  if (diagram) animateDiagram(svg, timeline, frames.length)
  if (diagram === 'chain' || diagram === 'closure') {
    const runner = svg.querySelector('[data-runner]')!
    const spacing = diagram === 'chain' ? 60 : 145
    for (let step = 1; step < frames.length; step++)
      timeline.to(runner, { x: spacing * step, duration: 0.62 }, step - 1)
    if (diagram === 'closure')
      timeline.from(svg.querySelector('[data-shortcut]')!, { strokeDashoffset: 1, duration: 0.55 }, 1.45)
  }
  if (diagram === 'mapping') {
    timeline.from(svg.querySelector('[data-output=c]')!, {opacity: 0, duration: 0.4}, 0)
      .to(svg.querySelector('[data-redirect]')!, {
        attr: { d: 'M98 62 L262 62 l-8 -5 m8 5 -8 5' }, duration: 0.65,
      }, 0.35)
      .fromTo(svg.querySelectorAll('[data-output] circle'), {strokeWidth: 1.7}, {
        strokeWidth: 4, duration: 0.4, stagger: 0.16,
      }, 1.28)
  }
  function makeToken(label: string, width: number) {
    const group = document.createElementNS(ns, 'g')
    const background = document.createElementNS(ns, 'rect')
    background.setAttribute('x', String(-width / 2))
    background.setAttribute('y', '-21')
    background.setAttribute('rx', '9')
    background.setAttribute('width', String(width))
    background.setAttribute('height', '42')
    const text = document.createElementNS(ns, 'text')
    text.textContent = label
    const emphasis = text.cloneNode(true) as SVGTextElement
    emphasis.classList.add('emphasis')
    group.append(text, background, emphasis)
    svg.append(group)
    return group
  }

  frames.forEach((lines, step) => {
    const seen = new Set<string>()
    const start = step - 1
    lines.forEach((line, row) => {
      const tokens = line.split(/\s+/).filter(Boolean).map(word => {
        const label = word.replace(/^\*/, '')
        const width = measure.measureText(label).width + 14
        return { label, width, hot: word.startsWith('*') }
      })
      const total = tokens.reduce((sum, t) => sum + t.width + 2, 0)
      const scale = Math.min(1, 348 / total)
      let x = 180 - total * scale / 2
      const y = row ? 98 : 34
      for (const { label, width, hot } of tokens) {
        let copy = 0
        while (seen.has(label + ':' + copy)) copy++
        const key = label + ':' + copy
        seen.add(key)
        const target = { x: x + width * scale / 2, y, scale, opacity: 1 }
        x += (width + 2) * scale
        let group = nodes.get(key)
        if (!group) {
          group = makeToken(label, width)
          nodes.set(key, group)
          gsap.set(group, { ...target, opacity: 0, y: y + 12 })
          gsap.set([...group.children].slice(1), { opacity: 0 })
        }
        const accent = [...group.children].slice(1)
        if (!step) {
          gsap.set(group, target)
          gsap.set(accent, { opacity: Number(hot) })
        } else {
          timeline.to(group, { ...target, duration: 0.77 }, start + 0.12)
          timeline.to(accent, { opacity: Number(hot), duration: 0.55 }, start + 0.45)
        }
      }
    })
    // 原符号先退场，为新内容让出阅读空间。
    for (const [key, node] of nodes) {
      if (!seen.has(key)) timeline.to(node, { opacity: 0, duration: 0.28 }, start)
    }
  })
  return timeline
}
