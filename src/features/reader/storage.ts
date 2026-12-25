import { get, list, save } from '../../scripts/storage'

export function legacyKey(path?: string) {
  return path
    ? 'reader:' + document.body.dataset.base + path.split('/').map(encodeURIComponent).join('/')
    : ''
}
export function chapterId(id: string, old: string[]) { return /^s\d+$/.test(id) ? old[Number(id.slice(1))] || '' : id }

// Older versions kept an array. Per-chapter changes are atomic even on immediate navigation.
export function bookmarks(key: string, ids: string[], fallback: string[] = []) {
  const previous = new Set(list(key, fallback))
  return new Set(
    ids.filter((id) => {
      const value = get(key + ':' + id)
      return value === '1' || (value !== '0' && previous.has(id))
    }),
  )
}

// Each visit gets its own key so navigating away never cancels a queued write.
// Pruning removes only older keys, never a concurrent visit to the same article.
export const resetKey = 'reader:history:reset'
const visitPrefix = 'reader:visit:'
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
