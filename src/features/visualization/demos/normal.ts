import type { Lesson } from '../types'

// 固定 P、Q、R 的顺序，逐步揭示两个箭头的真值。
export default {
  title: '第 4 行为什么是真？',
  scene: 'normal',
  notes: [
    '第 4 行是 100。先把 P 和 Q 代入内层箭头。',
    '内层 1 → 0 为假。把结果 0 当作外层的前件。',
    '外层 0 → 0 为真。这个行号要写进主析取范式。',
    '要让三个条件在 100 同时为真，给两个 0 加否定，得到 m₄。',
  ],
} satisfies Lesson
