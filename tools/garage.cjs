const { chromium } = require('playwright'),
  { pathToFileURL } = require('url'),
  assert = require('node:assert/strict'),
  fs = require('fs')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await b.newPage({ viewport: { width: 1152, height: 648 } })
    const errors = []
    p.on('pageerror', (e) => {
      console.error(e.message.slice(0, 180))
      errors.push(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        console.log(m.text().slice(0, 180))
        errors.push(m.text().slice(0, 120))
      }
    })
    await p.goto(pathToFileURL('Marine Drive.html').href + '#verify', { timeout: 90000 })
    await p.waitForFunction(() => window.verify || document.querySelector('#error'), null, { timeout: 90000 })
    if (await p.locator('#error').count()) throw Error(await p.locator('#error').innerText())
    const shot = async (name) => {
      await p.waitForTimeout(350)
      await p.screenshot({ path: 'checks/garage-' + name + '.jpg', quality: 88 })
    }
    await p.evaluate(() => verify.action('free'))
    await p.keyboard.press('m')
    await shot('map')
    await p.locator('[data-act=mygarage]').click()
    await shot('lot')
    const count = await p.evaluate(() => verify.g.collection.length)
    for (let i = 0; i < count; i++) {
      const photo = await p.evaluate((i) => {
        const { g, renderer, camera, scene } = verify,
          car = g.collection[i]
        const point = car.position.clone()
        camera.position.copy(car.localToWorld(point.clone().set(3.75, 1.68, -4.25)))
        point.y += 0.74
        camera.lookAt(point)
        renderer.render(scene, camera)
        return renderer.domElement.toDataURL('image/jpeg', 0.93).split(',')[1]
      }, i)
      fs.writeFileSync('checks/garage-' + i + '.jpg', Buffer.from(photo, 'base64'))
      console.log(
        await p.evaluate((i) => {
          const { g, frame, view, action, camera, route, playerPos } = verify
          const key = (code, on = true) =>
            document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
          const tap = (code) => {
            key(code)
            key(code, false)
          }
          const step = (n) => {
            for (let j = 0; j < n; j++) {
              frame(1 / 60)
              view(1 / 60)
            }
          }
          const check = (ok, msg) => {
            if (!ok) throw Error(msg)
          }
          const transition = (enter) => {
            check(g.boarding?.enter === enter, 'animation started')
            let moved = false,
              open = false
            tap('KeyE')
            check(g.boarding?.enter === enter, 'repeat input ignored')
            for (let j = 0; j < 280 && g.boarding; j++) {
              step(1)
              const m = g.boarding
              if (!m) break
              check(Math.abs(g.speed) < 0.001, 'stationary during animation')
              if (m.elapsed > 0.45 && m.elapsed < 0.65) {
                moved ||= g.hero.model.position.distanceTo(g.hero.seated) > 0.06
                open ||= m.bike || (m.door.panel.visible && m.door.panel.rotation.y < -0.7)
              }
            }
            check(moved && open && !g.boarding, 'transition completed')
            check(!g.auto.userData.door?.panel.visible, 'door closed')
          }
          const car = g.collection[i],
            u = car.userData,
            spot = car.position.clone()
          if (!u.spec.top) return u.spec.name + ' display'
          g.hero.root.position.copy(car.localToWorld(spot.clone().set(-1.55, 0, 0)))
          step(5)
          tap('KeyE')
          transition(true)
          check(g.driving && g.auto === car, 'enter ' + i)
          check(g.hero.model.parent === car && !g.hero.root.visible, 'driver seated')
          const wheel = u.wheels[0],
            initial = wheel.rotation.x
          key('KeyW')
          key('KeyA')
          step(32)
          check(
            g.speed > 2 && wheel.rotation.x !== initial && u.front[0].rotation.y > 0.1,
            'steering, wheel and speed',
          )
          if (u.spec.bike) check(car.rotation.z > 0.04 && u.wheels.length === 2, 'motorcycle lean and wheels')
          key('KeyA', false)
          key('KeyW', false)
          key('Space')
          step(42)
          key('Space', false)
          check(Math.abs(g.speed) < 0.05 && spot.distanceTo(car.position) > 0.7, 'braking')
          if (u.spec.bike) check(Math.abs(car.rotation.z) < 0.04, 'motorcycle upright after braking')
          check(camera.position.distanceTo(car.position) < 10, 'follow')
          key('KeyS')
          key('KeyD')
          step(14)
          key('KeyD', false)
          key('KeyS', false)
          check(g.speed < 0 && u.front[0].rotation.y < 0, 'reverse')
          tap('KeyN')
          step(2)
          check(g.headlights.visible && u.headlights.visible, 'lights')
          tap('KeyN')
          tap('KeyE')
          transition(false)
          check(!g.driving && g.hero.root.visible && g.hero.model.parent === g.hero.root, 'exit')
          action('park-' + i)
          check(car.position.distanceTo(spot) < 0.01, 'return')
          return u.spec.name + ' verified'
        }, i),
      )
    }
    for (const bay of [0, 5])
      console.log(
        await p.evaluate((bay) => {
          const { g, action, frame, view, route } = verify
          const send = (code, on = true) =>
            document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
          const step = () => {
            frame(1 / 60)
            view(1 / 60)
          }
          const taxis = g.traffic.filter((c) => c.o.userData.spec?.meta.id === 'taxi')
          if (taxis.length !== 6 || !taxis.some((c) => c.o.visible)) throw Error('taxi traffic')
          const car = g.collection[bay],
            spot = car.position.clone()
          action('mygarage')
          g.hero.root.position.copy(car.localToWorld(spot.clone().set(-1.55, 0, 0)))
          step()
          send('KeyE')
          send('KeyE', false)
          for (let j = 0; j < 260 && g.boarding; j++) step()
          if (!g.driving || g.auto !== car) throw Error('vehicle selection ' + bay)
          send('KeyW')
          const heading = route(1584).h - Math.PI / 2
          let turn = false
          const samples = []
          for (let i = 0; i < 300 && g.road.d > 11.6; i++) {
            const left = (bay !== 5 || i >= 21) && g.angle > heading + 0.12
            if (turn !== left) send('KeyA', left)
            turn = left
            step()
            if (i % 20 === 0) samples.push([g.road.s, g.road.d, g.angle, g.speed].map((x) => +x.toFixed(2)))
          }
          send('KeyW', false)
          send('KeyA', false)
          if (g.road.d > 12) throw Error('driveway obstructed ' + JSON.stringify(samples))
          if (bay === 5) {
            send('KeyE')
            send('KeyE', false)
            if (g.boarding || !g.driving || g.speed < 4) throw Error('unsafe dismount')
          }
          action('park-' + bay)
          step()
          if (g.driving || car.position.distanceTo(spot) > 0.01) throw Error('return while driving')
          g.hero.root.position.copy(car.position)
          step()
          if (g.hero.root.position.distanceTo(car.position) < (bay === 5 ? 0.72 : 1))
            throw Error('walk through parked car')
          return { bay, taxis: taxis.length, exit: samples }
        }, bay),
      )
    const poses = await p.evaluate(() => {
      const { g, scene, camera, frame, view, renderer, route, action } = verify
      const car = g.collection.find((c) => c.userData.spec.meta.id === 'c60')
      const enter = () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }))
        document.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }))
      }
      action('mygarage')
      g.hero.root.position.copy(car.localToWorld(car.position.clone().set(-1.6, 0, 0)))
      frame(1 / 60)
      enter()
      for (let j = 0; j < 260 && g.boarding; j++) frame(1 / 60)
      if (g.auto !== car || g.hero.model.parent !== car) throw Error('driver missing')
      // Reproduce the first frame after a shadow pass with the car moving.
      renderer.shadowMap.needsUpdate = true
      renderer.render(scene, camera)
      const q = route(1584, -18, 0.16)
      car.position.copy(q)
      g.yaw = g.angle = q.h
      frame(1 / 60)
      const result = {}
      for (const [name, x, y, z] of [
        ['side', -2.35, 1.53, 0.58],
        ['front', -1.22, 1.82, -1.98],
        ['over', -0.49, 1.85, 1.67],
      ]) {
        camera.position.copy(car.localToWorld(q.clone().set(x, y, z)))
        camera.lookAt(car.localToWorld(q.clone().set(-0.36, 0.98, 0.29)))
        renderer.render(scene, camera)
        result[name] = renderer.domElement.toDataURL('image/jpeg', 0.9).split(',')[1]
        if (name === 'side') {
          renderer.render(scene, camera)
          result.repeat = renderer.domElement.toDataURL('image/jpeg', 0.9).split(',')[1]
        }
      }
      view(0)
      return result
    })
    for (const [name, data] of Object.entries(poses))
      fs.writeFileSync('checks/driver-' + name + '.jpg', Buffer.from(data, 'base64'))
    assert.ok(poses.repeat === poses.side, 'driver pose changed between stationary frames')
    await shot('seated')
    await p.keyboard.press('e')
    await p.waitForFunction(() => !verify.g.boarding)
    await shot('on-foot')
    await p.evaluate(() => verify.action('park-1'))
    if (process.env.MARINE_BENCH) {
      await p.setViewportSize({ width: 1366, height: 768 })
      const result = await p.evaluate(async () => {
        const { g, action, renderer, frame, route } = verify
        const gl = renderer.getContext()
        const data = {
          gpu: gl.getParameter(
            gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER,
          ),
        }
        const key = (code, on = true) =>
          document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
        action('mygarage')
        const car = g.collection[0]
        g.hero.root.position.copy(car.localToWorld(car.position.clone().set(-1.55, 0, 0)))
        frame(1 / 60)
        key('KeyE')
        key('KeyE', false)
        for (let j = 0; j < 260 && g.boarding; j++) frame(1 / 60)
        if (g.auto !== car) throw Error('benchmark vehicle')
        for (const mode of ['Balanced', 'Performance']) {
          if (mode === 'Performance') {
            action('help')
            action('quality')
            action('quality')
            action('resume')
          }
          const q = route(1570, -6.4, 0.018)
          g.auto.position.copy(q)
          g.yaw = g.angle = q.h
          g.speed = 0
          key('KeyW')
          const frames = []
          let prev = performance.now(),
            start = prev
          while (prev - start < 5300) {
            const time = await new Promise(requestAnimationFrame)
            if (prev - start > 1100) frames.push(time - prev)
            prev = time
          }
          key('KeyW', false)
          const fps = Math.round((1000 * frames.length) / frames.reduce((a, b) => a + b, 0))
          data[mode] = {
            fps,
            p95: frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.95)],
            width: gl.drawingBufferWidth,
            height: gl.drawingBufferHeight,
            s: g.road.s,
            draws: renderer.info.render.calls,
          }
        }
        return data
      })
      console.log(result)
      fs.writeFileSync('checks/garage-perf.json', JSON.stringify(result, null, 2))
      await shot('drive')
    }
    await p.keyboard.press('g')
    await p.locator('[data-act=collection]').click()
    await shot('return')
    assert.equal(await p.locator('[data-act=park-5]').count(), 1)
    await p.locator('[data-act=park-0]').click()
    await p.evaluate(() => verify.action('credits'))
    await shot('credits')
    assert.equal(await p.locator('details').count(), count)
    await p.locator('summary').first().click()
    assert.match(await p.locator('pre').first().innerText(), /OUTPISTON/)
    await shot('license')
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 800))
  process.exitCode = 1
})
