import { readFileSync } from 'node:fs'
import { unified } from '@astrojs/markdown-remark'
import { defineConfig } from 'astro/config'
import { chapters } from './scripts/chapters.mjs'
export default defineConfig({
  site: 'https://metalso.github.io',
  base: '/HHSTU-INF/',
  trailingSlash: 'always',
  markdown: { processor: unified({ remarkPlugins: [[chapters, { schemaVersion: readFileSync(new URL('./scripts/chapters.mjs', import.meta.url),'utf8') }]] }) },
})
