import { unified } from '@astrojs/markdown-remark'
import { defineConfig } from 'astro/config'
import { chapters } from './scripts/chapters.mjs'
export default defineConfig({
  site: 'https://metalso.github.io',
  base: '/HHSTU-INF/',
  trailingSlash: 'always',
  markdown: { processor: unified({ remarkPlugins: [[chapters, { schemaVersion: 2 }]] }) },
})
