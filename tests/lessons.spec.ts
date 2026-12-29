import { test, expect } from '@playwright/test'
test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('离散数学每个小节都有演示，章内跳转与回退可用', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('read/discrete-review/#logic')
  await expect(page.locator('.body h3')).toHaveCount(34)
  // 每个小节独立计数，避免某一节漏配，另一节重复。
  const missing = await page.locator('.body h3').evaluateAll(headings => headings.filter(h => {
    let count = 0
    let quizzes = 0
    for (let el = h.nextElementSibling; el && el.tagName !== 'H3'; el = el.nextElementSibling) {
      if (el.matches('[data-lesson]')) count++
      if (el.matches('.practice')) quizzes++
    }
    return count !== 1 || quizzes !== 1
  }).map(h => h.textContent))
  expect(missing).toEqual([])
  await page.locator('.section-links:visible').getByText('命题公式的等价性').click()
  const figure = page.locator('[data-lesson=equivalent]')
  await expect(figure).toBeInViewport()
  const slider = figure.getByRole('slider')
  await slider.press('End')
  await expect(figure.locator('.note')).toContainText('双重否定')
  await figure.screenshot({ path: info.outputPath('equivalent.png') })
  await slider.press('Home')
  await expect(figure.locator('.note')).toContainText('箭头')
  await page.goto('read/discrete-review/#graphs')
  const graph = page.locator('[data-lesson=graphs]')
  await graph.getByRole('slider').press('End')
  await expect(graph.locator('[data-link]:not(.candidate)')).toHaveCount(6)
  await expect(graph.locator('.note')).toContainText('欧拉回路')
  await page.goto('read/discrete-review/#relations')
  const closure = page.locator('[data-lesson=closure]')
  await closure.getByRole('slider').press('End')
  await expect(closure.locator('[data-shortcut]')).toHaveCSS('stroke-dashoffset', '0px')
  await closure.screenshot({ path: info.outputPath('closure.png') })
  await page.goto('read/discrete-review/#classes')
  const mapping = page.locator('[data-lesson=mapping]')
  await mapping.getByRole('slider').press('End')
  await expect(mapping.locator('[data-output=c]')).toHaveCSS('opacity', '1')
  await mapping.screenshot({ path: info.outputPath('mapping.png') })
})

test('同一份 Typst 讲义提供公式、即时反馈和可下载的 PDF', async ({ page }) => {
  await page.goto('read/discrete-review/#sets')
  await expect(page.locator('.editions a')).toHaveCount(5)
  await expect(page.locator('.editions a[href$=".drills.pdf"]')).toHaveText('逐节练习册 PDF')
  const link = page.getByRole('link', { name: '下载讲义 PDF' })
  const pdf = await page.request.get((await link.getAttribute('href'))!)
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
  await page.getByAltText('两集合容斥公式').evaluate((img: HTMLImageElement) => img.decode())
  // 允许选错后再次作答，反馈只在当前题显示。
  const quiz = page.locator('.practice:visible').filter({ hasText: '40 人中' })
  await quiz.getByLabel('2 人', { exact: true }).check()
  await expect(quiz.locator('output')).toContainText('再试一次')
  await quiz.getByLabel('10 人', { exact: true }).check()
  await expect(quiz.locator('output')).toContainText('答对了')
})

test('interactive lessons follow chapters at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  for (const [id, chapters] of Object.entries({
    'structure-trees': ['tree', 'huffman', 'graph'],
    'structure-linear': ['queue', 'delete', 'reverse'],
    'database-model': ['keys'],
    'database-sql': ['maximum'],
    'network-exercises': ['blocks'],
    'network-review': ['layers'],
    'agent-practice': ['evals'],
    'agent-ambition': ['verification'],
    'final-review': ['exam'],
    'discrete-review': ['normal', 'sets', 'hasse', 'walks', 'mst'],
  })) {
    for (const chapter of chapters) {
      await page.goto('read/' + id + '/#' + chapter)
      const figure = page.locator('[data-lesson="' + chapter + '"]')
      await expect(figure).toBeVisible()
      const note = figure.locator('.note')
      const first = await note.innerText()
      await figure.getByLabel('下一步').click()
      await expect(note).not.toHaveText(first)
      await figure.getByLabel('上一步').click()
      await expect(note).toHaveText(first)
      expect(await figure.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy()
    }
  }
})

test('离散数学图解可以跳步、回退并还原选边', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('read/discrete-review/#hasse')
  const hasse = page.locator('[data-lesson=hasse]')
  await expect(hasse.locator('[data-link]:not(.off)')).toHaveCount(0)
  await hasse.getByRole('slider').press('End')
  await expect(hasse.locator('[data-link]:not(.off)')).toHaveCount(6)
  await expect(hasse.locator('.hot')).toHaveText('6')
  const toolbar = (await page.locator('.tools').boundingBox())!
  expect((await hasse.boundingBox())!.y).toBeGreaterThanOrEqual(toolbar.y + toolbar.height)
  await expect(hasse.getByRole('slider')).toBeInViewport({ ratio: 1 })
  await hasse.screenshot({ path: info.outputPath('hasse.png') })

  // 第四条候选边权值为 9，退回上一步时必须恢复候选状态。
  await page.goto('read/discrete-review/#mst')
  const mst = page.locator('[data-lesson=mst]')
  const slider = mst.getByRole('slider')
  for (let i = 0; i < 4; i++) await slider.press('ArrowRight')
  await expect(mst.locator('.skipped')).toHaveText('9')
  await expect(mst.locator('[data-route]')).toHaveAttribute('points', '25,116 93,32 180,116 93,200')
  expect((await mst.boundingBox())!.y).toBeGreaterThanOrEqual(toolbar.y + toolbar.height)
  await expect(slider).toBeInViewport({ ratio: 1 })
  await mst.screenshot({ path: info.outputPath('mst.png') })
  await slider.press('ArrowLeft')
  await expect(mst.locator('.skipped')).toHaveCount(0)
  await expect(mst.locator('[data-route]')).toHaveAttribute('points', '')
  await expect(mst.locator('.candidate')).toHaveCount(9)
  await slider.press('End')
  await expect(mst.locator('[data-link]:not(.off)')).toHaveText(['4', '5', '7', '12', '16', '25'])
  await expect(mst.locator('.note')).toContainText('= 69')
  await mst.getByText('重置').click()
  await expect(mst.locator('.candidate:not(.off)')).toHaveCount(12)
})

