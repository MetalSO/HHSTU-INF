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
  await expect(card.locator('.info > :first-child h3')).toHaveText('哈夫曼树与编码')
  await expect(card.locator('.chapter-hit')).toContainText('二叉树、堆与图算法')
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
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('resources/computer-networks/')
  // 常用手机上先读基础，再做专项，两篇的下载与首组题卷同屏可达。
  await expect(page.locator('.card').first()).toHaveAttribute('href', /network-review\/$/)
  await expect(page.locator('.card').last()).toBeInViewport({ ratio: 1 })
  await expect(page.locator('.file-set').first().locator('.file-row').last()).toBeInViewport({ ratio: 1 })
  await page.locator('.chapter-index summary').first().click()
  await expect(page.locator('.chapter-index a[href$="#cidr"]')).toBeVisible()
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

// 以实际入口、章节和下载链接验证移动端首屏，而非只检查样式类。
test('两列入口、单讲义主题和续读都直达具体章节', async ({ page }) => {
  // 排除分类错峰入场时的位移，动画另外通过 reveal.spec 验证。
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('resources/')
  const subjects = page.locator('.subject')
  await expect(subjects).toHaveCount(6)
  await expect(subjects.last()).toBeInViewport({ ratio: 1 })
  const firstRow = await subjects.evaluateAll(links => links.slice(0, 3).map(a => a.getBoundingClientRect().top))
  expect(firstRow[0]).toEqual(firstRow[1])
  expect(firstRow[2]).toBeGreaterThan(firstRow[0])
  const discrete = subjects.filter({ hasText: '离散数学' })
  await expect(discrete).toContainText('14 章')
  await discrete.click()
  await expect(page.locator('#sort')).toBeHidden()
  await expect(page.locator('.card')).toBeInViewport({ ratio: 1 })
  await expect(page.locator('.card')).toContainText('34 个图解')
  await expect(page.locator('.card')).toContainText('34 道随堂题')
  await expect(page.locator('.pdf-link')).toHaveCount(6)
  await page.locator('[data-filter="图论"]').click()
  await page.reload()
  await expect(page.locator('.chapter-index li:visible')).toHaveCount(4)
  await page.locator('.chapter-index').getByText('最小生成树与修路题').click()
  await expect(page).toHaveURL(/discrete-review\/#mst$/)
  await expect(page.locator('#mst')).toBeVisible()
  await page.goto('resources/')
  const resume = page.locator('.continue-reading')
  await expect(resume).toContainText('最小生成树与修路题')
  await expect(resume).toHaveAttribute('href', /discrete-review\/#mst$/)
  await expect(subjects.last()).toBeInViewport({ ratio: 1 })
  await page.goto('resources/maogai/')
  await expect(resume).toBeHidden()
  await expect(page.locator('.chapter-index a:visible')).toHaveCount(10)
  await page.goto('resources/discrete-math/')
  await resume.click()
  await expect(page).toHaveURL(/discrete-review\/#mst$/)
})

test('六类内容沿用相同布局并在无结果时就地清空筛选', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const id of ['data-structures', 'database', 'computer-networks', 'discrete-math', 'maogai', 'ai']) {
    await page.goto('resources/' + id + '/')
    await expect(page.locator('.card h3').first()).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.card h3')).toHaveCount(await page.locator('.chapter-index').count())
    const summary = page.locator('.attachments > summary')
    if (['ai', 'discrete-math'].includes(id)) await expect(summary).toBeHidden()
    else expect((await summary.boundingBox())!.y).toBeGreaterThan((await page.locator('.card').last().boundingBox())!.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  await page.locator('#resource-query').fill('没有这种资料123')
  await page.locator('#clear-filters').click()
  await expect(page).toHaveURL(/resources\/ai\/$/)
  await expect(page.locator('.card:visible')).toHaveCount(2)
  await expect(page.locator('#resource-query')).toBeFocused()
})

// 固定阅读栏须同时满足窄屏触控、深链接定位和目录键盘操作。
test('小屏阅读只固定一行，回看导航后跳章仍露出完整标题', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('read/network-review/#cidr')
  const bar = page.locator('.reader-bar')
  const menu = bar.locator('summary')
  const toc = bar.locator('.toc')
  await expect(page.locator('#cidr')).toBeInViewport({ ratio: 1 })
  await expect(page.locator('header')).not.toBeInViewport()
  expect((await bar.boundingBox())!.height).toBeLessThanOrEqual(60)
  for (const button of await bar.locator('summary, button').all()) {
    const box = (await button.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
  await menu.click()
  await expect(toc.locator('[aria-current="page"]')).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(toc).toBeHidden()
  await expect(menu).toBeFocused()
  await page.mouse.move(140, 440)
  await page.mouse.wheel(0, 650)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(650)
  await page.mouse.wheel(0, -130)
  await expect(page.locator('header')).toBeInViewport({ ratio: 1 })
  await menu.click()
  await toc.locator('a[href="#delay"]').click()
  await expect(toc).toBeHidden()
  await expect(page).toHaveURL(/#delay$/)
  await expect(page.locator('header')).not.toBeInViewport()
  await expect(page.locator('#delay')).toBeInViewport({ ratio: 1 })
  const box = (await bar.boundingBox())!
  expect((await page.locator('#delay').boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height)
  await expect(page.locator('.toc [aria-current=page]')).toHaveAttribute('href', '#delay')
})

test('阅读目录保留原有章号，译文步骤和教材章节只编号一次', async ({ page }) => {
  for (const [slug, chapter, name] of [
    ['network-review', 'cidr', '11 IP 地址、子网与最长前缀匹配'],
    ['agent-practice', 'instructions', '1. 像给新同事交代工作一样写任务说明'],
    ['final-review', 'chapter-one', '第一章 毛泽东思想及其历史地位'],
  ]) {
    await page.goto('read/' + slug + '/#' + chapter)
    const current = page.locator('.toc [aria-current="page"]')
    await expect(current).toHaveAttribute('href', '#' + chapter)
    await expect(current).toHaveText(name)
    await expect(page.locator('.book .return')).toHaveCount(1)
    await expect(page.locator('.now-reading')).toBeVisible()
  }
})

test('哈夫曼树在短屏上能同时看清标题、图和播放键', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('read/structure-trees/#huffman')
  await expect(page.locator('.mini-title')).toHaveText('哈夫曼树与编码')
  const figure = page.locator('.body [data-lesson]').filter({ hasText: '哈夫曼树 · 每次合并两个最小权值' }).first()
  await figure.evaluate(el => el.scrollIntoView({ block: 'start' }))
  const toolbar = (await page.locator('.reader-bar').boundingBox())!
  expect(toolbar.height).toBeLessThanOrEqual(60)
  expect((await figure.locator('figcaption').boundingBox())!.y).toBeGreaterThanOrEqual(toolbar.y + toolbar.height)
  await expect(figure.locator('svg').first()).toBeInViewport({ ratio: 1 })
  await expect(figure.locator('.actions').getByText('播放')).toBeInViewport({ ratio: 1 })
})
