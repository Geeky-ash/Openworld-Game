// Test local files or a public URL using an empty browser profile.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('url'),
  fs = require('fs')
const url = process.argv[2] || pathToFileURL('competition/index.html').href
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    fs.mkdirSync('checks', { recursive: true })
    const errors = []
    const p = await b.newPage({ viewport: { width: 1180, height: 680 } })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url())
    })
    await p.goto(url, { waitUntil: 'networkidle' })
    await p.click('#guide')
    assert(await p.locator('#rules').isVisible())
    await p.click('#close')
    await p.screenshot({ path: 'checks/midnight-menu.jpg', quality: 93 })
    await p.click('#start')
    await p.keyboard.press('ArrowLeft')
    await p.waitForFunction(() => s.lane === -1)
    await p.keyboard.down('s')
    await p.waitForFunction(() => s.speed < 25)
    await p.keyboard.up('s')
    await p.keyboard.press('p')
    let time = await p.evaluate(() => s.time)
    await p.waitForTimeout(250)
    assert.equal(await p.evaluate(() => s.time), time)
    await p.click('#close')
    await p.keyboard.press('d')
    await p.waitForFunction(() => s.lane === 0)
    await p.screenshot({ path: 'checks/midnight-drive.jpg', quality: 92 })
    // Run the same fixed time steps as gameplay with the next collectible as the steering target.
    const result = await p.evaluate(() => {
      const step = () => update(1 / 60)
      for (let i = 0; i < 5500 && state === 'play'; i++) {
        const next = s.objects.find((o) => o.id === 'gem' || o.id === 'gate')
        steer(Math.sign(next.lane - s.target))
        step()
      }
      return [state, s.lit, s.score, s.time]
    })
    console.log('Finish', result)
    assert.equal(result[0], 'end')
    assert.equal(result[1], 6)
    await p.screenshot({ path: 'checks/midnight-win.jpg' })
    await p.click('#start')
    assert.deepEqual(await p.evaluate(() => [s.lit, s.score, s.charge]), [0, 0, 0])
    const cases = await p.evaluate(() => {
      s.charge = 2
      pass({ id: 'gate', lane: 1 })
      const missed = [s.lit, s.charge]
      pass({ id: 1, lane: 0 })
      const bump = [s.charge, s.speed]
      for (let i = 0; i < 5500 && state === 'play'; i++) update(1 / 60)
      return [missed, bump, state, s.time]
    })
    assert.deepEqual(cases, [[0, 2], [1, 12], 'end', 0])
    await p.reload()
    assert(await p.locator('#best').innerText())
    const mobile = await b.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 780 } })
    mobile.on('pageerror', (e) => errors.push(e.message))
    await mobile.goto(url, { waitUntil: 'networkidle' })
    await mobile.tap('#start')
    await mobile.tap('#right')
    await mobile.waitForFunction(() => s.lane === 1)
    await mobile.screenshot({ path: 'checks/midnight-touch.jpg' })
    await mobile.tap('#pause')
    await mobile.tap('#close')
    assert.equal(await mobile.evaluate(() => state), 'play')
    assert.deepEqual(errors, [])
    console.log(
      'Passed keyboard, touch, pause, win, replay, missed gate, collision, timeout, saved best and resource checks',
      url,
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
