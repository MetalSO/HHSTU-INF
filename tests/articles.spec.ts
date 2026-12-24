import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('about articles combine topic and keyword, clear and open', async ({ page }) => {
  await page.goto('about/#articles')
  const rows = page.locator('#articles .entry:visible')
  const total = (await (await page.request.get('library.json')).json()).length
  const topic = page.getByLabel('文章主题')
  const search = page.getByRole('searchbox', { name: '搜索文章' })
  await search.fill('思政')
  await expect(rows).toHaveCount(1)
  await topic.selectOption('AI')
  await expect(rows).toHaveCount(0)
  await page.getByRole('button', { name: '查看全部文章' }).click()
  await expect(rows).toHaveCount(total)
  await search.fill('怎么验证成果')
  await expect(rows).toHaveCount(1)
  await rows.getByRole('button', { name: '同主题文章' }).click()
  await expect(topic).toHaveValue('AI')
  await expect(search).toHaveValue('')
  await expect(rows).toHaveCount(2)
  await rows.first().getByText('阅读全文', { exact: false }).click()
  await expect(page).toHaveURL(/\/read\/agent-/)
})
