import courses from '../content/courses.json' with { type: 'json' }
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('search Chinese text and open chapter', async ({ page }) => {
  await page.goto('resources/')
  await page.getByLabel('筛选资源').fill('社会主义改造')
  await expect(page.locator('.card:visible')).toHaveCount(1)
  await page.locator('#search').click()
  await page.locator('dialog input').fill('社会主义改造理论')
  await page.locator('dialog a[href$="#chapter-three"]').click({ timeout: 6000 })
  await expect(page.locator('#chapter-three')).toBeInViewport()
  await expect(page.locator('.body h2:visible')).toHaveCount(1)
  await page.locator('#mode').click()
  await expect(page.locator('.body h2:visible')).toHaveCount(10)
})
test('legacy link, mobile bookmark and resume', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('毛概/毛概期末复习.html#s4')
  await expect(page.locator('#chapter-three')).toBeInViewport()
  await page.locator('.bookmark').click()
  await page.goto('read/final-review/')
  await page.locator('.resume').click()
  await expect(page.locator('.bookmark')).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
test('HTML works without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  await page.goto('read/final-review/')
  await expect(page.locator('.body h2:visible')).toHaveCount(10)
  await expect(page.locator('.files a')).toHaveCount(2)
  await page.goto('read/agent-practice/')
  await expect(page.locator('.files a')).toHaveCount(0)
  await expect(page.locator('.body h2:visible')).toHaveCount(10)
  await page.close()
})
test('blocked storage does not prevent reading', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('disabled')
      },
    }),
  )
  await page.goto('read/final-review/#exam')
  await expect(page.locator('#exam')).toBeInViewport()
  await page.locator('.pager a').last().click()
  await expect(page.locator('#intro-course')).toBeInViewport()
})
test('history, PDF and attachments', async ({ page }) => {
  await page.goto('read/final-review/#chapter-two')
  await expect(page.locator('#chapter-two')).toBeInViewport()
  await page.locator('.return').click()
  await page.locator('.recent summary').click()
  await expect(page.locator('.recent a')).toHaveAttribute('href', /final-review\/#chapter-two$/)
  const pdf = page.locator('.asset').filter({ hasText: '概论1复习大纲' }).getByText('预览')
  const response = await page.request.get((await pdf.getAttribute('href'))!)
  expect((await response.body()).subarray(0, 4).toString()).toBe('%PDF')
  await page.getByLabel('筛选资源').fill('pptx')
  await expect(page.locator('.file-row:visible')).toHaveCount(1)
  const download = page.waitForEvent('download')
  await page.locator('.file-row:visible').click()
  expect((await download).suggestedFilename()).toContain('.pptx')
})
test('filter by tag and reset', async ({ page }) => {
  await page.goto('resources/')
  await page.locator('.categories').getByText('AI').click()
  await page.getByRole('button', { name: '智能体', exact: true }).click()
  await expect(page.locator('.card:visible')).toHaveCount(2)
  await expect(page.locator('.file-row:visible')).toHaveCount(0)
  await page.getByText('全部标签').click()
  await expect(page.locator('.card:visible')).toHaveCount(2)
})

test('search inside a book without the legacy footer', async ({ page }) => {
  await page.goto('read/final-review/#exam')
  await page.keyboard.press('k')
  await page.locator('dialog input').fill('社会主义改造理论')
  await page.locator('dialog a[href$="#chapter-three"]').click({ timeout: 6000 })
  await expect(page.locator('dialog')).toBeHidden()
  await expect(page.locator('#chapter-three')).toBeInViewport()
  await expect(page.locator('footer')).toHaveCount(0)
  await expect(page).toHaveURL(/#chapter-three$/)
  await expect(page.locator('#chapter-three')).toBeVisible()
})

test('bookmarks survive navigation and can be removed', async ({ page }) => {
  await page.goto('read/final-review/#exam')
  await page.locator('.bookmark').click()
  await page.locator('.return').click()
  await page.locator('.saved summary').click()
  await page.locator('.saved a').click()
  await expect(page.locator('#exam')).toBeInViewport()
  await page.locator('.bookmark').click()
  await page.goBack()
  await expect(page.locator('.saved')).toBeHidden()
})

test('reset combined filters and handle unavailable index on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.route('**/pagefind/**', (route) => route.abort())
  await page.goto('./#AI')
  await page.locator('[data-filter="智能体"]').click()
  await page.getByLabel('筛选资源').fill('pptx')
  await expect(page.locator('output')).toContainText('全文索引不可用')
  await expect(page.locator('#reset')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.locator('#reset').click()
  await expect(page.locator('.subject:visible')).toHaveCount(courses.length)
  await expect(page.locator('.card:visible, .file-row:visible')).toHaveCount(0)
  await expect(page.getByLabel('筛选资源')).toBeFocused()
})

test('keyboard search opens a result without a pointer', async ({ page }) => {
  await page.goto('./')
  await page.keyboard.press('k')
  const field = page.locator('dialog input')
  await field.fill('社会主义改造理论')
  const result = page.locator('dialog a').first()
  await expect(result).toHaveAttribute('href', /#chapter-three$/)
  await field.press('ArrowDown')
  await expect(result).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#chapter-three')).toBeInViewport()
})

test('narrow reader toolbar stays above bookmarked chapter at maximum font size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('read/final-review/#chapter-three')
  await page.locator('.bookmark').click()
  for (let i = 0; i < 9; i++) await page.locator('#plus').click()
  await expect(page.locator('#plus')).toBeDisabled()
  await page.reload()
  await expect(page.locator('.bookmark')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#plus')).toBeDisabled()
  const tools = await page.locator('.tools').boundingBox()
  const chapter = await page.locator('#chapter-three').boundingBox()
  expect(tools!.height).toBeLessThan(60)
  expect(chapter!.y).toBeGreaterThanOrEqual(tools!.y + tools!.height)
})

test('home shortcuts open the selected map and course', async ({ page }) => {
  await page.goto('./')
  await page.getByText('新生报到路线', { exact: true }).click()
  await expect(page.locator('.arrival img')).toBeVisible()
  await page.locator('.logo').click()
  await page.getByText('公共课复习', { exact: true }).click()
  await expect(page.locator('.card:visible')).toHaveCount(1)
  await expect(page.locator('.file-row:visible')).toHaveCount(2)
})

test('campus maps on mobile and desktop', async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    await page.goto('resources/')
    await page.getByRole('navigation').getByRole('link', { name: '校园导航' }).click()
    await expect(page.locator('.campus img')).toBeVisible()
    await page.getByRole('radio', { name: '新生路线' }).check()
    const route = page.locator('.arrival img')
    await expect(route).toBeVisible()
    const box = (await route.boundingBox())!
    const sheet = (await page.locator('.arrival .sheet').boundingBox())!
    expect(box.width).toBeCloseTo(sheet.width, 0)
    expect(box.height).toBeCloseTo(sheet.height, 0)
    expect(box.width / box.height).toBeCloseTo(1794 / 1280)
    await page.getByRole('button', { name: '放大' }).click()
    expect((await route.boundingBox())!.width).toBeCloseTo(box.width * 1.5, 0)
    await page.getByRole('button', { name: '重置缩放' }).click()
    await page.getByRole('radio', { name: '快递与食堂' }).check()
    await expect(page.locator('.services img')).toBeVisible()
    await expect(page.getByText('顺丰')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('resource categories and freshman FAQ navigation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./')
  const tabs = page.locator('.tabs')
  await expect(tabs.locator('a')).toHaveText(['主页', '资源中心', '校园导航', '新生答疑', '关于', '联系方式'])
  expect(await tabs.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBeTruthy()
  await expect(tabs.locator('[aria-current]')).toHaveText('主页')
  await tabs.getByText('资源中心').click()
  await expect(page.locator('.subject:visible')).toHaveCount(courses.length)
  await expect(page.locator('.card:visible, .file-row:visible')).toHaveCount(0)
  await page.locator('.categories').getByText('毛概').click()
  await expect(page.locator('.card:visible')).toHaveCount(1)
  await expect(page.locator('.file-row:visible')).toHaveCount(2)
  await page.locator('#reset').click()
  await page.locator('.categories').getByText('AI').click()
  await expect(page.locator('.card:visible')).toHaveCount(2)
  await expect(page.locator('.file-row:visible')).toHaveCount(0)
  await tabs.getByText('新生答疑').click()
  await page.getByText('食堂和快递站在哪里？').click()
  await page.getByText('查看快递与食堂').click()
  await expect(page.locator('.services img')).toBeVisible()
})

test('about links and page headers', async ({ page }) => {
  await page.setViewportSize({ width: 801, height: 640 })
  await page.goto('resources/')
  await expect(page.locator('#search')).toBeVisible()
  const search = (await page.locator('#search').boundingBox())!
  expect(search.x + search.width).toBeLessThan((await page.locator('.tabs').boundingBox())!.x)
  await page.setViewportSize({ width: 320, height: 640 })
  for (const name of ['主页', '校园导航', '新生答疑', '关于']) {
    await page.locator('.tabs').getByText(name).click()
    if (name === '主页') await expect(page.locator('.hero h1')).toHaveText('你好，黄科大。')
    else await expect(page.locator('.hero .tag')).toContainText(name)
    await expect(page.locator('.tabs [aria-current]')).toHaveText(name)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  }
  const intro = page.locator('.bio .intro')
  await expect(intro.getByRole('link', { name: '关于作者' })).toHaveAttribute('href', 'https://metalso.github.io/about/')
  await expect(intro.getByRole('link', { name: 'GitHub 主页' })).toHaveAttribute('href', 'https://github.com/MetalSO')
  await expect(page.locator('.chronology time').first()).toBeVisible()
  await page.locator('.tabs').getByText('联系方式').click()
  await expect(page.locator('.tabs [aria-current]')).toHaveText('联系方式')
  await expect(page.getByRole('link', { name: /疑问与建议/ })).toHaveAttribute('href', 'mailto:oweo0@qq.com')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await expect(page.getByRole('link', { name: /作者 GitHub/ })).toHaveAttribute('href', 'https://github.com/MetalSO')
})

test('homepage navigation fits at every breakpoint', async ({ page }) => {
  // 只测各断点的最终布局，避免在 CI 中反复等待导航过渡和首屏 WebGL 渲染。
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  for (const width of [320, 375, 401, 460, 461, 501, 601, 768, 801, 981, 1101, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    const tabs = page.locator('.tabs')
    const box = (await tabs.boundingBox())!
    const search = (await page.locator('#search').boundingBox())!
    const theme = (await page.locator('#theme').boundingBox())!
    if (width <= 600) {
      expect(Math.max(search.y + search.height, theme.y + theme.height)).toBeLessThanOrEqual(box.y)
    } else {
      expect(search.x + search.width).toBeLessThanOrEqual(box.x)
      expect(box.x + box.width).toBeLessThanOrEqual(theme.x)
    }
    expect(await tabs.evaluate(e => e.scrollWidth <= e.clientWidth)).toBeTruthy()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    expect(await page.locator('.hero h1').evaluate(h => h.scrollWidth <= h.clientWidth)).toBeTruthy()
  }
})

test('homepage interactions work and theme follows users across pages', async ({ page }) => {
  // 光晕在页面初始化时读取动态偏好，交互用例独立加载正常动画。
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 800 })
  await page.goto('./')
  await expect(page.locator('.hero .landscape')).toBeVisible()
  await expect(page.locator('.logo img')).toHaveAttribute('src', /\/cat-small\.webp$/)
  await expect(page.locator('.logo img')).toHaveJSProperty('naturalWidth', 112)
  await expect(page.locator('.hero a')).toHaveText(['校园地图', '报到路线', '学习资料'])
  const cat = page.getByRole('button', { name: '摸摸小黑猫' })
  await cat.click()
  await expect(cat.getByText('喵！')).toBeVisible()
  await cat.click()
  await expect(cat.getByText('喵！')).toBeHidden()
  await page.mouse.move(240, 180)
  await expect(page.locator('.halo')).toHaveClass(/lit/)
  await page.locator('#theme').click()
  await page.locator('.tabs').getByText('资源中心').click()
  await expect(page.locator('#theme')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('resource sort, filtering and pagination', async ({ page }) => {
  await page.goto('resources/#all')
  await expect(page).toHaveURL(/resources\/all\//)
  await expect(page.locator('footer')).toHaveCount(0)
  const total = (await (await page.request.get('resources.json')).json()).length
  await expect(page.locator('.pagination p')).toHaveText(`第 1 页 / 共 ${Math.ceil(total / 12)} 页 · 12 项/页`)
  await expect(page.locator('.pagination .prev')).toBeDisabled()
  await expect(page.locator('.pagination .next')).toBeEnabled()
  const cards = page.locator('.card:visible')
  const dates = () => cards.locator('time').evaluateAll(nodes => nodes.map(node => node.dateTime))
  const original = await dates()
  await page.locator('#sort').selectOption('old')
  expect(await dates()).toEqual([...original].sort())
  await page.locator('#sort').selectOption('new')
  expect(await dates()).toEqual([...original].sort().reverse())
  await page.locator('#sort').selectOption('default')
  expect(await dates()).toEqual(original)
  await page.locator('#reset').click()
  await page.locator('.categories').getByText('毛概').click()
  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toHaveCSS('grid-column-start', 'auto')
  // 在线阅读与配套资料独立计数，避免把两个附件算成三篇文章。
  await expect(page.locator('.stats')).toHaveText('1 篇')
  await expect(page.locator('.attachments > summary')).toContainText('2 份')
})

test('paginate articles and files together, reset on filtering', async ({ page }) => {
  const catalog = await (await page.request.get('resources.json')).json()
  const posts = catalog.filter((item:{path:string})=>item.path.startsWith('read/')).length
  const onPage = (n:number)=> Math.min(12,Math.max(0,posts-(n-1)*12))
  const filesOnPage = (n:number)=>Math.min(12,catalog.length-(n-1)*12)-onPage(n)
  const last=Math.ceil(catalog.length/12)
  expect(last).toBeGreaterThan(1)
  await page.goto('resources/#all')
  await expect(page.locator('.card:visible')).toHaveCount(onPage(1))
  await expect(page.locator('.file-row:visible')).toHaveCount(filesOnPage(1))
  await page.locator('.pagination .next').click()
  await expect(page.locator('.card:visible')).toHaveCount(onPage(2))
  await expect(page.locator('.file-row:visible')).toHaveCount(filesOnPage(2))
  await expect(page).toHaveURL(/page=2/)
  await page.reload()
  await expect(page.locator('.pagination span')).toHaveText('2')
  await page.goto('resources/?page=999')
  await expect(page.locator('.pagination span')).toHaveText(String(last))
  await expect(page.locator('.pagination .next')).toBeDisabled()
  await page.locator('.pagination .prev').click()
  await expect(page.locator('.card:visible')).toHaveCount(onPage(last-1))
  await page.locator('.pagination .next').click()
  await page.getByLabel('筛选资源').fill('pptx')
  await expect(page.locator('.pagination p')).toContainText('第 1 页 / 共 1 页')
  await expect(page.locator('.file-row:visible')).toHaveCount(1)
})

test('mobile shortcuts, map controls and reading introduction fit the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./')
  const shortcuts = page.locator('.quick-links a')
  await expect(shortcuts).toHaveCount(3)
  for (const link of await shortcuts.all()) await expect(link).toBeInViewport({ ratio: 1 })
  await shortcuts.nth(1).click()
  await expect(page.locator('.arrival img')).toBeVisible()
  // Fractional offsets can report a 44px control as 43.999969px.
  for (const control of await page.locator('.tabs a, .arrival .zoom button').all())
    expect(Number((await control.boundingBox())!.height.toFixed(3))).toBeGreaterThanOrEqual(44)
  await page.goto('read/final-review/')
  await expect(page.locator('#intro p').first()).toBeInViewport()
  // 分版讲义也可从简介下载，按按钮名称定位阅读入口。
  await page.getByRole('link', { name: '开始阅读 · 考试要求' }).click()
  await expect(page.locator('#exam')).toBeInViewport()
  for (const button of await page.locator('.tools button').all())
    expect(Number((await button.boundingBox())!.height.toFixed(3))).toBeGreaterThanOrEqual(44)
})

test('resource categories open the computer networks video notes', async ({ page }) => {
  await page.goto('resources/')
  await page.locator('.categories').getByText('计算机网络').click()
  const card = page.locator('.card:visible').filter({ hasText: '一小时速通' })
  await expect(card).toHaveCount(1)
  await card.click()
  await expect(page).toHaveURL(/read\/network-review\//)
  await expect(page.locator('#cidr')).toBeAttached()
  await expect(page.locator('a[href*="BV1HGpY6XEdE/?t=2034"]').first()).toBeAttached()
})

for (const [category, id, other, count] of [
  ['计算机网络', 'network-exercises', 'network-review', 6],
  ['数据库', 'database-model', 'database-sql', 1],
  ['数据结构', 'structure-linear', 'structure-trees', 1],
] as const) {
  test('resource categories switch articles and download ' + category, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto('resources/')
    await page.locator('.categories').getByText(category).click()
    await expect(page.locator('.card:visible')).toHaveCount(2)
    await expect(page.locator('.file-row:visible')).toHaveCount(count)
    await page.locator('.card[href$="/' + id + '/"]').click()
    const files = page.locator('.files a')
    await expect(files).toHaveCount(count)
    for (const link of await files.all()) {
      const event = page.waitForEvent('download')
      await link.click()
      const download = await event
      expect(await download.failure()).toBeNull()
      expect(download.suggestedFilename()).toBe((await link.innerText()).slice(2))
      const original = await readFile('public/' + category + '/' + download.suggestedFilename())
      expect((await readFile(await download.path())).equals(original)).toBe(true)
    }
    for (const target of [other, id]) {
      await page.getByRole('navigation', { name: '同分类文章' }).getByRole('link').click()
      await expect(page.locator('.reader')).toHaveAttribute('data-id', target)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    }
  })
}
