import type { Lesson } from '../types'
export default {
  title: '循环队列 · 下标 0 到 4',
  rows: [
    ['a', 'b', 'c', 'd', '–'],
    ['–', 'b', 'c', 'd', '–'],
    ['–', '–', 'c', 'd', '–'],
    ['–', '–', 'c', 'd', 'e'],
  ],
  highlights: [[0], [1], [2], [2, 4]],
  notes: [
    '入队四次，front = 0，rear = 4。',
    '取走 a，front 前进到 1。',
    '取走 b，front = 2，rear 仍是 4。',
    '写入 e，rear = (4 + 1) % 5 = 0。队内还剩 c、d、e。',
  ],
} satisfies Lesson
