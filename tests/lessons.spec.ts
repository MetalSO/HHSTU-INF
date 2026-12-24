import { test, expect } from '@playwright/test'
test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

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
