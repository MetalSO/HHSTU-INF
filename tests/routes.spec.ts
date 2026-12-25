import { test, expect } from '@playwright/test'
import courses from '../content/courses.json' with { type: 'json' }
test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })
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
