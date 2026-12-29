import { z } from 'astro/zod'

// 每个选区依次为起始行、起始列、行数、列数。表头独立占一行，不参与计数。
const axis = z.number().int().positive()
export const focusSchema = z.object({
  rows: z.array(z.array(z.string().min(1)).min(2).max(4)).min(3).max(5),
  areas: z.array(z.tuple([axis, axis, axis, axis])),
})
export type FocusTable = z.infer<typeof focusSchema>

export function focusLayout({ rows, areas }: FocusTable, steps: number) {
  const count = rows[0].length
  if (rows.some(row => row.length !== count)) throw Error('图解表格每行列数应相同')
  if (areas.length !== steps) throw Error('表格选区数量与讲解步骤不匹配')
  const width = 348 / count
  const height = 124 / rows.length
  const regions = areas.map(([r, c, h, w]) => {
    if (r + h > rows.length || c + w - 1 > count) throw Error('图解选区超出表格')
    return {
      x: 8 + (c - 1) * width,
      y: r * height + 1,
      width: w * width - 4,
      height: h * height - 2,
    }
  })
  return { width, height, regions }
}
