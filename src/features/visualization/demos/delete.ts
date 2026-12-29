import type { Lesson } from '../types'
export default {
  title: '删除相邻的 x',
  scene: 'delete',
  notes: [
    'p 停在头结点，检查后继。',
    '先保存 q，再把 p 的后继改成 q 的后继。箭头跨过第一个 x。',
    '释放第一个 x。p 留在头结点，继续检查第二个 x。',
    '再绕过一个 x，头结点现在直接指向 3。',
  ],
} satisfies Lesson
