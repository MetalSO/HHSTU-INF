import { readFileSync } from 'node:fs'
import { unified } from '@astrojs/markdown-remark'
import { defineConfig } from 'astro/config'
import { chapters } from './scripts/chapters.mjs'
import { compileCourses } from './scripts/compile-courses.mjs'
export default defineConfig({
  site: 'https://metalso.github.io',
  base: '/HHSTU-INF/',
  trailingSlash: 'always',
  integrations: [{
    name: 'typst-courses',
    hooks: {
      'astro:config:setup': ({ command }) => {
        if (command !== 'preview') compileCourses()
      },
      'astro:server:setup': ({ server, logger }) => {
        server.watcher.add(['content/courses', 'typst'])
        server.watcher.on('all', (_, file) => {
          if (!file.endsWith('.typ') && !file.endsWith('judgments.json')) return
          try { compileCourses() } catch (error) { logger.error(String(error)) }
        })
      },
    },
  }],
  markdown: { processor: unified({ remarkPlugins: [[chapters, { schemaVersion: readFileSync(new URL('./scripts/chapters.mjs', import.meta.url),'utf8') }]] }) },
})