test('关闭脚本后仍能从离散数学自测读到解法', async ({ browser, baseURL }) => {
  // 例题推导和自测答案都保留在静态正文中。
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  await page.goto('read/discrete-review/#quiz')
  await page.getByRole('link', { name: '答案与回看', exact: true }).last().click()
  await expect(page).toHaveURL(/#answers$/)
  await page.getByRole('link', { name: '回看最小生成树' }).click()
  await expect(page).toHaveURL(/#mst$/)
  await expect(page.getByText('最小总造价 W')).toBeVisible()
  await page.close()
})

test('维恩图可在中间帧停留，矩阵末帧保留四个乘积', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('read/discrete-review/#sets')
  const venn = page.locator('[data-lesson=sets]')
  // 手动定位到两个步骤之间，检查圆心真实移动。
  const slider = venn.getByRole('slider')
  await slider.evaluate((input: HTMLInputElement) => {
    input.value = '0.35'
    input.dispatchEvent(new Event('input'))
  })
  const x = await venn.locator('[data-left]').evaluate((el: SVGGElement) => el.transform.baseVal.consolidate()!.matrix.e)
  expect(x).toBeGreaterThan(0)
  expect(x).toBeLessThan(34)
  await venn.getByText('播放').click()
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(0.4)
  await venn.getByText('暂停').click()
  const paused = Number(await slider.inputValue())
  await venn.getByText('播放').click()
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(paused)
  await slider.press('End')
  await expect(venn.locator('[data-neither]')).toHaveCSS('opacity', '1')
  await venn.screenshot({ path: info.outputPath('venn.png') })
  await page.goto('read/discrete-review/#walks')
  const walks = page.locator('[data-lesson=walks]')
  await walks.getByRole('slider').press('End')
  await expect(walks.locator('[data-result]')).toHaveCSS('opacity', '1')
  await expect(walks.locator('[data-products] text')).toHaveText(['1×1', '0×1', '2×1', '1×1'])
  await walks.screenshot({ path: info.outputPath('matrix.png') })
})

test('Huffman playback pauses, reverses and resets with reduced motion', async ({ page }) => {
  await page.goto('read/structure-trees/#huffman')
  const demo = page.locator('[data-lesson=huffman]')
  const nodes = demo.locator('[data-node]:not(.off)')
  await expect(nodes).toHaveCount(4)
  await demo.getByText('播放').click()
  await expect(nodes).toHaveCount(5)
  await demo.getByText('暂停').click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(nodes.first()).toHaveCSS('transition-duration', '0s')
  const next = demo.getByLabel('下一步')
  await next.focus()
  await next.press('Enter')
  await next.press('Enter')
  await expect(nodes).toHaveCount(7)
  await expect(demo.locator('.note')).toContainText('WPL = 5 + 9 + 16 = 30')
  await next.press('Enter')
  await expect(next).toBeDisabled()
  await demo.getByRole('button', { name: '2', exact: true }).click()
  await expect(demo.locator('.note')).toContainText('编码是 110')
  await expect(demo.locator('.trace')).toHaveCount(3)
  await demo.getByText('重置').click()
  await expect(nodes).toHaveCount(4)
})

test('Huffman path fits below the mobile reading toolbar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('read/structure-trees/#huffman')
  const figure = page.locator('[data-lesson=huffman]')
  await figure.getByRole('button', { name: '3', exact: true }).click()
  await expect(figure.locator('.note')).toContainText('111')
  await figure.evaluate((el) => el.scrollIntoView({ block: 'end' }))
  const toolbar = (await page.locator('.tools').boundingBox())!
  expect((await figure.locator('svg').boundingBox())!.y).toBeGreaterThanOrEqual(
    toolbar.y + toolbar.height,
  )
  await expect(figure.locator('.actions')).toBeInViewport({ ratio: 1 })
})

test('custom Huffman weights regenerate the timeline and reject invalid input', async ({ page }) => {
  await page.goto('read/structure-trees/#huffman')
  const demo = page.locator('[data-lesson=huffman]')
  await demo.getByText('自定义权值').click()
  const input = demo.getByRole('textbox', { name: '权值' })
  await input.fill('1，1，2')
  await input.press('Enter')
  await expect(demo.locator('.paths button')).toHaveCount(3)
  await demo.getByLabel('演示速度').selectOption('2')
  const timeline = demo.getByRole('slider')
  await timeline.press('End')
  await expect(demo.locator('.note')).toContainText('= 6。')
  await timeline.press('ArrowLeft')
  await expect(demo.locator('.note')).toContainText('WPL = 2 + 4 = 6')
  await input.fill('0,1')
  await input.press('Enter')
  await expect(demo.getByRole('alert')).toContainText('请输入')
  await expect(demo.locator('.note')).toContainText('WPL = 2 + 4 = 6')
})
