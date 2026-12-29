import { z } from 'astro/zod'
import { diagrams, type Lesson } from './types'
import { focusSchema } from './focus'
import { generateHuffman } from './huffman'
const presets = import.meta.glob<Lesson>('./demos/*.ts', { eager: true, import: 'default' })
const directives = z.array(
  z.object({
    type: z.string().regex(/^[a-z][a-z0-9-]*$/),
    chapter: z.string(),
    weights: z.string().optional(),
    derivation: z.object({
      id: z.string().regex(/^[a-z][a-z-]*$/),
      diagram: z.enum(diagrams).nullish(),
      format: z.literal('facts').optional(),
      focus: focusSchema.nullish(),
      indexFrom: z.union([z.literal(0), z.literal(1)]).nullish(),
      title: z.string().min(1),
      frames: z.array(z.tuple([z.string(), z.string(), z.string()])).min(2),
    }).optional(),
  }),
)
export function resolveDemos(raw: unknown) {
  return directives.parse(raw).map(({ type, chapter, weights, derivation }) => {
    // 推导的讲解、图形和纸质版都来自同一份 Typst 帧数据。
    if (type === 'derive' && derivation) {
      return { chapter, derivation, title: derivation.title, notes: derivation.frames.map(f => f[2]) }
    }
    if (type === 'huffman') {
      if (!weights) throw Error('Missing Huffman weights in ' + chapter)
      generateHuffman(weights)
      return { chapter, weights, title: '哈夫曼树 · 每次合并两个最小权值' }
    }
    const preset = presets['./demos/' + type + '.ts']
    if (!preset || weights !== undefined) throw Error('Invalid demo ' + type + ' in ' + chapter)
    const count = preset.notes.length
    if (
      !count ||
      (!preset.tree && !preset.chart && !preset.scene) ||
      // 在构建期拦截不存在的端点和越界的播放步骤。
      preset.edges?.some(({ from, to, step }) =>
        !preset.tree?.[from] || !preset.tree[to] ||
        (step !== undefined && (!Number.isInteger(step) || step < 0 || step >= count))
      ) ||
      (preset.chart && preset.chart.values.some(row => row.length !== preset.chart!.labels.length)) ||
      preset.routes?.some(route => route.some(i => !preset.tree?.[i])) ||
      [preset.visible, preset.chart?.values, preset.highlights, preset.routes].some(
        (rows) => rows && rows.length !== count,
      )
    )
      throw Error('Inconsistent demo steps: ' + type)
    return { chapter, ...preset }
  })
}
