import { test, expect } from '@playwright/test'
import { chapters } from '../scripts/chapters.mjs'
import { tokens } from '../src/lib/tokens.mjs'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('two readers merge bookmarks and visits, clearing history preserves bookmarks', async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  await Promise.all([
    page.goto('read/final-review/#exam'),
    other.goto('read/final-review/#chapter-three'),
  ])
  await Promise.all([page.click('.bookmark'), other.click('.bookmark')])
  for (const tab of [page, other]) await expect(tab.locator('.toc .marked')).toHaveCount(2)
  await Promise.all([page.goto('read/agent-practice/#skills'), other.goto('read/agent-ambition/#scale')])
  await page.goto('resources/')
  await expect(page.locator('.recent a')).toHaveCount(3)
  await page.click('.recent summary')
  await page.click('.recent button')
  await expect(page.locator('.recent')).toBeHidden()
  await expect(page.locator('.saved a')).toHaveCount(2)
  await page.goto('read/final-review/')
  await expect(page.locator('.resume')).toBeHidden()
})

test('recover malformed bookmarks and keep an explicitly empty list', async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => {
    const legacy = 'reader:/HHSTU-INF/' + encodeURI('毛概/毛概期末复习.html')
    localStorage.setItem(legacy + ':marks', '["s0"]')
    localStorage.setItem('reader:final-review:marks', '{')
  })
  await page.goto('read/final-review/#exam')
  await expect(page.locator('.bookmark')).toHaveAttribute('aria-pressed', 'true')
  await page.click('.bookmark')
  await expect(page.locator('.bookmark')).toHaveAttribute('aria-pressed', 'false')
  await page.reload()
  await expect(page.locator('.bookmark')).toHaveAttribute('aria-pressed', 'false')
})

test('temporary bookmark warning survives chapter changes', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw Error('quota')
    }
  })
  await page.goto('read/final-review/#exam')
  await page.click('.bookmark')
  await expect(page.locator('.bookmark')).toContainText('仅本次有效')
  await page.goto('read/final-review/#chapter-three')
  await expect(page.locator('.bookmark')).not.toContainText('仅本次有效')
  await page.goBack()
  await expect(page.locator('.bookmark')).toContainText('仅本次有效')
})

test('continuous reading respects a short target and the page top', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 2000 })
  await page.goto('read/final-review/#chapter-seven')
  await page.click('#mode')
  const current = page.locator('.toc [aria-current=page]')
  await expect(current).toHaveAttribute('href', '#chapter-seven')
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(current).toHaveAttribute('href', '#intro')
})

test('map follows hash and back navigation', async ({ page }) => {
  await page.goto('campus/#services')
  await page.goto('campus/#arrival')
  await expect(page.locator('.choices :checked')).toHaveValue('arrival')
  await page.goBack()
  await expect(page.locator('.choices :checked')).toHaveValue('services')
})

test('resource filtering prevents opening a previous match while waiting', async ({ page }) => {
  await page.goto('resources/all/')
  await page.getByLabel('筛选资源').fill('pptx')
  await expect(page.locator('.grid')).toHaveAttribute('inert', '')
  await expect(page.locator('.attachments')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('.file-row:visible')).toHaveCount(1)
})

test('search symbols in production index and clear old links immediately', async ({ page }) => {
  await page.goto('./')
  await page.click('#search')
  const field = page.locator('dialog input')
  await field.fill('？')
  await expect(page.locator('dialog a[href*="#"]').first()).toBeVisible()
  await field.evaluate((node: HTMLInputElement) => {
    node.value = 'no-results'
    node.dispatchEvent(new Event('input'))
    if (document.querySelector('dialog a')) throw Error('stale result')
  })
  await expect(page.locator('dialog section')).toContainText('没有匹配')
})

