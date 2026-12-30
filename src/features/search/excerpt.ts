// 摘要围绕正文中实际出现的关键词展开，标题里的词可能不在正文中。
export function excerpt(text: string, query: string) {
  const p = document.createElement('small')
  const lower = text.toLowerCase()
  const words = [...new Set(query.split(/\s+/))].sort((a, b) => b.length - a.length)
  const first = Math.min(...words.map(word => lower.indexOf(word)).filter(at => at >= 0))
  const start = Number.isFinite(first) ? Math.max(0, first - 20) : 0
  const end = Math.min(text.length, start + 80)
  if (start) p.append('…')
  let plain = start
  for (let i = start; i < end;) {
    const word = words.find(w => lower.startsWith(w, i) && i + w.length <= end)
    if (!word) {
      i++
      continue
    }
    const mark = document.createElement('mark')
    mark.textContent = text.slice(i, i + word.length)
    p.append(text.slice(plain, i), mark)
    i += word.length
    plain = i
  }
  p.append(text.slice(plain, end), end < text.length ? '…' : '')
  return p
}
