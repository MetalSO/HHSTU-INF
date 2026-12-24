import type { TreeNode } from '../types'
export function drawTree(svg: SVGSVGElement, tree: TreeNode[]) {
  function add(parent: SVGElement, name: string, attrs: Record<string, number | string>) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [k, v] of Object.entries(attrs)) element.setAttribute(k, String(v))
    parent.append(element)
    return element
  }
  svg.replaceChildren()
  svg.setAttribute('viewBox', '0 0 360 ' + (Math.max(...tree.map((node) => node[2])) + 30))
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
  return (count: number, hot: number[], trace = false) => {
    svg.querySelectorAll<SVGGElement>('[data-edge]').forEach((edge) => {
      edge.classList.toggle('off', Number(edge.dataset.edge) >= count)
      edge.classList.toggle('trace', trace && hot.includes(Number(edge.dataset.child)))
    })
    svg.querySelectorAll('[data-node]').forEach((node, i) => {
      node.classList.toggle('off', i >= count)
      node.classList.toggle('hot', hot.includes(i))
    })
  }
}
