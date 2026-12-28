const { chromium } = require('playwright'),
  { pathToFileURL } = require('url')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 810 } })
    p.on('pageerror', (e) => console.log(e.message))
    await p.goto(pathToFileURL('Marine Drive.html').href + '#verify')
    await p.waitForFunction(() => window.verify, null, { timeout: 60000 })
    console.log(
      await p.evaluate(async () => {
        const { g, renderer, action } = verify,
          gl = renderer.getContext(),
          list = []
        action('free')
        for (let type of [1, 2, 3, 4]) {
          if (type === 2) (renderer.setPixelRatio(0.7), renderer.setSize(innerWidth, innerHeight, false))
          if (type === 3) renderer.shadowMap.enabled = false
          if (type === 4) document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }))
          await new Promise((r) => setTimeout(r, 1200))
          let start = performance.now(),
            a = start,
            i = 0
          while (a - start < 1900) {
            await new Promise((r) => requestAnimationFrame(r))
            a = performance.now()
            i++
          }
          list.push([(i * 1000) / (a - start), JSON.stringify(renderer.info.render)])
        }
        return list
      }),
    )
  } finally {
    await browser.close()
  }
})()
