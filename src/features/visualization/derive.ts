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

  // 数组挪动时保留下标；离开查找区间的值变淡，便于辨认剩余区间的位置。
  const columns: number[][] | undefined = svg.dataset.columns ? JSON.parse(svg.dataset.columns) : undefined
  const pitch = columns && columns[0][1] - columns[0][0]
  const shrinking = columns?.some(row => row.length < columns[0].length)
  // 删除重复元素时，同值仍在原下标的那一份应留在原处。
  const initial = columns ? frames[0][0].replaceAll('*', '').split(/\s+/) : []
  const duplicates = new Set(initial.filter((label, i) => initial.indexOf(label) !== i))
  let previous = new Map<string, number>()
  frames.forEach((lines, step) => {
    const current = new Map<string, number>()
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
      const cells = row === 0 && columns?.[step]
      const y = row ? 98 : cells ? 20 : 34
      for (const [i, { label, width, hot }] of tokens.entries()) {
        if (cells && label === '□') continue
        const name = cells && duplicates.has(label) ? label + '@' + i
          : shrinking && cells ? 'cell:' + label : label
        let copy = 0
        while (seen.has(name + ':' + copy)) copy++
        const key = name + ':' + copy
        seen.add(key)
        const target = {
          x: cells ? cells[i] : x + width * scale / 2,
          y, scale: cells ? Math.min(1, (pitch! - 8) / width) : scale, opacity: 1,
        }
        if (cells) current.set(key, target.x)
        x += (width + 2) * scale
        let group = nodes.get(key)
        if (!group) {
          group = makeToken(label, width)
          if (cells) group.dataset.value = label
          nodes.set(key, group)
          gsap.set(group, { ...target, opacity: 0, y: y + 12 })
          gsap.set([...group.children].slice(1), { opacity: 0 })
        }
        const accent = [...group.children].slice(1)
        if (!step) {
          gsap.set(group, target)
          gsap.set(accent, { opacity: Number(hot) })
        } else {
          const from = previous.get(key)
          if (cells && from !== undefined && from !== target.x) {
            // 对换的数分上下两侧绕行，跨过中间值时也不会互相遮住。
            const dy = Math.sign(target.x - from) * 32
            timeline.to(group, { x: target.x, scale: target.scale, duration: 0.76 }, start + 0.12)
              .to(group, { y: y + dy, ease: 'power1.out', duration: 0.38 }, start + 0.12)
              .to(group, { y, ease: 'power1.in', duration: 0.38 }, start + 0.5)
          } else timeline.to(group, { ...target, duration: 0.77 }, start + 0.12)
          timeline.to(accent, { opacity: Number(hot), duration: 0.55 }, start + 0.45)
        }
      }
    })
    // 原符号先退场，为新内容让出阅读空间。
    for (const [key, node] of nodes) {
      if (!seen.has(key)) {
        const inactive = columns && columns[step].length < columns[0].length && previous.has(key)
        timeline.to(node, { opacity: inactive ? 0.26 : 0, duration: 0.28 }, start)
        if (inactive) current.set(key, previous.get(key)!)
      }
    }
    previous = current
  })
  return timeline
}
