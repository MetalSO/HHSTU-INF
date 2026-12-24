import type { Lesson } from '../types'
export default {
  title: '由先序和中序还原二叉树',
  tree: [
    ['A', 180, 30],
    ['B', 110, 98, 0],
    ['D', 42, 166, 1],
    ['C', 250, 98, 0],
    ['E', 318, 166, 3],
  ],
  visible: [1, 2, 3, 4, 5],
  notes: [
    '先序 ABDCE 从 A 开始。用 A 把中序拆成 DB 和 CE。',
    '左边先序为 BD，先放根 B。',
    '中序 DB 中，D 在 B 左边。',
    '右边先序为 CE，根是 C。',
    '中序 CE 中，E 在 C 右边。后序读作 DBECA。',
  ],
} satisfies Lesson
