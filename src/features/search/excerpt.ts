// 文本和标记分开创建。搜索词不参与 HTML 解析，连写时优先标出较长的完整词组。
export function highlight(text: string, query: string, limit?: number) {
  const fragment = document.createDocumentFragment()
  const lower = text.toLowerCase()
  const words = [...new Set(query.split(/\s+/).filter(Boolean))].sort((a, b) => b.length - a.length)
  let start = 0
  if (limit) {
    // 标题里的词可能不在正文中，摘要围绕首个实际命中位置展开。
    const first = words.reduce((min, word) => {
      const index = lower.indexOf(word)
      return index === -1 ? min : Math.min(min, index)
    }, Infinity)
    if (Number.isFinite(first)) start = Math.max(0, first - 20)
  }
  const end = limit ? Math.min(text.length, start + limit) : text.length
  if (start) fragment.append('…')
  let plain = start
  for (let i = start; i < end;) {
    const word = words.find((w) => lower.startsWith(w, i) && i + w.length <= end)
    if (!word) {
      i++
      continue
    }
    const mark = document.createElement('mark')
    mark.textContent = text.slice(i, i + word.length)
    fragment.append(text.slice(plain, i), mark)
    i += word.length
    plain = i
  }
  fragment.append(text.slice(plain, end), end < text.length ? '…' : '')
  return fragment
}

export function excerpt(text: string, query: string) {
  const detail = document.createElement('small')
  detail.append(highlight(text, query, 80))
  return detail
}
