import { test, expect } from '@playwright/test'
test('公开歌单链接、去重、收起、专注、恢复与移除', async ({ page: p }) => {
  const real = process.env.NETEASE_LIVE === '1'
  const loads = []
  p.on('request', (r) => {
    if (r.url().startsWith('https://music.163.com/outchain/player?'))
      loads.push(r.url())
  })
  if (!real)
    await p.route('https://music.163.com/**', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<h1>模拟播放器</h1>' }),
    )
  await p.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await p.goto('./')
  const click = (text) =>
    p.getByRole('button', { name: text, exact: true }).click()
  const enter = async () => {
    await p.getByTitle('音乐盒').click()
    await click('网易云')
  }
  const add = async (link) => {
    await p.getByLabel('歌单链接或 ID').fill(link)
    await click('保存并打开')
  }
  await p.getByTitle('播放音乐').click()
  await enter()
  for (const link of [
    'https://music.163.com/song?id=5432',
    'https://music.163.com.example.org/playlist?id=456',
    'https://163cn.tv/abc',
  ]) {
    await add(link)
    await expect(p.getByRole('alert')).toBeVisible()
  }
  expect(loads.length).toBe(0)
  await add(
    '分享歌单《自习精选》 https://y.music.163.com/m/playlist?id=19723756&userid=9999',
  )
  const player = p.locator('iframe')
  await expect(player).toHaveAttribute(
    'src',
    'https://music.163.com/outchain/player?type=0&id=19723756&auto=0&height=320',
  )
  const frame = p.frameLocator('iframe')
  if (real) {
    await expect(frame.locator('#player #title')).not.toBeEmpty({
      timeout: 16000,
    })
    const audio = p.waitForResponse(
      (r) => r.request().resourceType() === 'media' && r.ok(),
      { timeout: 18000 },
    )
    await frame.locator('#player #play').click()
    await audio
    await expect(frame.locator('#player #time')).not.toHaveText(/^- 0+:00$/, {
      timeout: 12000,
    })
    await p.waitForTimeout(1500)
    await p.screenshot({ path: '../cloud-desktop.jpg' })
    await p.setViewportSize({ width: 390, height: 844 })
    await p.screenshot({ path: '../cloud-mobile.jpg' })
    await p.setViewportSize({ width: 1280, height: 760 })
  }
  await p.getByTitle('关闭').click()
  await expect(p.locator('.track')).toContainText('自习精选')
  await p.locator('.cta').click()
  await click('开始学习')
  await expect(player).toBeHidden()
  await expect(player).toHaveCount(1)
  if (real) {
    const time = frame.locator('#player #time')
    const before = await time.innerText()
    await expect(time).not.toHaveText(before, { timeout: 8000 })
  }
  await click('音乐')
  await expect(player).toBeVisible()
  await add('https://music.163.com/#/playlist?id=19723756')
  await expect(p.getByText('已保存的歌单 · 1')).toBeVisible()
  expect(loads.length).toBe(1)
  await click('小屋音乐')
  await expect(player).toHaveCount(0)
  await expect(p.getByTitle('播放', { exact: true })).toBeVisible()
  await p.reload()
  await click('音乐')
  await click('网易云')
  await expect(player).toHaveCount(0)
  await add('3778678')
  await expect(p.getByText('已保存的歌单 · 2')).toBeVisible()
  const ready = () =>
    expect(frame.locator(real ? '#player #title' : 'h1')).not.toBeEmpty({
      timeout: 16000,
    })
  await ready()
  const saved = p.locator('.cloud .plain').filter({ hasText: '自习精选' })
  await saved.scrollIntoViewIfNeeded()
  await expect(saved).toBeInViewport()
  await saved.click()
  await expect(player).toHaveAttribute('src', /id=19723756&/)
  await ready()
  const remove = p.getByRole('button', { name: '移除歌单 自习精选' })
  await remove.scrollIntoViewIfNeeded()
  await expect(remove).toBeInViewport()
  if (real) await remove.click()
  else await remove.press('Enter')
  await expect(player).toHaveCount(0)
  await expect(p.getByText('已保存的歌单 · 1')).toBeVisible()
})
