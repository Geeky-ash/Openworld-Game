const { chromium } = require('playwright'),
  { pathToFileURL } = require('url'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--autoplay-policy=no-user-gesture-required',
    ],
  })
  const errors = []
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 810 } })
    p.on('console', (a) => {
      if (a.type() === 'error') errors.push(a.text())
      console.log(a.text().slice(0, 1050))
    })
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.stack.slice(0, 1400))
    })
    await p.goto(pathToFileURL('Marine Drive.html').href + '#verify')
    await p.waitForFunction(() => window.verify, null, { timeout: 60000 })
    const snap = async (n) => {
      await p.waitForTimeout(400)
      await p.screenshot({ path: 'checks/' + n + '.jpg', quality: 94, timeout: 50000 })
      console.log(n)
    }
    const click = async (act) => {
      await p.locator('[data-act="' + act + '"]').click({ timeout: 24000 })
    }
    const key = async (k) => {
      await p.keyboard.press(k)
      await p.waitForTimeout(180)
    }
    const state = async () =>
      p.evaluate(() => {
        let { g, renderer } = verify
        return {
          menu: g.menu,
          health: g.health,
          s: g.road.s,
          d: g.road.d,
          time: g.time,
          speed: g.speed,
          walking: !g.driving,
          heat: g.heat,
          gun: g.weapon,
          ammo: g.ammo,
          job: g.job,
          talk: g.talk?.name,
          info: renderer.info.render,
        }
      })
    await snap('start')
    await click('events')
    await snap('events')
    await click('back')
    await click('free')
    await snap('free')
    await key('n')
    await snap('dusk')
    await key('n')
    console.log(await state())
    await key('f')
    await p.waitForFunction(() => !verify.g.boarding)
    await snap('foot')
    console.log(await state())
    await key('e')
    await snap('talk')
    await click('back')
    await key('m')
    await snap('map')
    await click('visit3')
    await snap('stadium')
    await key('e')
    await key('m')
    await click('go3')
    await key('c')
    await key('c')
    await snap('bird')
    await key('p')
    await snap('pause')
    await click('garage')
    await snap('garage')
    await click('paint2')
    await click('back')
    await click('resume')
    await key('t')
    await click('race2')
    await snap('race')
    await p.keyboard.down('w')
    await p.waitForTimeout(800)
    await p.keyboard.up('w')
    console.log(await state())
    await key('p')
    await click('leave')
    await p.evaluate(() => verify.action('gallery'))
    await snap('range')
    await key('1')
    await p.mouse.click(480, 340)
    await key('r')
    console.log(await state())
    await key('p')
    await click('help')
    await snap('help')
    assert.equal(errors.length, 0)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
