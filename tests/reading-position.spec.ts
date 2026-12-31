import { expect, test } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

for (const [width, height] of [[320, 600], [390, 844], [1280, 768]]) {
  test(`切换分章、字号和行距时保留小节地址与位置（${width}px）`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('read/final-review/#chapter-three')
    const chapter = page.locator('.body section:has(#chapter-three)')
    const heading = chapter.locator('h3[id]').nth(1)
    await chapter.locator('.section-links a').nth(1).click()
    const line = width > 800 ? 156 : 68
    const offset = async () => Math.abs((await heading.boundingBox())!.y - line)
    await expect.poll(offset).toBeLessThan(2)
    const url = page.url()
    for (const action of ['mode', 'plus', 'spacing', 'minus', 'mode']) {
      await page.locator('#' + action).click()
      // 等浏览器完成滚动事件和排版，检查压缩字号不会被误认成上滑阅读。
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
      await expect(page).toHaveURL(url)
      await expect(page.locator('.toc [aria-current=page]')).toHaveAttribute('href', '#chapter-three')
      await expect(page.locator('body')).not.toHaveClass(/reader-nav/)
      expect(await offset()).toBeLessThan(3)
    }
    await page.reload()
    await expect.poll(offset).toBeLessThan(2)
  })
}

test('跨屏长段落变更排版时可继续读到同一行', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('read/agent-ambition/#steam')
  const paragraph = page.locator('.body p').filter({ hasText: 'Alphabet 旗下探索突破性项目' }).first()
  // 用内容中的第 110 个字符作为独立参照，不依赖段落当前换成了几行。
  const range = await paragraph.evaluateHandle(node => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    let offset = 109
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const length = text.textContent!.length
      if (offset >= length) { offset -= length; continue }
      const mark = document.createRange()
      mark.setStart(text, offset)
      mark.setEnd(text, offset + 1)
      const rect = mark.getBoundingClientRect()
      window.scrollBy(0, rect.top + rect.height / 2 - 76)
      return mark
    }
    throw Error('缺少长段落样本')
  })
  const distance = () => range.evaluate(mark => {
    const rect = mark.getBoundingClientRect()
    return Math.abs(rect.top + rect.height / 2 - 76)
  })
  await expect.poll(distance).toBeLessThan(2)
  for (const action of ['plus', 'spacing', 'mode', 'minus']) {
    await page.locator('#' + action).click()
    // 字数与行宽变化可能让同一行的首尾落到相邻两行。
    expect(await distance()).toBeLessThan(48)
  }
  await expect(page.locator('.toc [aria-current=page]')).toHaveAttribute('href', '#steam')
})