test('one bad fragment does not hide good results and loading stops early', async ({ page }) => {
  await page.route('**/pagefind/pagefind.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `
    export function search(){
      return {results:Array.from({length:100},(_,i)=>({data:async()=>{
        document.body.dataset.loaded=String(i+1)
        if (!i) throw Error('unavailable')
        return {meta:{path:'read/final-review/',anchor:'exam',chapter:'test',title:'test',text:'needle',category:'',tags:''}}
      }}))}
    }`,
    }),
  )
  await page.goto('./')
  await page.click('#search')
  await page.fill('dialog input', 'needle')
  await expect(page.locator('dialog a')).toHaveCount(30)
  await expect(page.locator('dialog section')).toContainText('部分全文结果加载失败')
  expect(Number(await page.locator('body').getAttribute('data-loaded'))).toBeLessThanOrEqual(36)
})

test('reject nested or reserved chapters and tokenize symbols', () => {
  const heading = (id: string) => ({
    type: 'heading',
    depth: 2,
    children: [{ type: 'text', value: 'Title {#' + id + '}' }],
  })
  const validate = chapters()
  expect(() => validate({ children: [{ type: 'blockquote', children: [heading('nested')] }] })).toThrow(
    /top-level/,
  )
  expect(() => validate({ children: [heading('mode')] })).toThrow(/unique/)
  expect(() => validate({ children: [heading('valid')] })).not.toThrow()
  for (const symbol of ['？', '🙂', 'λ']) expect(tokens(symbol, true)).toBeTruthy()
})

test('search timeout releases the list and preserves metadata matches', async ({ page }) => {
  await page.route('**/pagefind/pagefind.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'export function search(){return new Promise(()=>{})}',
    }),
  )
  await page.goto('resources/?q=AI')
  await expect(page.locator('output')).toHaveText('全文索引不可用', { timeout: 9000 })
  await expect(page.locator('.grid')).not.toHaveAttribute('inert', '')
  await expect(page.locator('.card:visible')).toHaveCount(2)
})

test('encoded categories and decorative characters', async ({ page }) => {
  await page.goto('resources/?page=-1#%e6%af%9b%e6%a6%82')
  await expect(page.locator('.listing .tag')).toHaveText('毛概')
  await expect(page.locator('.pagination span')).toHaveText('1')
  await page.click('#reset')
  await page.fill('#resource-query', '↗')
  await expect(page.locator('.grid')).not.toHaveAttribute('inert', '')
  await expect(page.locator('.empty')).toBeVisible()
  // 计网综合题正文使用 KB。附件大小中的同一单位不应进入检索。
  await page.fill('#resource-query', 'KB')
  await expect(page.locator('.grid')).not.toHaveAttribute('inert', '')
  await expect(page.locator('.card[href$="/network-exercises/#tcp-window"]')).toBeVisible()
  await expect(page.locator('.file-row:visible')).toHaveCount(0)
})

test('legacy bookmarks and deleted visits are filtered before opening an article', async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => {
    localStorage.setItem(
      'reader:/HHSTU-INF/' + encodeURI('毛概/毛概期末复习.html') + ':marks',
      '["s0","s999"]',
    )
    localStorage.setItem(
      'recent',
      JSON.stringify([...Array(10).keys()].map(String).concat('final-review')),
    )
  })
  await page.goto('resources/')
  await expect(page.locator('.saved a')).toHaveAttribute('href', /#exam$/)
  await expect(page.locator('.recent a')).toHaveCount(1)
  await page.goto('read/final-review/')
  await expect(page.locator('.toc .marked')).toHaveAttribute('href', '#exam')
})

test('clear history pauses progress writes in existing readers', async ({ page, context }) => {
  await page.goto('read/final-review/#exam')
  const library = await context.newPage()
  await library.goto('resources/')
  await library.click('.recent summary')
  await library.click('#clear-history')
  await page.goto('read/final-review/#chapter-three')
  await expect(page.locator('#chapter-three')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('reader:final-review'))).toBeNull()
  await page.reload()
  expect(await page.evaluate(() => localStorage.getItem('reader:final-review'))).toBe('chapter-three')
})

test('storage warning leaves narrow chapter visible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw Error('quota')
    }
  })
  await page.goto('read/agent-practice/#skills')
  await expect(page.locator('.storage-warning')).toContainText('进度')
  await expect(page.locator('.resume')).toBeHidden()
  // 吸顶工具获得焦点不应滚向上一章，尤其不能在错误章节保存书签。
  const before = await page.evaluate(() => scrollY)
  await page.click('.bookmark')
  await expect(page.locator('.storage-warning')).toContainText('书签')
  await expect(page.locator('.toc a.marked')).toHaveAttribute('href', '#skills')
  expect(await page.evaluate(() => scrollY)).toBe(before)
  const toolbar = (await page.locator('.tools').boundingBox())!
  expect((await page.locator('#skills').boundingBox())!.y).toBeGreaterThanOrEqual(
    toolbar.y + toolbar.height,
  )
})

test('map radio selections participate in history', async ({ page }) => {
  await page.goto('campus/#arrival')
  await page
    .locator('.choices label')
    .filter({ has: page.locator('[value=services]') })
    .click()
  await page.goBack()
  await expect(page.locator('.choices :checked')).toHaveValue('arrival')
})

test('calendar supports leap February and resets day on month change', async ({ page }) => {
  await page.route('**/HHSTU-INF/', async (route) => {
    const response = await route.fetch()
    const html = (await response.text())
      .replace(
        /<select aria-label="发布月份"[^>]*>/,
        (tag) => tag + '<option value="2024-02">2024 年 02 月</option>',
      )
      .replace(/data-date="[^"]+"/, 'data-date="2024-02-29"')
    await route.fulfill({ response, body: html })
  })
  await page.goto('./')
  const total = await page.locator('.record').count()
  await page.selectOption('.dates select', '2024-02')
  await expect(page.locator('.dates [data-day]:visible')).toHaveCount(29)
  await page.click('[data-day="2024-02-29"]')
  await expect(page.locator('.record:visible')).toHaveCount(1)
  await page.selectOption('.dates select', { index: 1 })
  await expect(page.locator('.record:visible')).toHaveCount(total)
})
