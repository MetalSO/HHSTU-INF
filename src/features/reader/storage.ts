import { get, list, save } from '../../scripts/storage'

export function legacyKey(path?: string) {
  return path
    ? 'reader:' + document.body.dataset.base + path.split('/').map(encodeURIComponent).join('/')
    : ''
}
export function chapterId(id: string, old: string[]) { return /^s\d+$/.test(id) ? old[Number(id.slice(1))] || '' : id }

// 兼容旧版书签数组，单独保存各章的增删，避免多个标签页互相覆盖。
export function bookmarks(key: string, ids: string[], fallback: string[] = []) {
  const previous = new Set(list(key, fallback))
  return new Set(
    ids.filter((id) => {
      const value = get(key + ':' + id)
      return value === '1' || (value !== '0' && previous.has(id))
    }),
  )
}

export const resetKey = 'reader:history:reset'
const visitPrefix = 'reader:visit:'

// 只有历史和书签需要加载文章目录。字号、阅读模式、已删除的书签不触发网络请求。
export function hasReadingRecords() {
  try {
    return list('recent').length > 0 || Object.keys(localStorage).some(key => {
      if (key.startsWith(visitPrefix)) return true
      if (!key.startsWith('reader:')) return false
      if (key.endsWith(':marks')) return list(key).length > 0
      return key.includes(':marks:') && get(key) === '1'
    })
  } catch {
    return false
  }
}

// 每次访问单独写入，合并时保留最近的十篇，避免误删其他标签页刚写入的进度。
export function recentIds(valid: Set<string>, visit?: string): string[] {
  const seen = new Set<string>()
  try {
    if (visit) save(visitPrefix + (performance.timeOrigin + performance.now()) + ':' + visit, visit)
    const visits = Object.keys(localStorage).filter((key) => key.startsWith(visitPrefix))
    const time = (key: string) => Number(key.split(':')[2])
    visits.sort((a, b) => time(b) - time(a) || b.localeCompare(a))
    for (const key of visits) {
      const id = get(key)
      if (valid.has(id) && seen.size < 10 && !seen.has(id)) seen.add(id)
      else if (visit) localStorage.removeItem(key)
    }
  } catch {}
  for (const id of list('recent')) {
    if (seen.size === 10) break
    if (valid.has(id)) seen.add(id)
  }
  return [...seen]
}

export function clearHistory() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (
        key.startsWith(visitPrefix) ||
        /^reader:[a-z][a-z0-9-]*$/.test(key) ||
        (key.startsWith('reader:' + document.body.dataset.base) && key.endsWith('.html'))
      ) {
        localStorage.removeItem(key)
      }
    }
    localStorage.removeItem('recent')
    localStorage.setItem(resetKey, String(Date.now()))
    return true
  } catch {
    return false
  }
}
