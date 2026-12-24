import type { Lesson } from '../types'
export default {
  title: '深度优先与广度优先',
  tree: [
    ['A', 180, 30],
    ['B', 108, 98, 0],
    ['C', 252, 98, 0],
    ['D', 42, 166, 1],
  ],
  highlights: [[0], [0, 1], [0, 1, 3], [0, 1, 3, 2], [0], [0, 1, 2], [0, 1, 2, 3]],
  notes: [
    'DFS 从 A 出发。',
    'A → B，先沿一条分支向下走。',
    'A → B → D，D 没有新的邻居。',
    '回到 A，再访问 C。DFS 顺序为 A B D C。',
    '换成 BFS，队列里先放 A。',
    '取出 A，按字母顺序把 B、C 入队并标记。',
    '取出 B，把 D 排在 C 后面。BFS 顺序为 A B C D。',
  ],
} satisfies Lesson
