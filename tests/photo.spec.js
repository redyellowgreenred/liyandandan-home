import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test('三种光照、无界面高清拍摄、竖构图及专注恢复', async ({
  page: p,
}, info) => {
  test.setTimeout(95000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto('./')
  await p.waitForSelector('canvas[data-avatar=Aoi]')
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  async function shoot(name, width, height) {
    await expect(p.locator('nav')).toBeHidden()
    await expect(p.locator('.clock')).toBeHidden()
    const download = p.waitForEvent('download')
    await click('保存高清图')
    const file = await download
    const path = info.outputPath(name + '.png')
    await file.saveAs(path)
    const bytes = await readFile(path)
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([
      width,
      height,
    ])
    expect(bytes.length).toBeGreaterThan(300000)
  }
  for (const [idx, title] of ['温暖黄昏', '晴日下午', '深夜自习'].entries()) {
    if (idx) {
      await p.getByTitle('环境', { exact: true }).click()
      await click(title)
      await p.getByTitle('关闭').click()
    }
    if (idx === 2) {
      await p.locator('.cta').click()
      await click('开始学习')
    }
    await p.getByTitle('摄影模式').click()
    await p.waitForTimeout(1250)
    if (idx === 0) await shoot('sunset', 2560, 1520)
    if (idx === 2) {
      await click('3:4')
      await expect(p.locator('.photo-guide')).toBeVisible()
      await shoot('portrait', 1536, 2048)
      await p.keyboard.press('Escape')
      await expect(p.locator('.clock')).toBeVisible()
    } else await p.getByTitle('退出摄影').click()
  }
  expect(errors).toEqual([])
})
