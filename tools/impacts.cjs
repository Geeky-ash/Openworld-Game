const { chromium } = require('playwright')
const { pathToFileURL } = require('url')
const fs = require('fs')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(pathToFileURL('Marine Drive.html').href + '#verify', { timeout: 90000 })
    await page.waitForFunction(() => window.verify, null, { timeout: 90000 })
    const pictures = await page.evaluate(() => {
      const { g, action, frame, view, route, renderer, camera, scene } = verify
      const pics = {}
      const check = (ok, label) => {
        if (!ok) throw Error(label)
      }
      const steps = (count) => {
        for (let i = 0; i < count; i++) frame(1 / 60)
      }
      const tap = (code) =>
        ['keydown', 'keyup'].forEach((k) => document.dispatchEvent(new KeyboardEvent(k, { code })))
      const shot = (name, center, x, y, z) => {
        camera.position.copy(center).add(center.clone().set(x, y, z))
        camera.lookAt(center)
        renderer.shadowMap.needsUpdate = true
        renderer.render(scene, camera)
        pics[name] = renderer.domElement.toDataURL('image/jpeg', 0.91).split(',')[1]
      }
      action('free')
      const start = () => {
        action('free')
        g.auto.position.copy(route(1584, -6.45, 0.018))
        g.angle = route(1584).h
        g.nearCenter = null
      }
      const traffic = g.traffic,
        n = g.npcs[6]
      g.traffic = []
      const knock = (speed, label) => {
        start()
        Object.assign(n, { s: 1586, d: -6.11, v: 0, fear: 0 })
        g.speed = speed
        steps(1)
        check(n.fall && n.root.visible && g.heat > 0, 'visible pedestrian impact')
        const origin = n.root.position.clone()
        const duration = n.fall.duration
        const half = Math.round(Math.sqrt((2 * n.fall.lift) / 9.81) * 60)
        steps(half)
        const hip = n.root.getObjectByName('Hips')
        const mid = hip.getWorldPosition(origin.clone())
        check(mid.y > 1, 'airborne ' + mid.y)
        shot(label + '-air', mid, 3, 1, 2.6)
        steps(Math.ceil(duration * 60) - half + 13)
        const landed = hip.getWorldPosition(origin.clone())
        check(n.root.visible && landed.y < 0.52, 'landed ' + landed.y)
        shot(label + '-ground', landed, 2.6, 1.4, 2.5)
        const distance = origin.distanceTo(n.root.position)
        steps(130)
        check(!n.fall && n.root.visible && n.fear > 0, 'recovered')
        return distance
      }
      const slow = knock(6, 'slow'),
        fast = knock(26, 'fast')
      check(fast > slow + 2, 'launch scales with speed ' + slow + ' ' + fast)
      start()
      const taxi = traffic[0]
      g.traffic = [taxi]
      Object.assign(taxi, { s: 1586.45, d: -6.45, v: 0, pause: 0, cool: 0 })
      g.speed = 32
      steps(1)
      const u = g.auto.userData
      check(u.dents?.size && taxi.o.userData.dents?.size, 'both vehicles dented')
      check(!traffic[3].o.userData.damage, 'shared geometry unaffected')
      check(g.health < 100 && g.damage <= 0 && g.shake === 0, 'no flash or shake')
      const hood = g.auto.localToWorld(g.auto.position.clone().set(0, 0.54, -1.9))
      g.traffic = []
      taxi.o.visible = false
      shot('hood', hood, 1.85, 1.1, -2.24)
      g.speed = 0
      tap('KeyR')
      check(!u.damage && !u.dents && taxi.o.userData.damage, 'independent repair')
      shot('repaired', hood, 1.85, 1.1, -2.24)
      start()
      const lamp = g.near.find((w) => w.object?.kind === 'lamp')
      check(lamp, 'lamp in world')
      g.auto.position.set(lamp.x, 0.13, lamp.z + 2.69)
      g.angle = 0
      g.speed = 30
      g.nearCenter = g.auto.position.clone()
      g.near = [lamp]
      steps(1)
      check(lamp.object.down && u.damage > 0, 'struck lamp')
      const piece = lamp.object.parts[0]
      steps(60)
      const changed = piece.original.clone()
      piece.batch.getMatrixAt(piece.index, changed)
      check(!changed.equals(piece.original), 'lamp motion')
      start()
      const other = g.collection[1]
      other.position.copy(route(1588.6, -6.45, 0.02))
      other.rotation.y = -g.angle
      other.visible = true
      g.speed = 31
      steps(2)
      check(other.userData.dents?.size && u.dents?.size, 'parked vehicle damage')
      g.speed = 0
      tap('KeyF')
      steps(115)
      tap('KeyF')
      steps(360)
      check(g.driving && !g.boarding, 'door animation after damage')
      tap('KeyR')
      check(!g.auto.userData.dents && !g.auto.userData.door, 'repaired panels cleared')
      action('mygarage')
      const bike = g.collection[5]
      g.hero.root.position.copy(bike.localToWorld(hood.clone().set(-1, 0, 0)))
      steps(1)
      tap('KeyF')
      steps(160)
      check(g.auto === bike && g.driving && !g.boarding, 'ride Harley')
      const q = route(1500, -6.45, 0.02)
      bike.position.copy(q)
      g.angle = q.h
      g.speed = 24
      const block = bike.position
        .clone()
        .add(q.clone().set(Math.sin(q.h), 0, -Math.cos(q.h)).multiplyScalar(1.8))
      g.nearCenter = bike.position.clone()
      g.near = [{ x: block.x, z: block.z, r: 0.49 }]
      steps(1)
      check(bike.userData.damage && bike.userData.dents.size, 'Harley damage')
      g.speed = 0
      tap('KeyR')
      check(!bike.userData.damage, 'Harley repair')
      view(0)
      return pics
    })
    for (const [key, data] of Object.entries(pictures))
      fs.writeFileSync('checks/impact-' + key + '.jpg', Buffer.from(data, 'base64'))
    if (errors.length) throw Error(errors.join(','))
    console.log('Pedestrian fall, landing, recovery, vehicle dents, repair and fallen lamp passed')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 700))
  process.exitCode = 1
})
