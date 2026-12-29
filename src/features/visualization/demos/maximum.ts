import type { Lesson } from '../types'
export default {
  title: '单笔最大与分组求和',
  scene: 'maximum',
  notes: [
    '比较单笔订单，乙的 10 件最多。',
    'GROUP BY 商品号，再 SUM 数量。甲的两单合计 12 件。',
    '按总量取最大值，12 > 10，结果是甲。',
  ],
} satisfies Lesson
