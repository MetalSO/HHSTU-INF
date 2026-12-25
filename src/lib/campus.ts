import { z } from 'astro/zod'
import mapData from '../../content/campus/maps.json'
import stationData from '../../content/campus/stations.json'
import faqData from '../../content/campus/faq.json'

const label = z.string().trim().min(1)
const key = z.string().regex(/^[a-z][a-z0-9-]*$/)
const map = z.object({ id: key, title: label, hint: label, ext: z.enum(['jpg', 'png', 'webp']) })
const question = z.object({
  id: key,
  question: label,
  answer: label,
  link: label,
  path: label.regex(/^[a-z][a-z0-9-]*\//),
})
export const maps = map.array().min(1).parse(mapData)
export const stations = z.tuple([label, label]).array().parse(stationData)
export const groups = z
  .object({ title: label, items: question.array().min(1) })
  .array()
  .parse(faqData)

for (const records of [maps, groups.flatMap((group) => group.items)]) {
  const ids = new Set<string>()
  for (const { id } of records) {
    if (ids.has(id)) throw Error('Duplicate campus anchor: ' + id)
    ids.add(id)
  }
}
