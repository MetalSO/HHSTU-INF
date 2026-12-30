import { test, expect } from '@playwright/test'
import courses from '../content/courses.json' with { type: 'json' }
test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('失效的深层链接仍能搜索并返回站内规范地址', async ({ page }) => {
  // 模拟 Pages 在原地址下返回自定义错误页。
  const html = await (await page.request.get('404.html')).text()
  await page.route('**/missing/deep/', route => route.fulfill({ status: 404, contentType: 'text/html', body: html }))
  await page.goto('missing/deep/')
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
  await page.locator('main [data-open-search]').click()
  await page.locator('dialog input').fill('顺丰')
  await page.keyboard.press('Enter')
  // 失效链接的搜索结果也应指向具体取件点，规范地址仍然是校园导航页。
  await expect(page).toHaveURL(/\/HHSTU-INF\/campus\/#services-sf$/)
  await expect(page.locator('.services .recenter')).toContainText('新 19 号宿舍楼东侧')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://metalso.github.io/HHSTU-INF/campus/')
})
test('directory and course links work without scripts or hidden article lists', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  const catalog = (await (await page.request.get('resources.json')).json()) as {
    category: string
    path: string
  }[]
  await page.goto('resources/')
  await expect(page.locator('.subject')).toHaveCount(courses.length)
  await expect(page.locator('.card,.file-row')).toHaveCount(0)
  for (const course of courses) {
    await page.locator('.subject').getByText(course.title, { exact: true }).click()
    await expect(page).toHaveURL(new RegExp('/resources/' + course.id + '/$'))
    const expected = catalog.filter((item) => item.category === course.title)
    const actual = await page
      .locator('.collection [data-category]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))
    expect(actual.sort()).toEqual(expected.map((item) => new URL(item.path, baseURL).pathname).sort())
    await page.locator('#reset').click()
  }
  await page.close()
})
test('legacy topic links land on the canonical route with their filters', async ({ page }) => {
  await page.goto('resources/?sort=old#AI')
  await expect(page).toHaveURL(/resources\/ai\/\?sort=old$/)
  await expect(page.locator('#sort')).toHaveValue('old')
  await expect(page.locator('.tabs [aria-current]')).toHaveText('资源中心')
})

test('home legacy links preserve filters and unrelated parameters', async ({ page }) => {
  await page.goto('?q=test&sort=old&ref=home#AI')
  await expect(page).toHaveURL(/resources\/ai\/\?q=test&sort=old&ref=home$/)
  await expect(page.locator('#resource-query')).toHaveValue('test')
})
