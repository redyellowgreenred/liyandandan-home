import { test, expect } from '@playwright/test'
test('WebGL 角色与家具拾取、实景专注和移动端', async ({ page: p }) => {
  test.setTimeout(120000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const shot = async (name) => {
    if (!process.env.SCREENSHOTS) return
    await p.waitForTimeout(1350)
    await p.screenshot({
      path: 'docs/screenshots/' + name + '.jpg',
      quality: 93,
    })
  }
  await p.goto('./')
  await p.waitForSelector('canvas[data-avatar="Shibu"]')
  await shot('room')
  await p.mouse.click(535, 442)
  await expect(p.locator('aside')).toHaveAttribute('aria-label', '专注书桌')
  await p.getByText('开始学习', { exact: true }).click()
  await shot('focus')
  await p.getByTitle('结束', { exact: true }).click()
  await p.getByTitle('角色衣柜').click()
  await p.getByRole('button', { name: '套装', exact: true }).click()
  await p.getByText(/薄荷假日/).click()
  await p.waitForSelector('canvas[data-avatar="Shino"]')
  await shot('wardrobe')
  await p.getByText('保存形象', { exact: true }).click()
  await p.getByTitle('房间布置').click()
  await p.getByTitle('右移').click()
  await shot('editor')
  await p.getByText('保存布局').click()
  await p.getByTitle('知识书架').click()
  await p.getByText('新建科目').click()
  await p.getByLabel('科目名称').fill('线性代数')
  await p.getByPlaceholder('章节名称').fill('向量空间')
  await p.getByLabel('添加章节').click()
  await p.getByText('保存科目').click()
  await expect(p.locator('.entry')).toContainText('线性代数')
  await p.waitForTimeout(2200)
  await shot('shelf')
  await p.getByTitle('关闭').click()
  await p.setViewportSize({ width: 390, height: 844 })
  await p.reload()
  await p.waitForSelector('canvas[data-avatar="Shino"]')
  await shot('mobile')
  expect(
    await p.locator('body').evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(390)
  expect(errors).toEqual([])
})
