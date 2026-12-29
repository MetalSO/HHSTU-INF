import type { Lesson } from '../types'

// 边上写的是单段长度，橙色路径显示从源点出发的累计距离。
export default {
  title: '应用 29 · 比较从 A 出发的总长度',
  tree: [['A', 32, 110], ['B', 180, 30], ['C', 180, 190], ['D', 328, 110]],
  edges: [
    { from: 0, to: 1, weight: 4 }, { from: 0, to: 2, weight: 1, step: 1 },
    { from: 1, to: 2, weight: 2, step: 2 }, { from: 1, to: 3, weight: 5, step: 3 },
    { from: 2, to: 3, weight: 8 },
  ],
  routes: [[],[0,2],[0,2,1],[0,2,1,3]],
  highlights: [[0],[0,2],[0,2,1],[0,2,1,3]],
  notes: [
    'A 到自身为 0，到 B 暂记 4，到 C 暂记 1。没有直达 D 的边，先记无穷大。',
    '先确定最近的 C，距离为 1。经 C 到 B 是 1 + 2 = 3，到 D 是 1 + 8 = 9。',
    '到 B 走 A、C、B 比直达短，确定为 3。再加 BD 的 5，把 D 从 9 改成 8。',
    '到 D 的最短路径是 A → C → B → D，长度为 8。按 B、C、D 顺序填 3、1、8。',
  ],
} satisfies Lesson
