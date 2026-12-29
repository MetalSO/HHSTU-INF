import { test, expect, type Locator } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

// 用进度条定位到小数步，核实同一元素确实连续移动，并能回到原来位置。
async function seek(figure: Locator, position: number) {
  await figure.getByRole('slider').evaluate((input: HTMLInputElement, n) => {
    input.value = String(n)
    input.dispatchEvent(new Event('input'))
  }, position)
}
async function position(element: Locator) {
  return element.evaluate((el: SVGGElement) => {
    const transform = el.transform.baseVal.consolidate()?.matrix
    return [transform?.e ?? 0, transform?.f ?? 0]
  })
}

test('队尾绕回下标零，链表结点从待处理区移到新表', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('read/structure-linear/#queue')
  const queue = page.locator('[data-lesson=queue]')
  const rear = queue.locator('[data-pointer=rear]')
  await seek(queue, 3)
  expect(await position(rear)).toEqual([316, 0])
  await seek(queue, 3.5)
  const [middle] = await position(rear)
  expect(middle).toBeGreaterThan(44)
  expect(middle).toBeLessThan(316)
  await seek(queue, 4)
  expect(await position(rear)).toEqual([44, 0])
  await expect(queue.locator('[data-item=a]')).toHaveCSS('opacity', '0')
  await expect(queue.locator('[data-item=e]')).toHaveCSS('opacity', '1')
  await queue.screenshot({ path: info.outputPath('queue.png') })
  await seek(queue, 0)
  await expect(queue.locator('[data-item=a]')).toHaveCSS('opacity', '1')
  await expect(queue.locator('[data-item=e]')).toHaveCSS('opacity', '0')
  await page.goto('read/structure-linear/#reverse')
  const reverse = page.locator('[data-lesson=reverse]')
  await seek(reverse, 1.5)
  const [, y] = await position(reverse.locator('[data-item="2"]'))
  expect(y).toBeGreaterThan(54)
  expect(y).toBeLessThan(154)
  await seek(reverse, 2)
  await reverse.screenshot({ path: info.outputPath('reverse.png') })
  await seek(reverse, 3)
  expect(await position(reverse.locator('[data-item="1"]'))).toEqual([274, 154])
})

test('同一场景能还原地址块、合并订单和审核数变化', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [doc, id] of [['network-exercises','blocks'],['database-sql','maximum'],['agent-ambition','verification']]) {
    await page.goto('read/' + doc + '/#' + id)
    const figure = page.locator('[data-lesson=' + id + ']')
    await figure.getByRole('slider').press('End')
    await expect(figure.getByLabel('下一步')).toBeDisabled()
    if (id === 'blocks') expect(await position(figure.locator('[data-pointer=address]'))).toEqual([0,112])
    if (id === 'maximum') await expect(figure.locator('[data-window="1"]').first()).toHaveCSS('opacity', '1')
    if (id === 'verification') await expect(figure.locator('[data-heights]').last()).toHaveAttribute('height','114')
    await figure.screenshot({ path: info.outputPath(id + '.png') })
    await figure.getByRole('slider').press('Home')
    if (id === 'verification') await expect(figure.locator('[data-heights]').last()).toHaveAttribute('height','0')
  }
})

test('大根堆保留结点身份，最短路径能随步骤回退', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('read/structure-trees/#heap')
  const heap = page.locator('[data-lesson=heap-build]')
  const five = heap.locator('[data-item="5"]')
  await seek(heap, 3)
  expect(await position(five)).toEqual([136,107])
  await heap.screenshot({ path: info.outputPath('heap.png') })
  await seek(heap, 0)
  expect(await position(five)).toEqual([180,17])
  await page.goto('read/structure-trees/#shortest')
  const shortest = page.locator('[data-lesson=shortest]')
  await shortest.getByRole('slider').press('End')
  await expect(shortest.locator('[data-route]')).toHaveAttribute('points', '32,110 180,190 180,30 328,110')
  await shortest.screenshot({ path: info.outputPath('distance.png') })
  await shortest.getByRole('slider').press('ArrowLeft')
  await expect(shortest.locator('[data-route]')).toHaveAttribute('points', '32,110 180,190 180,30')
})

