import type { Lesson } from '../types'
export default {
  title: '头插法逆置链表',
  scene: 'reverse',
  notes: [
    '先断开头结点，p 指向 1。图中显示新链表。',
    '保存后继 2，把 1 插到表头。',
    '保存后继 3，把 2 插到 1 前面。',
    '把 3 插到 2 前面。p 为空，逆置完成。',
  ],
} satisfies Lesson
