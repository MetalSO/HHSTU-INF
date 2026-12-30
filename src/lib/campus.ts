import { z } from 'astro/zod'
import mapData from '../../content/campus/maps.json'
import placeData from '../../content/campus/places.json'
import faqData from '../../content/campus/faq.json'

const label = z.string().trim().min(1)
const key = z.string().regex(/^[a-z][a-z0-9-]*$/)
const map = z.object({
  id: key,
  title: label,
  hint: label,
  ext: z.enum(['jpg', 'png', 'webp']),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  sideways: z.boolean().default(false),
})
const place = z.object({
  id: key,
  name: label,
  at: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]),
  note: label.optional(),
  aliases: label.optional(),
})
const question = z.object({
  id: key,
  question: label,
  answer: label,
  link: label,
  path: label.regex(/^[a-z][a-z0-9-]*\//),
})
export const maps = map.array().min(1).parse(mapData)
export const placeGroups = z
  .object({ map: key, label, items: place.array().min(1) })
  .array()
  .parse(placeData)

// 坐标以正向展示的原图左上角为原点，换图或录错坐标时在构建阶段报错。
export const places = placeGroups.flatMap((group) => {
  const sheet = maps.find(({ id }) => id === group.map)
  if (!sheet) throw Error('未知地图 ' + group.map)
  return group.items.map(({ id, at: [x, y], ...rest }) => {
    if (x >= sheet.width || y >= sheet.height) throw Error('地点超出地图范围 ' + id)
    return { ...rest, map: sheet.id, id: sheet.id + '-' + id, x: x / sheet.width, y: y / sheet.height }
  })
})
export const groups = z
  .object({ title: label, items: question.array().min(1) })
  .array()
  .parse(faqData)

for (const records of [[...maps, ...places], groups.flatMap((group) => group.items)]) {
  const ids = new Set<string>()
  for (const { id } of records) {
    if (ids.has(id)) throw Error('Duplicate campus anchor: ' + id)
    ids.add(id)
  }
}
