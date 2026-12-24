import type { TreeNode, Lesson } from './types'

export function generateHuffman(input: string) {
  const tokens = input.trim().split(/[,，\s]+/)
  if (
    tokens.length < 2 ||
    tokens.length > 6 ||
    tokens.some((t) => !/^\d{1,2}$/.test(t) || Number(t) < 1)
  )
    throw Error('请输入 2 到 6 个 1–99 的整数，用逗号分隔。')
  const weights = tokens.map(Number)
  const tree: TreeNode[] = weights.map((w) => [String(w), 0, 0])
  const pending = weights.map((_, i) => i)
  const children = new Map<number, number[]>()
  const costs: number[] = []
  const notes: string[] = []
  const highlights: number[][] = []
  const visible: number[] = []
  const value = (i: number) => Number(tree[i][0])
  let action = ''
  while (pending.length > 1) {
    pending.sort((a, b) => value(a) - value(b) || a - b)
    const pair = pending.splice(0, 2)
    const [a, b] = pair.map(value)
    visible.push(tree.length)
    highlights.push(pair)
    notes.push(action + '选取最小的两个权值 ' + a + ' 和 ' + b + '。')
    const parent = tree.length
    children.set(parent, pair)
    pair.forEach((index, bit) => {
      tree[index][3] = parent
      tree[index][4] = String(bit)
    })
    costs.push(a + b)
    action = a + ' + ' + b + ' = ' + (a + b) + '。'
    tree.push([String(a + b), 0, 0])
    pending.push(parent)
  }
  const root = pending[0]
  const leaves: { index: number; code: string; path: number[]; weight: number }[] = []
  function layout(i: number, path: number[], code: string): number {
    const pair = children.get(i)
    tree[i][2] = 26 + path.length * 64
    const next = [...path, i]
    if (!pair) {
      tree[i][1] = 30 + (leaves.length * 300) / (weights.length - 1)
      leaves.push({ index: i, code, path: next, weight: value(i) })
    } else tree[i][1] = (layout(pair[0], next, code + '0') + layout(pair[1], next, code + '1')) / 2
    return tree[i][1]
  }
  layout(root, [], '')
  const wpl = costs.reduce((sum, n) => sum + n, 0)
  visible.push(tree.length, tree.length)
  highlights.push(
    [root],
    leaves.map((l) => l.index),
  )
  notes.push(
    action + 'WPL = ' + costs.join(' + ') + ' = ' + wpl + '。',
    '按码长验算，' +
      leaves.map((l) => l.weight + ' × ' + l.code.length).join(' + ') +
      ' = ' +
      wpl +
      '。',
  )
  const lesson: Lesson = { title: '哈夫曼树', notes, tree, visible, highlights }
  return { lesson, leaves, wpl }
}