test('E-R 联系属性和三表连接可以前进和还原', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('read/database-model/#library-model')
  const er = page.locator('[data-lesson=entity]')
  await er.getByRole('slider').press('End')
  await expect(er.locator('[data-grade]')).toHaveCSS('opacity', '1')
  await er.screenshot({path: info.outputPath('entity.png')})
  await er.getByRole('slider').press('Home')
  await expect(er.locator('[data-grade]')).toHaveCSS('opacity', '0')
  await page.goto('read/database-sql/#join')
  const join = page.locator('[data-lesson=shop-join]')
  await join.getByRole('slider').press('End')
  await expect(join.locator('.note')).toContainText('姓名')
  await join.screenshot({path: info.outputPath('join.png')})
})

test('握手、分片和码元波形按到达顺序出现，回退后重算', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [doc, chapter, lesson] of [
    ['network-exercises','tcp-window','connect-tcp'],
    ['network-exercises','fragments','ip-split'],
    ['network-review','physical','manchester'],
    ['network-review','dns','dns-queries'],
  ]) {
    await page.goto('read/' + doc + '/#' + chapter)
    const figure = page.locator('[data-lesson=' + lesson + ']')
    const progress = figure.getByRole('slider')
    await progress.press('End')
    if (lesson === 'ip-split') await expect(figure.locator('.note')).toContainText('最后一片')
    else await expect(figure.locator('[data-draw]').last()).toHaveCSS('stroke-dashoffset', '0px')
    await figure.screenshot({path: info.outputPath(lesson + '.png')})
    await progress.press('Home')
    if (lesson === 'ip-split') await expect(figure.locator('[data-window="3"]')).toHaveCSS('opacity','0')
    else await expect(figure.locator('[data-draw]').last()).toHaveCSS('stroke-dashoffset', '1px')
  }
})

test('树叶随分支增加，交换箭头时保留同一组赋值', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('read/discrete-review/#trees')
  const tree = page.locator('[data-lesson=leaves]')
  const visibleLeaves = () => tree.locator('[data-leaf]').evaluateAll(nodes =>
    nodes.filter(n => getComputedStyle(n.parentElement!).opacity === '1').length)
  await seek(tree, 0)
  expect(await visibleLeaves()).toBe(0)
  await seek(tree, 1)
  expect(await visibleLeaves()).toBe(3)
  await seek(tree, 2)
  expect(await visibleLeaves()).toBe(7)
  await tree.screenshot({path: info.outputPath('leaves.png')})
  await page.goto('read/discrete-review/#logic')
  const logic = page.locator('[data-lesson=connective]')
  await seek(logic, 2)
  expect(await position(logic.locator('.outline'))).toEqual([80,0])
  await logic.screenshot({path: info.outputPath('implication.png')})
})

test('毛概每节可扫读、点选和回退重点，不插入试题', async ({ page }, info) => {
  await page.goto('read/final-review/#chapter-eight')
  await expect(page.locator('[data-lesson] .facts')).toHaveCount(27)
  await expect(page.locator('[data-exercise]')).toHaveCount(0)
  const figure = page.locator('[data-lesson=development-core]')
  const facts = figure.locator('[data-fact]')
  await expect(facts).toHaveCount(4)
  await facts.nth(3).click()
  await expect(facts.nth(3)).toHaveAttribute('aria-current', 'step')
  await expect(figure.locator('.note')).toContainText('城乡、区域')
  const band = facts.nth(3).locator('.highlight')
  await expect.poll(() => band.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42)).toBe(0)
  await figure.screenshot({ path: info.outputPath('facts.png') })
  await page.setViewportSize({ width: 350, height: 810 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await figure.getByRole('slider').press('ArrowLeft')
  await expect(facts.nth(2)).toHaveAttribute('aria-current','step')
  await expect(figure.locator('.note')).toContainText('长远发展')
  await figure.screenshot({ path: info.outputPath('facts-narrow.png') })
  await figure.getByRole('slider').press('Home')
  await expect(facts.first()).toHaveAttribute('aria-current','step')
})

test('禁用脚本后保留完整知识点和释义', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL: process.env.PREVIEW_URL })
  await page.goto('read/final-review/')
  const fact = page.locator('[data-demo-slot] li').filter({ hasText: '核心立场' })
  await expect(fact).toBeVisible()
  await expect(fact).toContainText('以人为本')
  await expect(fact).toContainText('发展成果由人民共享')
  await page.goto('read/network-exercises/')
  const crc = page.locator('[data-demo-slot]').filter({ hasText: '计算四位帧检验序列' })
  await expect(crc).toContainText('101101001 1011')
  await expect(crc).toContainText('把余数接在原始九位之后')
  await expect(crc).not.toContainText('*1011')
  await page.close()
})

