import { T, V, route, end, dist, camera, collide, clamp, abs, min, max, PI } from './base'

const delays = [0, 30, 20, 15, 10, 6]
const stars = (g) => Math.ceil(g.heat / 12)
export function report(g, n) {
  const before = stars(g)
  g.heat = min(60, g.heat + n)
  const level = stars(g)
  if (!before) g.dispatch = { units: [], due: g.time + delays[level] }
  const call = g.dispatch
  if (level > before) {
    // A call that was already fully staffed starts a fresh backup timer.
    call.due = call.units.length >= before ? g.time + delays[level] : min(call.due, g.time + delays[level])
  }
  call.last = { s: g.road.s, d: g.road.d }
  call.hidden = 0
}

function sendCar(g, p) {
  const call = g.dispatch,
    i = call.units.length
  camera.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  for (const gap of [162, 221, 305, 440, 610, 850, 1100])
    for (const sign of i % 2 ? [-1, 1] : [1, -1]) {
      const s = call.last.s - sign * gap,
        d = -sign * (i === 2 ? 6.4 : 10)
      if (s < 3 || s > end - 3) continue
      const point = route(s, d, 0.8)
      if (dist(point, p) < 135 || frustum.intersectsSphere(new T.Sphere(point, 4))) continue
      if ([...g.traffic, ...call.units].some((c) => c.o.visible && dist(c.o.position, point) < 7)) continue
      const o = g.patrol[i]
      o.position.copy(point)
      o.visible = true
      call.units.push({ s, d, sign, o, paused: 0 })
      call.due = g.time + delays[stars(g)]
      return
    }
  call.due = g.time + 0.25
}

function canSee(g, a, p) {
  const length = dist(a, p)
  if (length > 68 || g.tour) return false
  const sample = V()
  for (let t = 1; t < min(34, length); t += 1.4)
    if (collide(sample.lerpVectors(p, a, t / length), 0.73, g.near)) return false
  return true
}

export function pursuit(g, dt, p, hurt, toast) {
  if (!g.heat) return
  const call = g.dispatch
  if (call.units.length < min(stars(g), g.patrol.length) && g.time + 1e-7 >= call.due) sendCar(g, p)
  if (call.units.some((c) => canSee(g, c.o.position, p))) {
    call.last = { s: g.road.s, d: g.road.d }
    call.hidden = 0
  } else if (call.units.length || dist(route(call.last.s, call.last.d), p) > 35 || g.tour) {
    call.hidden += dt
    if (call.hidden >= 12) {
      g.heat = max(0, g.heat - 12)
      call.hidden = 0
      if (!g.heat) {
        for (const c of call.units) c.o.visible = false
        g.dispatch = null
        toast('Pursuit escaped')
        return
      }
    }
  }
  for (const [i, c] of call.units.entries()) {
    const ds = call.last.s - c.s - i * 5.3 * c.sign
    c.paused -= dt
    if (c.paused <= 0) {
      if (abs(ds) > 7) c.sign = Math.sign(ds)
      c.s = clamp(c.s + clamp(ds, -31 * dt, 31 * dt), 2, end - 2)
      const lane = abs(ds) < 44 ? clamp(call.last.d, -11, 11) : -c.sign * (i === 2 ? 6.4 : 10)
      c.d += clamp(lane - c.d, -6 * dt, 6 * dt)
    }
    const q = route(c.s, c.d, 0.018)
    c.o.position.copy(q)
    c.o.rotation.y = -q.h + (c.sign < 0 ? PI : 0)
    for (const [index, lamp] of c.o.userData.flash.entries())
      lamp.color.set(Math.floor(g.time * 7) % 2 === index ? (index ? 0xff3114 : 0x117aff) : 0xffffff)
    if (dist(p, q) < 6 && !g.tour && c.paused <= 0) hurt(14)
  }
}
