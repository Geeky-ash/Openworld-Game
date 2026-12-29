import { T, scene, blob, route, dist, clamp, abs, end, angle, PI, min } from './base'
import { refreshSkin } from './leonard'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import cat from '../assets/cat.glb'
import dog from '../assets/dog.glb'

export async function pets(loader) {
  const models = await Promise.all([dog, cat].map((src) => loader.loadAsync(src)))
  return Array.from({ length: 4 }, (_, i) => {
    const asset = models[i % 2],
      root = new T.Group(),
      body = clone(asset.scene)
    body.scale.multiplyScalar([0.205, 0.216, 0.18, 0.194][i])
    body.traverse((m) => {
      if (!m.isMesh) return
      m.frustumCulled = false
      refreshSkin(m)
      m.castShadow = true
      if (i >= 2) {
        m.material = m.material.clone()
        if (i === 2 && m.material.name === 'Main') m.material.color.set(0x4c3830)
        if (i === 3) m.material.color.setRGB(0.26, 0.51, 0.77)
      }
    })
    root.add(body)
    scene.add(root)
    blob(root, 0.66, i % 2 ? 0.74 : 1, 0.01)
    const mixer = new T.AnimationMixer(body)
    const actions = Object.fromEntries(asset.animations.map((a) => [a.name, mixer.clipAction(a)]))
    return { root, body, mixer, actions, i }
  })
}
export function resetPets(g, s) {
  for (const pet of g.pets) {
    const i = pet.i
    Object.assign(pet, {
      s: s + [8, 15, -24, 46][i],
      d: [-17.1, -19.3, -16.6, -18.5][i],
      heading: i % 2 ? -1 : 1,
      fear: 0,
      wait: 2 + i,
      walk: i % 2 === 1,
      clock: 0,
    })
    pet.root.visible = false
  }
}
function flee(a, s, d, seconds) {
  a.fear = seconds
  a.heading = a.s >= s ? 1 : -1
  a.safe = d > a.d ? -20.55 : -15.6
}
export function startle(g, p) {
  for (const a of g.pets)
    if (a.root.visible && dist(p, a.root.position) < 64) flee(a, g.road.s, g.road.d, 4.5)
}
export function updatePets(g, dt) {
  const s = g.road.s
  for (const a of g.pets) {
    if (abs(a.s - s) > 92) {
      a.s = s + Math.sign(s - a.s) * (72 + 4 * a.i)
      a.fear = 0
    }
    const shown = a.root.visible
    a.root.visible = !g.tour && a.s > 2 && a.s < end - 2 && abs(a.s - s) < 65 && abs(g.road.d) < 60
    if (!a.root.visible) continue
    a.fear -= dt
    a.wait -= dt
    if (a.wait <= 0) {
      a.walk = !a.walk
      a.wait = a.walk ? 4 + a.i : 2.4 + a.i * 0.27
    }
    const avoid = (s, d, speed) => {
      if (abs(d - a.d) < 6 && abs(s - a.s) < 4 + min(12, abs(speed) * 0.54)) flee(a, s, d, 1.85)
    }
    if (g.driving) avoid(s, g.road.d, g.speed)
    for (const car of g.traffic) if (car.o.visible) avoid(car.s, car.d, car.v)
    for (const car of g.dispatch?.units || []) avoid(car.s, car.d, 31)
    const name = a.fear > 0 ? 'Run' : a.walk ? 'Walk' : 'Idle'
    if (name !== a.name) {
      if (a.name) a.actions[a.name].fadeOut(0.16)
      a.actions[name].reset().fadeIn(0.16).play()
      a.name = name
    }
    if (a.s < 4) a.heading = 1
    if (a.s > end - 4) a.heading = -1
    const speed = a.fear > 0 ? 4.7 : a.walk ? 0.92 : 0
    const lateral = a.fear > 0 ? clamp((a.safe - a.d) * 2, -3, 3) : 0
    a.s += a.heading * speed * dt
    a.d += lateral * dt
    const q = route(a.s, a.d, 0.16)
    a.root.position.copy(q)
    const yaw = -q.h + (a.heading > 0 ? PI : 0) - Math.atan2(lateral, speed || 1) * a.heading
    a.root.rotation.y += angle(a.root.rotation.y, yaw) * (shown ? min(1, dt * 10) : 1)
    a.clock += dt
    if (abs(a.s - s) < 23 || a.clock > 1 / 12) {
      a.actions[name].timeScale = name === 'Run' ? 1.6 : name === 'Walk' ? 1.25 : 1
      a.mixer.update(a.clock)
      a.clock = 0
    }
  }
}
