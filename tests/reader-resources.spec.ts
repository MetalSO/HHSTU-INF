import { expect, test } from '@playwright/test'
import judgments from '../content/courses/computer-networks/judgments.json' with { type: 'json' }

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('两处搜索均能按讲义版本下载，索引不可用时仍保留文件', async ({ page }) => {
  await page.goto('resources/')
  const input = page.getByLabel('筛选资源')
  const downloads = page.locator('.collection a[download][href*="/handouts/"]:visible')
  for (const [query, n] of [['一页速记', 8], ['练习册', 7], ['离散数学速记', 1], ['计网 速记', 2]] as const) {
    await input.fill(query)
    await expect(downloads).toHaveCount(n)
    await page.locator('#search').click()
    await page.locator('dialog input').fill(query)
    const direct = page.locator('dialog a[download]')
    await expect(direct).toHaveCount(n)
    const urls = await downloads.evaluateAll(nodes => nodes.map(el => el.getAttribute('href')).sort())
    expect(await direct.evaluateAll(nodes => nodes.map(el => el.getAttribute('href')).sort())).toEqual(urls)
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog')).toBeHidden()
    await expect(page.locator('dialog input')).toHaveValue(query)
  }
  await page.route('**/pagefind/**', route => route.abort())
  await page.goto('resources/?q=离散数学%20速记')
  await expect(page.locator('.controls output')).toContainText('全文索引不可用')
  await expect(downloads).toHaveAttribute('href', /discrete-review\.notes\.pdf$/)
  const event = page.waitForEvent('download')
  await downloads.click()
  expect((await event).suggestedFilename()).toContain('考前一页速记.pdf')
})

test('按章呈现正文命中，保留同一文章中其他可直达的章节', async ({ page }) => {
  await page.goto('resources/?q=哈夫曼树')
  const card = page.locator('.card:visible')
  await expect(card).toHaveCount(1)
  await expect(card).toHaveAttribute('href', /structure-trees\/#huffman$/)
  await expect(card.locator('.chapter-hit')).toContainText('哈夫曼树与编码')
  await expect(card.locator('mark').first()).toHaveText('哈夫曼树')
  await page.locator('#resource-query').fill('最小生成树')
  await expect(page.locator('.resource-item:visible')).toHaveCount(2)
  await page.locator('.other-hits a[href$="#prim"], .card[href$="#prim"]').first().click()
  await expect(page.locator('#prim')).toBeInViewport()
})

test('计网简称与全称返回相同的课程资料，专项练习保留配套原件', async ({ page }) => {
  await page.goto('resources/?q=计网')
  await expect(page.locator('.collection [data-resource]:visible')).toHaveCount(8)
  await page.locator('#resource-query').fill('计算机网络')
  await expect(page.locator('.collection')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('.collection [data-resource]:visible')).toHaveCount(8)
  await page.goto('resources/computer-networks/')
  await page.locator('[data-filter="专项练习"]').click()
  await expect(page.locator('.card:visible')).toHaveCount(1)
  await expect(page.locator('.file-row:visible')).toHaveCount(6)
  await expect(page.locator('.judge-guide')).toBeVisible()
})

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
