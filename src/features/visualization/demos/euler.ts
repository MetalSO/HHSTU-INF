import type { Lesson } from '../types'

// 两个三角形共用 O。逐边画出一条欧拉回路，保留已经走过的边。
export default {
  title: '一笔画完两圈，为什么不能只过每个点一次？',
  tree: [
    ['O', 180, 94], ['A', 54, 30], ['B', 54, 158],
    ['C', 306, 30], ['D', 306, 158],
  ],
  showCandidates: true,
  edges: [
    { from: 0, to: 1, step: 1 },
    { from: 1, to: 2, step: 2 },
    { from: 2, to: 0, step: 3 },
    { from: 0, to: 3, step: 4 },
    { from: 3, to: 4, step: 5 },
    { from: 4, to: 0, step: 6 },
  ],
  highlights: [[0], [1], [2], [0], [3], [4], [0]],
  notes: [
    '从公共点 O 出发。沿细线走，走过的边会变粗。',
    '从 O 到 A。A 只有两条边，下一步只能去 B。',
    '沿 AB 到 B。还剩一条边可以离开 B。',
    '回到 O，左圈走完。此时已经第二次经过 O。',
    '从 O 到 C，开始走右圈。',
    '从 C 到 D，最后一条边通向 O。',
    '六条边恰好各走一次，构成欧拉回路。两圈之间必须经过 O，所以没有哈密顿回路。',
  ],
} satisfies Lesson
