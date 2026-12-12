import { test, expect } from '@playwright/test'
const snap = async (p, name) => {
  if (process.env.SCREENSHOTS) {
    await p.waitForTimeout(800)
    await p.screenshot({
      path: 'docs/screenshots/' + name + '.jpg',
      quality: 93,
    })
  }
}
test('七种角色分别可用、换装记忆和刷新恢复', async ({ page: p }) => {
  test.setTimeout(160000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('./')
  await expect(p).toHaveTitle('李彦蛋蛋的温馨小屋')
  await p.getByTitle('角色衣柜').click()
  const portraits = p.locator('.portrait')
  await expect(portraits).toHaveCount(7)
  await p.waitForSelector('canvas[data-avatar=Aoi]')
  for (const [i, id] of [
    'Aoi',
    'Shibu',
    'Shino',
    'Fumiriya',
    'Mikan',
    'Mochi',
    'Orbit',
    'Mikan',
  ].entries()) {
    await portraits.nth(i === 7 ? 4 : i).click()
    await p.waitForSelector('canvas[data-avatar=' + id + ']')
    if (i === 4) {
      await snap(p, 'characters')
      await p.getByRole('button', { name: '下装' }).click()
      await p.getByLabel('#556584').click()
      await p.getByRole('button', { name: '角色', exact: true }).click()
    }
  }
  await p.getByRole('button', { name: '下装' }).click()
  await expect(p.getByLabel('#556584')).toHaveAttribute('aria-pressed', 'true')
  await p.getByText('保存形象', { exact: true }).click()
  await p.reload()
  await p.waitForSelector('canvas[data-avatar=Mikan]')
  await snap(p, 'cat')
  await p.getByTitle('音乐盒').click()
  await p.locator('.song').nth(3).click()
  await expect
    .poll(async () => +(await p.getByLabel('播放进度').inputValue()), {
      timeout: 20000,
    })
    .toBeGreaterThan(0)
  await snap(p, 'music')
  await p.getByTitle('关闭').click()
  await p.locator('.cta').click()
  await p.getByText('开始学习', { exact: true }).click()
  await expect(p.locator('canvas')).toHaveAttribute('data-avatar', 'Mikan')
  expect(errors).toEqual([])
})
test('歌单按需播放全部 20 首、拖动、暂停、续播、循环和自动换曲', async ({
  page: p,
}) => {
  test.setTimeout(300000)
  await p.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  const requests = []
  p.on('request', (r) => {
    if (r.url().endsWith('.m4a')) requests.push(r.url())
  })
  await p.goto('./')
  await p.getByTitle('音乐盒').click()
  await expect(p.locator('.song')).toHaveCount(20)
  expect(requests.length).toBe(0)
  const progress = p.getByLabel('播放进度')
  for (let i = 0; i < 20; i++) {
    const item = p.locator('.song').nth(i)
    await item.click()
    await expect(item).toHaveAttribute('aria-current', 'true')
    await expect(progress).toHaveAttribute(
      'data-track',
      await item.getAttribute('data-track'),
    )
    await expect
      .poll(async () => +(await progress.inputValue()), { timeout: 30000 })
      .toBeGreaterThan(0.1)
    if (i === 3) {
      await progress.fill('50')
      await p.getByTitle('暂停播放').click()
      const time = +(await progress.inputValue())
      expect(time).toBeGreaterThanOrEqual(49)
      await p.getByTitle('播放', { exact: true }).click()
      await expect
        .poll(async () => +(await progress.inputValue()))
        .toBeGreaterThan(time)
    }
  }
  expect(new Set(requests).size).toBe(17)
  await p.getByTitle('单曲循环').click()
  await progress.fill(String(+(await progress.getAttribute('max')) - 1))
  await expect
    .poll(async () => +(await progress.inputValue()), { timeout: 25000 })
    .toBeLessThan(4)
  await expect(p.locator('.song').last()).toHaveAttribute(
    'aria-current',
    'true',
  )
  await p.getByTitle('单曲循环').click()
  await progress.fill(String(+(await progress.getAttribute('max')) - 1))
  await expect(p.locator('.song').first()).toHaveAttribute(
    'aria-current',
    'true',
    { timeout: 25000 },
  )
  await p.getByRole('button', { name: '爵士', exact: true }).click()
  await expect(p.locator('.song')).toHaveCount(4)
})
test('旧版三曲存档升级后保留自选音乐和当前曲目', async ({ page: p }) => {
  await p.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await p.goto('./')
  await p.getByTitle('设置', { exact: true }).click()
  const download = p.waitForEvent('download')
  await p.getByText('导出备份', { exact: true }).click()
  const data = JSON.parse(
    await (
      await import('node:fs/promises')
    ).readFile(await (await download).path(), 'utf8'),
  )
  data.playlist.tracks = data.playlist.tracks.slice(0, 3).concat({
    id: 'custom',
    title: '自选音频',
    src: 'data:audio/wav;base64,AAAA',
  })
  data.playlist.index = 3
  await p.evaluate(
    (data) => localStorage.setItem('inkroom.v1', JSON.stringify(data)),
    data,
  )
  await p.reload()
  await expect(p.locator('.track')).toContainText('自选音频')
  await p.getByTitle('音乐盒').click()
  await expect(p.locator('.song')).toHaveCount(21)
})
