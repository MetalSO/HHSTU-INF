import type { Resource } from './filter'

// 在离线文档中校验列表，避免错误页或半份 HTML 覆盖当前内容。
async function fetchCollection(url: string, site: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error('资源列表请求失败')
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html')
  const source = doc.querySelector<HTMLElement>('.collection')
  const grid = source?.querySelector(':scope > .grid')
  const files = source?.querySelector(':scope > .attachments')
  if (!source || !grid || !files?.querySelector(':scope > summary small')) throw Error('资源列表不完整')
  const data = readCollection(source, site)
  if (!data.items.length) throw Error('资源列表为空')
  return { grid, files, ...data }
}

// 输入新关键词可复用同一请求。退出搜索时主动取消，超时也要恢复可操作的界面。
export function requestCollection(url: string, site: string) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  const result = fetchCollection(url, site, controller.signal).finally(() => clearTimeout(timeout))
  return { result, cancel: () => controller.abort() }
}

export function readCollection(collection: HTMLElement, site: string) {
  const nodes = new Map<string, HTMLAnchorElement>()
  const items: Resource[] = []
  for (const node of collection.querySelectorAll<HTMLAnchorElement>('a[data-resource]')) {
    const data: Omit<Resource, 'path'> = JSON.parse(node.dataset.resource!)
    const href = node.getAttribute('href')
    const item = node.closest('.resource-item')
    if (
      !href?.startsWith(site) || !data.id || nodes.has(data.id) || typeof data.title !== 'string' ||
      !Array.isArray(data.tags) || typeof data.date !== 'string' || typeof data.search !== 'string' ||
      (data.editions !== undefined && (!Array.isArray(data.editions) ||
        data.editions.some(entry => !entry?.key || typeof entry.text !== 'string'))) ||
      (data.date ? !item?.querySelector('.other-hits') || !node.querySelector('.chapter-hit') : !node.matches('.file-row'))
    ) throw Error('资源条目不完整或重复')
    nodes.set(data.id, node)
    items.push({ ...data, path: href.split('#')[0].slice(site.length) })
  }
  return { items, nodes }
}
