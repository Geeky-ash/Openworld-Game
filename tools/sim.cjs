const { chromium } = require('playwright'),
  { pathToFileURL } = require('url'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const errors = []
  try {
    const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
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
    const data = await p.evaluate(() => {
      let { g, action, frame, view, renderer, playerPos, spawn, route, race, menu } = window.verify
      const gl = renderer.getContext(),
        gpu = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
      const press = (code, active = true) =>
        document.dispatchEvent(new KeyboardEvent(active ? 'keydown' : 'keyup', { code }))
      const tap = (code) => {
        press(code)
        press(code, false)
        if (code === 'KeyF') for (let i = 0; i < 300 && g.boarding; i++) frame(1 / 60)
      }
      let all = { gpu },
        dt = 1 / 60
      action('free')
      const traffic = g.traffic
      const sampleImpact = (speed, other, side = false) => {
        const start = route(1584, -6.45, 0.018)
        g.auto.position.copy(start)
        g.angle = g.yaw = start.h
        g.nearCenter = start.clone()
        g.near = []
        g.speed = speed
        g.traffic = []
        if (other === null) {
          const center = start.clone().set(side ? 1.47 : 0, 0, -1.18 - speed * dt - (side ? 0 : 1.47))
          center.applyAxisAngle(start.clone().set(0, 1, 0), -start.h).add(start)
          g.near.push({ x: center.x, z: center.z, r: 0.5 })
        } else {
          g.traffic = [{ ...traffic[0], s: 1586, d: -6.45, v: other, cool: 0, pause: 0 }]
        }
        frame(dt)
        if (g.damage > 0 || g.shake > 0) throw Error('Vehicle impact triggered screen effects')
        return g.health
      }
      const light = [
        sampleImpact(8, 0),
        sampleImpact(30, 24),
        sampleImpact(10, null),
        sampleImpact(35, null, true),
      ]
      const hard = sampleImpact(28, null)
      const repeated = sampleImpact(32, 0)
      g.time += 2.1
      const later = sampleImpact(32, 0)
      if (light.some((h) => h !== 100) || hard >= 100 || repeated !== hard || later >= repeated)
        throw Error('Impact health ' + JSON.stringify({ light, hard, repeated, later }))
      all.impacts = { light, hard, repeated, later }
      g.traffic = traffic
      g.nearCenter = null
      action('free')
      function run(i) {
        if (i >= 0) action('race' + i)
        press('KeyW')
        press('ShiftLeft')
        let log = [],
          fail
        let dest = 10.02,
          hold = 0
        function steer() {
          let sign = g.race?.sign || 1,
            side = -sign * g.road.d
          let lanes = [2.85, 6.45, 10.02],
            cost = (a) => 0
          let obstacles = g.traffic.filter(
            (c) => c.sign === sign && (c.s - g.road.s) * sign > -4 && (c.s - g.road.s) * sign < 86,
          )
          const risk = (d) =>
            obstacles.reduce(
              (score, c) =>
                Math.abs(Math.abs(c.d) - d) < 2.2 ? score + 120 - (c.s - g.road.s) * sign : score,
              0,
            ) +
            Math.abs(d - dest) * 0.75
          if (hold-- <= 0 && risk(dest) > 23) {
            dest = lanes.sort((a, b) => risk(a) - risk(b))[0]
            hold = 30
          }
          let dh = Math.atan2(
            Math.sin(g.angle - g.road.h - (sign < 0 ? Math.PI : 0)),
            Math.cos(g.angle - g.road.h - (sign < 0 ? Math.PI : 0)),
          )
          let pred = side - dh * g.speed * 0.35 - 0.022 * g.steer * g.speed
          press('KeyA', dest - pred > 1)
          press('KeyD', dest - pred < -1)
        }
        for (let j = 0; j < 8500 && !g.menu; j++) {
          if (j % 3 === 0) steer()
          frame(dt)
          if (j % 600 === 0)
            log.push([j / 60, Math.round(g.speed), Math.round(g.road.s), Math.round(g.road.d), g.race?.next])
          if (g.race && g.race.time > 0 && Math.abs(g.road.d) > 13 && !fail) fail = [g.road.s, g.road.d]
        }
        for (let code of ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft']) press(code, false)
        return { result: g.result, s: g.road.s, d: g.road.d, log, fail }
      }
      for (let i = 0; i < 3; i++) all[i] = run(i)
      action('free')
      tap('KeyF')
      frame(dt)
      tap('KeyE')
      all.speaker = g.speaker?.name
      action('courier')
      tap('KeyF')
      all.courier = run(-1)
      action('free')
      tap('KeyF')
      tap('Digit2')
      view(0)
      let canvas = document.querySelector('#view')
      canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0 }))
      for (let i = 0; i < 22; i++) frame(dt)
      window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }))
      let ammo = g.ammo[2]
      tap('KeyR')
      for (let i = 0; i < 110; i++) frame(dt)
      all.shoot = { ammo, reload: g.ammo[2], cop: g.patrol.some((o) => o.visible), heat: g.heat }
      action('free')
      tap('KeyF')
      tap('Space')
      press('KeyW')
      press('ShiftLeft')
      let peak = 0
      for (let i = 0; i < 120; i++) {
        frame(dt)
        peak = Math.max(peak, g.jump)
      }
      all.walk = { s: g.road.s, peak }
      action('free')
      action('gallery')
      for (let t of g.targets) {
        let q = playerPos(),
          dx = t.position.x - q.x,
          dz = t.position.z - q.z,
          l = Math.hypot(dx, dz)
        g.yaw = Math.atan2(dx, -dz) - Math.asin(0.54 / l)
        g.pitch = Math.atan2(t.position.y - q.y - 1.62, l)
        view(0)
        canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0 }))
        window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }))
        for (let i = 0; i < 24 && !g.menu; i++) frame(dt)
      }
      all.range = g.result
      all.cash = g.save.cash
      all.winCount = g.save.wins.length
      return all
    })
    console.log(JSON.stringify(data))
    assert.equal(data.winCount, 3)
    assert.equal(data.courier.result.win, true)
    assert.equal(data.range.win, true)
    assert.ok(!data.shoot.cop && data.shoot.heat > 0 && data.shoot.ammo < 30 && data.shoot.reload === 30)
    assert.ok(data.walk.peak > 0.5 && data.walk.s > 1593)
    await p.waitForSelector('.result', { timeout: 12000 })
    await p.evaluate(() => {
      verify.action('free')
      verify.action('garage')
      verify.action('upgrade')
      verify.action('paint1')
      verify.action('car1')
    })
    for (let i of [1, 2]) {
      await p.evaluate((i) => {
        verify.action('car' + i)
        verify.action('resume')
      }, i)
      await p.waitForTimeout(500)
      await p.screenshot({ path: 'checks/car' + i + '.jpg', quality: 94, timeout: 40000 })
      await p.evaluate(() => verify.action('garage'))
    }
    await p.reload()
    await p.waitForFunction(() => window.verify, null, { timeout: 60000 })
    const save = await p.evaluate(() => verify.g.save)
    console.log('Restored', save)
    assert.equal(save.vehicle, 2)
    assert.equal(save.level, 1)
    assert.equal(save.wins.length, 3)
    assert.equal(save.cash, data.cash - 2000)
    assert.equal(save.jobs, 2)
    assert.equal(errors.length, 0)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
