export function get(key: string) {
  try { return localStorage.getItem(key) ?? '' } catch { return '' }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
export function list(key: string, fallback: string[] = []): string[] {
  try {
    const value = JSON.parse(get(key))
    if (Array.isArray(value) && value.every((v) => typeof v === 'string')) return value
  } catch {}
  return fallback
}

let dismiss: number
export function warnStorage(message: string) {
  let notice = document.querySelector<HTMLElement>('.storage-warning')
  if (!notice) {
    notice = document.createElement('div')
    notice.className = 'storage-warning'
    notice.setAttribute('role', 'status')
    document.body.append(notice)
  }
  notice.textContent = message
  clearTimeout(dismiss)
  dismiss = window.setTimeout(() => notice.remove(), 4500)
}

export function saveSetting(key: string, value: string) {
  if (save(key, value)) return true
  warnStorage(
    key.startsWith('reader:') && !key.endsWith(':mode') ? '阅读进度未能保存' : '设置仅本次有效',
  )
  return false
}
