import { z } from 'astro/zod'
import type { Lesson } from './types'
import { generateHuffman } from './huffman'
const presets = import.meta.glob<Lesson>('./demos/*.ts', { eager: true, import: 'default' })
const directives = z.array(
  z.object({
    type: z.string().regex(/^[a-z][a-z0-9-]*$/),
    chapter: z.string(),
    weights: z.string().optional(),
  }),
)
export function resolveDemos(raw: unknown) {
  return directives.parse(raw).map(({ type, chapter, weights }) => {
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
      (!preset.tree && !preset.rows && !preset.scene) ||
      // 在构建期拦截不存在的端点和越界的播放步骤。
      preset.edges?.some(({ from, to, step }) =>
        !preset.tree?.[from] || !preset.tree[to] ||
        (step !== undefined && (!Number.isInteger(step) || step < 0 || step >= count))
      ) ||
      [preset.visible, preset.rows, preset.bars, preset.highlights].some(
        (rows) => rows && rows.length !== count,
      )
    )
      throw Error('Inconsistent demo steps: ' + type)
    return { chapter, ...preset }
  })
}
