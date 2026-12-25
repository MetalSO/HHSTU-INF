export const base = import.meta.env.BASE_URL
export const href = (path: string) => base + path.split('/').map(encodeURIComponent).join('/')
export const courseUrl = (id: string) => href('resources/' + id + '/')
export const sections = [
  ['主页', base],
  ['资源中心', base + 'resources/'],
  ['校园导航', base + 'campus/'],
  ['新生答疑', base + 'faq/'],
  ['关于', base + 'about/'],
  ['联系方式', base + 'contact/'],
]

export function categoryId(name: string) {
  if (!name) return 'all'
  return /^(all$|main$|sort$|clear-history$|resource-query$|campus-links$|search$|theme$|reset$|category-)|\s/.test(
    name,
  )
    ? 'category-' + encodeURIComponent(name)
    : name
}