test('AI 文章按原文分节，演示任务分流、原型筛选和保留门槛', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('read/agent-practice/#agents')
  await expect(page.locator('[data-lesson]')).toHaveCount(10)
  const parallel = page.locator('[data-lesson=guide-agents]')
  await seek(parallel, 1)
  expect(await position(parallel.locator('[data-worker="2"]'))).toEqual([123,101])
  await parallel.screenshot({ path: info.outputPath('parallel.png') })
  await seek(parallel, 3)
  expect(await position(parallel.locator('[data-worker="2"]'))).toEqual([335,70])
  await page.goto('read/agent-ambition/#product-two')
  await expect(page.locator('[data-lesson]')).toHaveCount(13)
  const prototypes = page.locator('[data-lesson=guide-product-two]')
  const weekly = page.locator('[data-lesson=guide-product-three]')
  for (const [figure, selector, counts] of [
    [prototypes, '[data-candidate]', [10,5,3,1]],
    [weekly, '[data-weekly]', [0,0,2,3]],
  ] as const) {
    await figure.scrollIntoViewIfNeeded()
    for (const step of [0,1,2,3,0]) {
      await seek(figure, step)
      const filled = await figure.locator(selector).evaluateAll(nodes =>
        nodes.filter(n => getComputedStyle(n).opacity === '1').length)
      expect(filled).toBe(counts[step])
      if (step === 2) await figure.screenshot({ path: info.outputPath((await figure.getAttribute('data-lesson')) + '.png') })
    }
  }
  await expect(page.locator('.body')).not.toContainText('guide-product-three')
})

test('展开完整推导会暂停动画，收起后可从原进度继续', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('read/network-review/#physical')
  const figure = page.locator('[data-lesson=manchester]')
  await figure.locator('[data-action=play]').click()
  const summary = figure.getByText('完整步骤', {exact:true})
  await summary.click()
  await expect(figure.locator('.transcript li').last()).toBeVisible()
  const slider = figure.getByRole('slider')
  const position = await slider.inputValue()
  await expect(figure.locator('[data-action=play]')).toHaveText('播放')
  await figure.screenshot({ path: info.outputPath('steps-mobile.png') })
  await summary.click()
  await expect(slider).toHaveValue(position)
})

