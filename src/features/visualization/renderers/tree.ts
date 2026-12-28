import type { Lesson } from '../types'
export function drawTree(svg: SVGSVGElement, lesson: Lesson) {
  const { tree = [], edges = [], notes, visible, highlights } = lesson
  function add(parent: SVGElement, name: string, attrs: Record<string, number | string>) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [k, v] of Object.entries(attrs)) element.setAttribute(k, String(v))
    parent.append(element)
    return element
  }
  svg.replaceChildren()
  svg.setAttribute('viewBox', '0 0 360 ' + (Math.max(...tree.map((node) => node[2])) + 30))
  // 先绘制图的边，再覆盖顶点。权值放在边中点，背景描边让数字保持清晰。
  const links = edges.map(({ from, to, weight }) => {
    const [, x1, y1] = tree[from]
    const [, x2, y2] = tree[to]
    const group = add(svg, 'g', { 'data-link': '' })
    add(group, 'line', { x1, y1, x2, y2, pathLength: 1 })
    if (weight !== undefined)
      add(group, 'text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 }).textContent = String(weight)
    return group
  })
  tree.forEach(([, x, y, parent, bit], i) => {
    if (parent === undefined) return
    const [, px, py] = tree[parent]
    const group = add(svg, 'g', { 'data-edge': Math.max(i, parent), 'data-child': i })
    add(group, 'line', { x1: x, y1: y, x2: px, y2: py, pathLength: 1 })
    if (bit)
      add(group, 'text', { x: (x + px) / 2 + (x < px ? -12 : 12), y: (y + py) / 2 - 4 }).textContent =
        bit
  })
  tree.forEach(([label, x, y]) => {
    const group = add(svg, 'g', { 'data-node': '', transform: 'translate(' + x + ' ' + y + ')' })
    add(group, 'circle', { r: 21 })
    add(group, 'text', { y: 1 }).textContent = label
  })
  return (step: number, trace?: number[]) => {
    const count = visible?.[step] ?? Infinity
    const hot = trace ?? highlights?.[step] ?? [step]
    links.forEach((group, i) => {
      const { step: at = Infinity, weight, skip } = edges[i]
      const pending = step < at
      const hidden = pending ? weight === undefined || step === notes.length - 1 : skip && step > at
      group.classList.toggle('off', !!hidden)
      group.classList.toggle('candidate', pending)
      group.classList.toggle('skipped', !!skip && step === at)
    })
    svg.querySelectorAll<SVGGElement>('[data-edge]').forEach((edge) => {
      edge.classList.toggle('off', Number(edge.dataset.edge) >= count)
      edge.classList.toggle('trace', !!trace && hot.includes(Number(edge.dataset.child)))
    })
    svg.querySelectorAll('[data-node]').forEach((node, i) => {
      node.classList.toggle('off', i >= count)
      node.classList.toggle('hot', hot.includes(i))
    })
  }
}
