import type { Lesson } from '../types'

// 先显示全部造价，按权值检查。成环的候选边仅在对应步骤显示为虚线。
export default {
  title: '七城修路 · 实线选入，虚线跳过',
  tree: [
    ['A', 25, 116],
    ['B', 93, 32],
    ['C', 93, 200],
    ['D', 180, 116],
    ['E', 267, 32],
    ['F', 267, 200],
    ['G', 335, 116],
  ],
  edges: [
    { from: 0, to: 1, weight: 4, step: 1 },
    { from: 2, to: 3, weight: 5, step: 2 },
    { from: 1, to: 3, weight: 7, step: 3 },
    { from: 0, to: 2, weight: 9, step: 4, skip: true, route: [0, 1, 3, 2] },
    { from: 4, to: 5, weight: 12, step: 5 },
    { from: 1, to: 2, weight: 15, step: 6, skip: true, route: [1, 3, 2] },
    { from: 5, to: 6, weight: 16, step: 7 },
    { from: 4, to: 6, weight: 20, step: 8, skip: true, route: [4, 5, 6] },
    { from: 2, to: 5, weight: 25, step: 9 },
    { from: 1, to: 4, weight: 28 },
    { from: 3, to: 4, weight: 30 },
    { from: 3, to: 5, weight: 32 },
  ],
  highlights: [[], [0, 1], [2, 3], [1, 3], [0, 2], [4, 5], [1, 2], [5, 6], [4, 6], [2, 5], []],
  notes: [
    '细线是候选道路，数字是造价。要连接 7 座城市，选够 6 条就停。',
    '选 AB，造价 4 最小。已选 1 条，共 4。',
    '选 CD，不会形成环。已选 2 条，共 9。',
    '选 BD，左边四座城市已经互通。已选 3 条，共 16。',
    '跳过 AC。沿 A → B → D → C 已经能通，再修 9 就会成环。',
    '选 EF，右边两座城市接通。已选 4 条，共 28。',
    '跳过 BC。已有 B → D → C，省去 15。',
    '选 FG，右边三座城市互通。已选 5 条，共 44。',
    '跳过 EG。已有 E → F → G，省去 20。',
    '选 CF，它是连接左右两块最便宜的路。已选 6 条，共 69。',
    '去掉未选道路，检查 7 个点都能互通。4 + 5 + 7 + 12 + 16 + 25 = 69。',
  ],
} satisfies Lesson
