import type { Resource } from './filter'

// Reuse the static cards so links and downloads work without JavaScript too.
export async function loadCollection(collection: HTMLElement, url: string) {
  const res = await fetch(url)
  if (!res.ok) throw Error('Resource collection unavailable')
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html')
  const source = doc.querySelector('.collection')
  if (!source) throw Error('Missing collection')
  collection.replaceChildren(...source.children)
}

export function readCollection(collection: HTMLElement, site: string) {
  const nodes = new Map<string, HTMLAnchorElement>()
  const items: Resource[] = []
  for (const node of collection.querySelectorAll<HTMLAnchorElement>('a[data-resource]')) {
    const data: Omit<Resource, 'path'> = JSON.parse(node.dataset.resource!)
    const path = node.getAttribute('href')!.split('#')[0].slice(site.length)
    nodes.set(data.id, node)
    items.push({ ...data, path })
  }
  return { items, nodes }
}
