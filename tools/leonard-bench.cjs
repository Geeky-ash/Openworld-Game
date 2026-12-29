// Measure on this machine with Chrome's selected adapter, including the browser frame loop.
const { chromium } = require('playwright')
const { pathToFileURL } = require('url')
const assert = require('node:assert/strict')
const fs = require('fs')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 120)))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 120))
    })
    const results = []
    const url = pathToFileURL('Marine Drive.html').href
    async function sample(mode) {
      const data = await p.evaluate(async (mode) => {
        const { renderer, g } = verify
        const gl = renderer.getContext()
        const gpu = gl.getParameter(
          gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER,
        )
        const press = (code, on) =>
          document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
        const values = []
        let prev = performance.now(),
          start = prev,
          dir,
          now = prev
        while (now - start < 5300) {
          let code = Math.floor((now - start) / 1140) % 2 === 0 ? 'KeyS' : 'KeyW'
          if (dir !== code) {
            if (dir) press(dir, false)
            press(code, true)
            dir = code
          }
          now = await new Promise(requestAnimationFrame)
          if (now - start > 850) values.push(now - prev)
          prev = now
        }
        press(dir, false)
        values.sort((a, b) => a - b)
        return {
          mode,
          gpu,
          width: gl.drawingBufferWidth,
          height: gl.drawingBufferHeight,
          frames: values.length,
          fps: Math.round((1000 * values.length) / values.reduce((a, b) => a + b, 0)),
          p95ms: +values[Math.floor(values.length * 0.95)].toFixed(2),
          draws: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          hipXZ: [g.hero.hips.position.x, g.hero.hips.position.z],
        }
      }, mode)
      console.log(data)
      results.push(data)
      assert.deepEqual(data.hipXZ, [0, 0])
    }
    await p.goto(url + '#verify')
    await p.waitForFunction(() => window.verify, null, { timeout: 85000 })
    await p.locator('[data-act=free]').click()
    await p.keyboard.press('f')
    await p.waitForFunction(() => verify.g.hero.root.visible)
    await p.keyboard.press('c')
    await p.waitForFunction(() => verify.g.hero.name === 'Crouching Idle')
    await p.keyboard.press('c')
    await p.keyboard.press('h')
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    await p.waitForFunction(() => verify.g.hero.name === 'Injured Run')
    await p.keyboard.up('w')
    await p.keyboard.up('Shift')
    await p.keyboard.press('h')
    await sample('Promenade')
    await p.keyboard.press('p')
    await p.locator('[data-act=home]').click()
    await p.locator('[data-act=training]').click()
    await p.waitForSelector('#practice #status strong', { timeout: 40000 })
    await p.keyboard.press('b')
    await p.keyboard.down('w')
    await p.waitForFunction(() =>
      document.querySelector('#status strong').innerText.toLowerCase().includes('jumping down'),
    )
    await p.keyboard.up('w')
    await p.waitForTimeout(1000)
    await p.locator('#exit').click()
    await p.waitForSelector('[data-act=training]', { timeout: 90000 })
    await p.goto(url + '#training-verify')
    await p.reload()
    await p.waitForFunction(() => window.verify?.tick, null, { timeout: 40000 })
    await sample('Movement practice')
    assert.deepEqual(errors, [])
    fs.writeFileSync('checks/leonard-perf.json', JSON.stringify(results, null, 2))
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.message.slice(0, 320))
  process.exitCode = 1
})
