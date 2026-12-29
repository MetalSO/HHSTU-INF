import type { Lesson } from '../types'
export default {
  title: '把一次改稿变成可重复的评测',
  scene: 'evals',
  notes: [
    '留一篇带日期和地点的通知，作为每次都用的样例。',
    '约定摘要不超过 80 字，且日期和地点都要准确。',
    '这次摘要只有 46 字，却漏了地点。记录为未通过。',
    '补充地点核对要求，再用同一篇通知复测，并检查原来通过的样例。',
  ],
} satisfies Lesson