test('固定数组下标，元素分侧交换，折半查找保留原位置', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('read/structure-linear/#reverse')
  const swap = page.locator('[data-lesson=swap-ends]')
  await swap.scrollIntoViewIfNeeded()
  const left = swap.locator('[data-value="1"]')
  const right = swap.locator('[data-value="5"]')
  await seek(swap, 0)
  const first = await position(left)
  const last = await position(right)
  await seek(swap, 0.5)
  const a = await position(left), b = await position(right)
  expect(a[0]).toBeCloseTo(b[0])
  expect(Math.abs(a[1] - b[1])).toBeGreaterThan(48)
  await swap.screenshot({ path: info.outputPath('swap-half.png') })
  await seek(swap, 1)
  expect(await position(left)).toEqual(last)
  expect(await position(right)).toEqual(first)
  await seek(swap, 0)
  expect(await position(left)).toEqual(first)
  await page.goto('read/structure-linear/#lookup')
  const search = page.locator('[data-lesson=binary-search]')
  const found = search.locator('[data-value="27"]')
  await seek(search, 0)
  const original = await position(found)
  await seek(search, 2)
  expect(await position(found)).toEqual(original)
  await expect(search.locator('[data-value="5"]')).toHaveCSS('opacity','0.26')
  await search.screenshot({ path: info.outputPath('binary-end.png') })
  await seek(search, 0)
  await expect(search.locator('[data-value="5"]')).toHaveCSS('opacity','1')
  await page.goto('read/structure-trees/#heap')
  const heap = page.locator('[data-lesson=heap-sort]')
  await seek(heap, 2)
  await expect(heap.locator('[data-index]').first()).toHaveText('1')
  await heap.screenshot({ path: info.outputPath('heap-sort.png') })
})

test('栈按弹出顺序移动，森林保留原结点，生成树标出会成环的边', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [course,chapter,lesson,step] of [
    ['structure-linear','stack','pop',3],
    ['structure-linear','queue','queue-size',1],
    ['structure-linear','delete','link-insert',2],
    ['structure-trees','recursion','forest',2],
    ['structure-trees','graph','degree',1],
    ['structure-trees','prim','kruskal-practice',2],
  ] as const) {
    await page.goto('read/' + course + '/#' + chapter)
    const demo = page.locator('[data-lesson="' + lesson + '"]')
    await seek(demo, step)
    if (lesson === 'pop') expect(await position(demo.locator('[data-stack="2"]'))).toEqual([241,87])
    if (lesson === 'forest') expect(await position(demo.locator('[data-move]').last())).toEqual([252,64])
    if (lesson === 'kruskal-practice') {
      const skipped = demo.locator('[data-skipped]')
      await expect(skipped).toHaveCSS('opacity', '1')
      await expect(skipped).toHaveCSS('stroke-dasharray', '5px, 5px')
      // 防止页面的跳转链接样式把本来可见的边平移到图外。
      await expect(skipped).toHaveCSS('transform', 'none')
    }
    await demo.screenshot({ path: info.outputPath(lesson + '.png') })
    await seek(demo, 0)
    if (lesson === 'pop') expect(await position(demo.locator('[data-stack="1"]'))).toEqual([57,57])
    if (lesson === 'forest') expect(await position(demo.locator('[data-move]').last())).toEqual([292,22])
    if (lesson === 'kruskal-practice') await expect(demo.locator('[data-skipped]')).toHaveCSS('opacity', '0')
  }
})

test('按学号、按课程和按联合码查表，选框应回到相同的行列', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('read/database-model/#integrity')
  const key = page.locator('[data-lesson=key-test]')
  const range = key.locator('[data-regions]')
  await seek(key, 0)
  await expect(range).toHaveAttribute('x','8')
  await expect(range).toHaveAttribute('height','60')
  await seek(key, 0.5)
  expect(Number(await range.getAttribute('x'))).toBeCloseTo(66)
  await seek(key, 1)
  await expect(range).toHaveAttribute('x','124')
  await key.screenshot({path: info.outputPath('key-column.png')})
  await seek(key, 2)
  await expect(range).toHaveAttribute('width','344')
  await expect(range).toHaveAttribute('height','29')
  await key.screenshot({path: info.outputPath('key-row.png')})
  await seek(key, 0)
  await expect(range).toHaveAttribute('width','112')
  await key.getByText('完整步骤', {exact:true}).click()
  await expect(key.getByRole('table').getByRole('row')).toHaveCount(4)
  await page.goto('read/database-sql/#conditions')
  const having = page.locator('[data-lesson=having]')
  await seek(having, 2)
  await expect(having.locator('.note')).toContainText('两组都达标')
  await having.screenshot({path: info.outputPath('having.png')})
})
