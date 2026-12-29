import type { Lesson } from '../types'
export default {
  title: '循环队列 · 下标 0 到 4',
  scene: 'queue',
  notes: [
    '入队四次，front = 0，rear = 4。',
    '取走 a，front 前进到 1。',
    '取走 b，front = 2，rear 仍是 4。',
    '下标 4 现在可写。把 e 存进去，队内顺序是 c、d、e。',
    'rear = (4 + 1) % 5 = 0。走出数组末端就从下标 0 重新开始。',
  ],
} satisfies Lesson
