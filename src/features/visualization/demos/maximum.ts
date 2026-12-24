import type { Lesson } from '../types'
export default {
  title: '单笔最大与分组求和',
  rows: [
    ['甲 ①', '甲 ②', '乙'],
    ['甲', '乙'],
    ['甲', '乙'],
  ],
  bars: [
    [6, 6, 10],
    [12, 10],
    [12, 10],
  ],
  highlights: [[2], [0, 1], [0]],
  notes: [
    '比较单笔订单，乙的 10 件最多。',
    'GROUP BY 商品号，再 SUM 数量。甲的两单合计 12 件。',
    '按总量取最大值，12 > 10，结果是甲。',
  ],
} satisfies Lesson
