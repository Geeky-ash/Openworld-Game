const { chromium } = require('playwright'),
  { pathToFileURL } = require('url')
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    p.on('console', (a) => console.log(a.text().slice(0, 1700)))
    p.on('pageerror', (e) => console.log(e.stack.slice(0, 1200)))
    await p.goto(pathToFileURL('build/test.html').href)
    await p.waitForFunction(() => window.ready, null, { timeout: 40000 })
    let shots = {
      title: [1870, -8.6, -4.85, 1.36, -4.84, 1.7, 1.6, 0, -1.7],
      title2: [2262, -8.6, -4.65, 1.36, -4.4, 1.12, 1.45, 0, -1.72],
      title3: [1584, -8.1, -4.7, 1.3, -4.68, 0.95, 1.65, 0, -1.74],
      drive: [725, -6, 0, 3.1, -7.1, 6, 1.04],
      man: [1670, -9, -2.7, 1.63, -2.88, 0, 1.07, 1, -2],
      face: [1670, -9, -3.2, 1.34, 2.5, 0, 1.16, 1, -2],
      gun: [1630, -9, -1.35, 1.59, -2.1, 1, 1.41, 2, -1.5],
      sky: [1550, -8, -80, 130, -70, 0, 10, 0, 143],
      shore: [2010, -10, 6, 2.2, 4, 0, 1, 0, -13],
      night: [1190, -8, 0, 3, -7, 5, 1, 0, 0, true],
    }
    for (let [n, v] of Object.entries(shots)) {
      await p.evaluate((v) => window.snap(...v), v)
      await p.screenshot({ path: 'checks/' + n + '.jpg', quality: 90, timeout: 30000 })
    }
  } finally {
    await browser.close()
  }
})()
