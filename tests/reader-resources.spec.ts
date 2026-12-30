import { expect, test } from '@playwright/test'
import judgments from '../content/courses/computer-networks/judgments.json' with { type: 'json' }

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('计网判断题按题卷号查原版答案，搜索载入的列表也可操作', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const path of ['resources/computer-networks/#net-judge', 'resources/?q=判断题', 'read/network-exercises/']) {
    await page.goto(path)
    const guide = page.locator('.judge-guide:visible')
    await expect(guide).toContainText('题号不同')
    await guide.locator('summary').click()
    const picker = guide.getByLabel('题卷号与考点')
    const status = guide.getByRole('status')
    await expect(guide.getByText('上一题')).toBeDisabled()
    await picker.selectOption('2')
    await expect(status).toHaveText('答案卷第 6 条，对')
    await picker.selectOption('59')
    await expect(status).toHaveText('答案卷第 60 条，错')
    await guide.getByText('下一题').click()
    await expect(status).toHaveText('答案卷第 59 条，对')
    await expect(guide.getByText('下一题')).toBeDisabled()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  // 对照表同时出现在网页和打印稿，按题卷顺序核对所有编号和正误。
  await page.locator('.judge-guide a').click()
  const table = page.locator('table').filter({ hasText: '对应答案卷号' })
  await expect(table).toBeVisible()
  const rows = await table.locator('tbody tr').evaluateAll(nodes =>
    nodes.map(row => Array.from(row.querySelectorAll('td'), cell => cell.textContent.trim())),
  )
  expect(rows.flatMap(row => row[1].split('、').map(Number))).toEqual(judgments.map(row => row.key))
  expect(rows.flatMap(row => row[2].split(/\s+/))).toEqual(judgments.map(row => row.verdict))
})
