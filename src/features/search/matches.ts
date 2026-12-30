export function matches(text: string, q: string) {
  const lower = text.toLowerCase()
  return q.split(/\s+/).every((w) => lower.includes(w))
}

// 从右往左拆开格式和版本，兼容「计网一页速记PDF」等连写。原网址和输入框保留读者的原文。
export function searchQuery(input: string) {
  return input
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (char) => char.normalize('NFKC'))
    .toLowerCase()
    .replace(/(\S)\.?pdf(?=\s|$)/g, '$1 pdf')
    .replace(/(\S)(一页速记|(?<!一页)速记|练习册|完整讲义|(?<!完整)讲义)(?=\s|$)/g, '$1 $2')
    .replace(/(^|\s)计网/g, '$1计算机网络 ')
    .trim().replace(/\s+/g, ' ')
}

// 仅查询课名时仍显示文章。输入版本名时才将对应 PDF 单独列出。
export function matchesEdition(parent: string, edition: string, query: string) {
  return !!query && !matches(parent, query) && matches(parent + ' ' + edition, query)
}
