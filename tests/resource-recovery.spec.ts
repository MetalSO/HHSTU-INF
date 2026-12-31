import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('网络异常和残缺的资源页均可重试，保留输入、排序与来源', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  let count = 0
  await page.route('**/resources/all/', async route => {
    count++
    if (count === 1) return route.fulfill({ status: 503, body: 'unavailable' })
    if (count === 2) return route.fulfill({ contentType: 'text/html', body: '<div class="collection"><div class="grid">错误页</div></div>' })
    return route.continue()
  })
  await page.goto('resources/?from=home&q=AI&sort=old')
  const retry = page.getByRole('button', { name: '重新加载', exact: true })
  const fail = page.locator('.resource-error')
  await expect(retry).toBeVisible()
  await expect(fail.getByRole('link')).toHaveAttribute('href', /resources\/all\/\?from=home&q=AI&sort=old$/)
  await expect(page.locator('.stats')).toBeHidden()
  await expect(page.locator('.empty')).toBeHidden()
  await retry.click()
  await expect.poll(() => count).toBe(2)
  await expect(fail).toBeVisible()
  await expect(page.locator('.collection')).toBeEmpty()
  await expect(page.locator('#sort')).toHaveValue('old')
  await expect(page.getByLabel('筛选资源')).toHaveValue('AI')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await retry.focus()
  await retry.press('Enter')
  await expect(page.locator('.card:visible')).toHaveCount(2)
  await expect(fail).toBeHidden()
  await expect(page.locator('.listing')).toBeFocused()
  expect(count).toBe(3)
})

test('网络长时间无响应会停止等待，清空检索后旧请求不能覆盖分类', async ({ page }) => {
  // 用虚拟时钟模拟超时，不必让测试真实等待八秒。
  await page.clock.install()
  await page.route('**/resources/all/', () => {})
  const first = page.waitForRequest('**/resources/all/')
  await page.goto('resources/?q=计网')
  await first
  await page.clock.fastForward(8200)
  await expect(page.locator('.resource-error')).toBeVisible()
  await expect(page.locator('.collection')).toHaveAttribute('aria-busy', 'false')
  const next = page.waitForRequest('**/resources/all/')
  await page.locator('#retry-resources').click()
  await next
  const cancelled = page.waitForEvent('requestfailed', request => request.url().endsWith('/resources/all/'))
  await page.getByLabel('筛选资源').fill('')
  await cancelled
  await expect(page.locator('.categories')).toBeVisible()
  await expect(page.locator('.resource-error')).toBeHidden()
  await page.unroute('**/resources/all/')
  await page.getByLabel('筛选资源').fill('哈夫曼树')
  await expect(page.locator('.card:visible')).toHaveAttribute('href', /#huffman$/)
})

test('正文索引较慢时可先用匹配的讲义，最终结果保留键盘焦点', async ({ page }) => {
  // 等用户已选中下载链接再交付正文索引。
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/pagefind/pagefind.js', async route => {
    await gate
    await route.fulfill({ contentType: 'text/javascript', body: 'export function search() { return { results: [] } }' })
  })
  await page.goto('resources/?q=离散数学速记')
  const pdf = page.locator('.collection a[data-edition]:visible')
  try {
    await expect(page.locator('.controls output')).toHaveText('正在搜索正文…')
    await expect(pdf).toHaveCount(1)
    await pdf.focus()
    await expect(pdf).toBeFocused()
  } finally {
    release()
  }
  await expect(page.locator('.controls output')).toHaveText('1 项')
  await expect(pdf).toBeFocused()
  await expect(pdf).toHaveAttribute('download', /速记.*pdf$/)
})

test('快速换词复用同一份资源目录，只提交最后一次的匹配结果', async ({ page }) => {
  let requests = 0
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/resources/all/', async route => {
    requests++
    await gate
    await route.continue()
  })
  await page.goto('resources/?q=AI')
  try {
    await expect.poll(() => requests).toBe(1)
    await page.locator('#resource-query').fill('pptx')
    // 排序没有防抖延迟，强制后一次查询在首个请求未完成时进入加载流程。
    await page.locator('#sort').selectOption('old')
    await expect(page.locator('.empty')).toBeHidden()
  } finally {
    release()
  }
  await expect(page.locator('.file-row:visible')).toHaveCount(1)
  await expect(page.locator('.card:visible')).toHaveCount(0)
  expect(requests).toBe(1)
})
