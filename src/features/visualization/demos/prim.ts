import type { Lesson } from '../types'

// 每一步仅选一条跨出当前顶点集合的边，最后隐藏候选边。
export default {
  title: '应用 13 · Prim 从 A 向外扩展',
  tree: [['A', 31, 114], ['B', 130, 30], ['C', 130, 198], ['D', 252, 72], ['E', 324, 190]],
  edges: [
    { from: 0, to: 1, weight: 2, step: 1 }, { from: 0, to: 2, weight: 4 },
    { from: 1, to: 2, weight: 1, step: 2 }, { from: 1, to: 3, weight: 5 },
    { from: 2, to: 3, weight: 2, step: 3 }, { from: 2, to: 4, weight: 3 },
    { from: 3, to: 4, weight: 1, step: 4 },
  ],
  highlights: [[0],[0,1],[0,1,2],[0,1,2,3],[0,1,2,3,4]],
  notes: [
    '深色点已经入树。起点 A 只能选 AB 或 AC。',
    'AB 的 2 小于 AC 的 4，接入 B。累计 2。',
    '从 A、B 通向外面的边中，BC 最小。接入 C，累计 3。',
    '此时 AC 两端都在树内。跨出去的 CD 最小，累计 5。',
    '用 DE 接入最后一个点。选了四条边，2 + 1 + 2 + 1 = 6。',
  ],
} satisfies Lesson
