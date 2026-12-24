import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
export function writeRedirects(base, articles) {
  for (const { path, legacy } of articles) {
    if (legacy) {
      const dest = resolve('dist', legacy)
      if (
        !dest.startsWith(resolve('dist') + sep) ||
        !/^read\/[a-z0-9-]+\/$/.test(path) ||
        !legacy.endsWith('.html') ||
        existsSync(dest)
      )
        throw Error('Invalid alias ' + legacy)
      mkdirSync(dirname(dest), { recursive: true })
      const url = base + path
      writeFileSync(
        dest,
        `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>HHSTU</title><a href="${url}">打开文章</a><script>location.replace("${url}"+location.search+location.hash)</script><noscript><meta http-equiv="refresh" content="0;url=${url}"></noscript></html>`,
      )
    }
  }
}
