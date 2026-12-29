const { chromium } = require('playwright')
const { pathToFileURL } = require('url')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 576 } })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 160))
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(0, 120))
        console.log(errors.at(-1))
      }
    })
    await p.goto(pathToFileURL('Marine Drive.html').href + '#verify')
    await p.waitForFunction(() => window.verify, null, { timeout: 60000 })
    console.log(
      await p.evaluate(() => {
        const { g, action, view, frame, route, playerPos } = verify
        const check = (ok, msg) => {
          if (!ok) throw new Error(msg)
        }
        const key = (code, on = true) =>
          document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
        const tap = (code) => {
          key(code)
          key(code, false)
        }
        const step = (count = 12) => {
          for (let i = 0; i < count; i++) {
            frame(1 / 60)
            view(1 / 60)
          }
        }
        const pose = (name) => {
          step()
          check(g.hero.name === name, g.hero.name + ' expected ' + name)
        }
        const mouse = (button, on = true) =>
          (on ? document.querySelector('#view') : window).dispatchEvent(
            new MouseEvent(on ? 'mousedown' : 'mouseup', { button }),
          )
        window.testStreet = { key, tap, step, check, mouse }
        action('free')
        const counts = {}
        verify.scene.traverse((o) => {
          const k = o.material?.userData.scenery
          if (k && o.isInstancedMesh) counts[k] = (counts[k] || 0) + o.count
        })
        check(Object.keys(counts).length === 6, 'scenery ' + JSON.stringify(counts))
        window.sceneStats = counts
        const { scene, camera, renderer } = verify
        window.previews = {}
        for (const name of ['covered', 'jacaranda', 'pot', 'shrub', 'small', 'rocks']) {
          let best = Infinity,
            point
          scene.traverse((o) => {
            if (o.material?.userData.scenery !== name || !o.visible) return
            const m = o.matrix.clone()
            for (let i = 0; i < o.count; i++) {
              o.getMatrixAt(i, m)
              const v = o.position.clone().setFromMatrixPosition(m),
                d = v.distanceTo(playerPos())
              if (d < best) {
                point = v
                best = d
              }
            }
          })
          if (!point) continue
          const scale = { covered: 4, jacaranda: 12, pot: 1.45, small: 6, shrub: 1.7, rocks: 3 }[name]
          const axis = route(1584).h
          const side = name === 'rocks' ? 1 : -1
          const offset = point
            .clone()
            .set(side * 0.95, name === 'rocks' ? 1.5 : 0.52, 0.6)
            .multiplyScalar(scale)
            .applyAxisAngle(point.clone().set(0, 1, 0), -axis)
          camera.position.copy(point).add(offset)
          point.y += scale * (name === 'covered' ? 0.2 : 0.42)
          camera.lookAt(point)
          renderer.render(scene, camera)
          window.previews[name] = renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1]
        }
        tap('KeyF')
        for (let i = 0; i < 150 && g.boarding; i++) step(1)
        step()
        for (const [key, root, h] of [
          ['dog', g.pets[0].root, 0.32],
          ['cat', g.pets[1].root, 0.23],
          ['meera', g.npcs[6].root, 1.17],
        ]) {
          const p = root.position.clone()
          p.y += h
          camera.position.copy(root.localToWorld(p.clone().set(3 * h, h * 1.6, 3 * h)))
          camera.lookAt(p)
          renderer.render(scene, camera)
          window.previews[key] = renderer.domElement.toDataURL('image/jpeg', 0.9).split(',')[1]
        }
        const active = g.npcs.filter((n) => n.root.visible)
        check(active.length <= 12 && new Set(active.map((n) => n.name)).size === active.length, 'crowd cap')
        check(g.talk?.name === 'Meera', 'interaction')
        check(
          active.some((n) => n.full) &&
            active.some((n) => !n.full) &&
            active.filter((n) => n.full).length <= 4,
          'LOD limits',
        )
        for (const n of active) {
          const far = n.root.getObjectByName('FarBody'),
            near = n.root.getObjectByName('NearBody')
          check(
            far.visible !== near.visible && near.visible === n.full && far.geometry.index.count < 10000,
            'reduced mesh',
          )
        }
        check(
          g.pets.length === 4 &&
            g.pets.some((a) => a.name === 'Idle') &&
            g.pets.some((a) => a.name === 'Walk'),
          'pets',
        )
        const dog = g.pets[0],
          cat = g.pets[1]
        const car = g.traffic[0]
        Object.assign(car, { s: dog.s - 4, d: -12, v: 15 })
        step(4)
        check(dog.name === 'Run' && dog.d < -17.1, 'avoids traffic')
        car.s = g.road.s - 195
        car.d = -10
        tap('Digit3')
        step()
        check(g.weapon === 3 && g.hero.muzzle.distanceTo(playerPos()) < 2.5, 'rifle')
        mouse(2)
        step()
        check(g.aim, 'aim')
        const old = cat.s
        mouse(0)
        step(70)
        check(cat.name === 'Run' && cat.s > old + 4, 'gunfire flight')
        mouse(0, false)
        check(g.ammo[3] === 4, 'single shot')
        tap('KeyR')
        step()
        check(g.reload > 0, 'reload')
        step(140)
        check(g.ammo[3] === 5, 'five rounds')
        mouse(2, false)
        tap('KeyC')
        pose('Idle Crouching Aiming')
        for (const [k, n] of [
          ['KeyS', 'Walk Crouching Backward'],
          ['KeyA', 'Walk Crouching Left'],
          ['KeyW', 'Rifle Crouch Walk'],
        ]) {
          key(k)
          pose(n)
          key(k, false)
        }
        key('KeyW')
        key('ShiftLeft')
        pose('Crouched Run')
        key('KeyW', false)
        key('ShiftLeft', false)
        tap('KeyZ')
        pose('Crouch To Prone')
        step(120)
        check(g.proneTime === 1.8, 'prone held')
        tap('KeyZ')
        step(115)
        tap('KeyC')
        pose('Crouch To Standing With Rifle')
        step(80)
        tap('KeyQ')
        step()
        check(!g.weapon, 'holster')
        tap('Digit1')
        step()
        check(g.weapon === 1, 'pistol')
        tap('Digit3')
        step()
        return 'Rifle, aim, bolt lock, reload, crouch, prone, holster and pistol passed'
      }),
    )
    console.log(await p.evaluate(() => window.sceneStats))
    for (const [id, base] of Object.entries(await p.evaluate(() => previews)))
      require('fs').writeFileSync('checks/street-' + id + '.jpg', Buffer.from(base, 'base64'))
    const shot = async (name) => {
      await p.waitForTimeout(360)
      await p.screenshot({ path: 'checks/street-' + name + '.jpg', quality: 87 })
    }
    await shot('rifle')
    const side = await p.evaluate(() => {
      const { camera, scene, renderer, g } = verify
      const root = g.hero.root
      const target = root.position.clone()
      target.y += 1.24
      camera.position.copy(root.localToWorld(target.clone().set(1.9, 1.46, -0.64)))
      camera.lookAt(target)
      renderer.render(scene, camera)
      return renderer.domElement.toDataURL('image/jpeg', 0.91).split(',')[1]
    })
    require('fs').writeFileSync('checks/street-side.jpg', Buffer.from(side, 'base64'))
    assert.match(await p.locator('#speed').innerText(), /bolt action/i)
    assert(await p.locator('#cross').isVisible())
    await p.keyboard.press('z')
    await p.evaluate(() => testStreet.step(115))
    await shot('prone')
    await p.evaluate(() => {
      const { tap, step, check } = testStreet,
        { g } = verify
      tap('KeyZ')
      step(120)
      g.health = 0
      step()
      check(g.hero.name === 'Crouch Death', 'death')
      step(152)
      check(g.menu === 'result', 'result')
    })
    if (process.env.MARINE_BENCH) {
      await p.setViewportSize({ width: 1366, height: 768 })
      const results = await p.evaluate(async () => {
        const { g, action, renderer } = verify,
          { tap, key } = testStreet
        const gl = renderer.getContext()
        const gpu = gl.getParameter(
          gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER,
        )
        const stats = { gpu }
        for (const mode of ['Balanced', 'Performance']) {
          action('free')
          if (mode === 'Performance') {
            action('help')
            action('quality')
            action('quality')
            action('resume')
          }
          tap('KeyF')
          for (let i = 0; i < 150 && g.boarding; i++) testStreet.step(1)
          tap('Digit3')
          key('KeyW')
          const frames = []
          let prev = performance.now(),
            start = prev
          while (prev - start < 6500) {
            const now = await new Promise(requestAnimationFrame)
            if (prev - start > 1500) frames.push(now - prev)
            prev = now
          }
          key('KeyW', false)
          const fps = Math.round((1000 * frames.length) / frames.reduce((a, b) => a + b, 0))
          stats[mode] = {
            fps,
            p95: frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.95)],
            quality: g.save.quality,
            width: gl.drawingBufferWidth,
            height: gl.drawingBufferHeight,
            draws: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
          }
        }
        return stats
      })
      console.log(results)
      require('fs').writeFileSync('checks/street-perf.json', JSON.stringify(results, null, 2))
    }
    assert.deepEqual(errors, [])
    console.log('HUD, prone and death passed')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 700))
  process.exitCode = 1
})
