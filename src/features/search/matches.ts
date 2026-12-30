export function matches(text: string, q: string) {
  return q.split(/\s+/).every((w) => text.toLowerCase().includes(w))
}

// 两个搜索入口接受相同的课程简称和连写方式，网址和输入框保留读者的原文。
export function searchQuery(input: string) {
  return input.trim().toLowerCase()
    .replace(/(\S)(一页速记|(?<!一页)速记|练习册|讲义|pdf)(?=\s|$)/g, '$1 $2')
    .replace(/(^|\s)计网(?=\s|$)/g, '$1计算机网络')
}

// 仅查询课名时仍显示文章。输入版本名时才将对应 PDF 单独列出。
export function matchesEdition(parent: string, edition: string, query: string) {
  return !!query && !matches(parent, query) && matches(parent + ' ' + edition, query)
}
