const { chromium } = require('playwright')
const { pathToFileURL } = require('url')
const assert = require('node:assert/strict')

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
    const errors = []
    page.on('pageerror', (err) => {
      errors.push(err.message)
      console.log(err.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.goto(pathToFileURL('Marine Drive.html').href + '#verify')
    await page.waitForFunction(() => window.verify, null, { timeout: 60000 })
    const snap = async (name) => {
      await page.waitForTimeout(350)
      await page.screenshot({ path: 'checks/' + name + '.jpg', quality: 91 })
    }
    await page.locator('[data-act=free]').click()
    for (let [index, name] of [
      [3, 'Wankhede'],
      [1, 'Brabourne'],
    ]) {
      if (index === 1) await page.evaluate(() => verify.action('go1'))
      await page.waitForFunction(
        (n) => document.getElementById('notice')?.innerText.includes('Enter ' + n),
        name,
      )
      await page.keyboard.press('j')
      await page.waitForFunction((i) => verify.g.tour?.index === i && !verify.g.driving, index)
      await snap(name + '-field')
      await page.keyboard.press('e')
      await page.waitForFunction(() => verify.g.driving && !verify.g.tour)
      await page.evaluate((i) => verify.action('visit' + i), index)
      const gates = await page.evaluate(() => verify.g.tour.gates)
      for (let gate of gates) {
        const result = await page.evaluate(
          ({ index, gate }) => {
            let { g, action, playerPos, frame } = verify
            const press = (code, active) =>
              document.dispatchEvent(new KeyboardEvent(active ? 'keydown' : 'keyup', { code }))
            const run = (frames) => {
              for (let i = 0; i < frames; i++) frame(1 / 60)
            }
            action('visit' + index)
            let venue = g.tour,
              p = playerPos(),
              a = (gate * Math.PI) / 48
            const set = (r) => p.set(venue.x + Math.cos(a) * r, 0, venue.z + Math.sin(a) * r)
            const radius = () => Math.hypot(venue.x - p.x, venue.z - p.z)
            g.yaw = a - Math.PI / 2
            set(gate === venue.gates[0] ? 150 : 114)
            run(1)
            press('KeyW', true)
            press('ShiftLeft', true)
            let steps = gate === venue.gates[0] ? 925 : 565
            run(steps)
            const inside = radius()
            g.yaw += Math.PI
            run(steps)
            const outside = radius()
            press('ShiftLeft', false)
            press('KeyW', false)
            action('go' + index)
            p = playerPos()
            set(116)
            g.yaw = g.angle = a - Math.PI / 2
            run(1)
            press('KeyW', true)
            run(240)
            press('KeyW', false)
            const car = radius()
            return { inside, outside, car }
          },
          { index, gate },
        )
        console.log(name, gate, result)
        if (result.inside > 70 || result.outside < 107 || result.car > 70) errors.push(name + ' gate ' + gate)
      }
      for (let [tag, d] of [
        ['gate', 121],
        ['tunnel', 91],
        ['exit', 59],
      ]) {
        await page.evaluate(
          ({ index, d }) => {
            verify.action('visit' + index)
            let { g, playerPos, frame } = verify,
              v = g.tour,
              a = (v.gates[0] * Math.PI) / 48
            playerPos().set(v.x + Math.cos(a) * d, 0.034, v.z + Math.sin(a) * d)
            g.yaw = a - Math.PI / 2 + (d === 59 ? Math.PI : 0)
            g.hero.root.rotation.y = -g.yaw
            g.until = 0
            frame(0.01)
            g.until = 0
          },
          { index, d },
        )
        await snap(name + '-' + tag)
      }
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
