import type { Lesson } from '../types'
export default {
  title: '删除相邻的 x',
  linked: true,
  rows: [
    ['头', 'x', 'x', '3'],
    ['头', 'x', '3'],
    ['头', '3'],
  ],
  highlights: [[1], [1], [0]],
  notes: [
    'p 停在头结点，检查后继。',
    '绕过第一个 x。p 不动，继续检查新的后继。',
    '再绕过一个 x，头结点现在直接指向 3。',
  ],
} satisfies Lesson
