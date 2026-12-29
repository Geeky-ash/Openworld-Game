import { V, clamp, angle, PI, camera } from './base'
import { hinge } from './door'
import { effect } from './audio'
import { seatDriver, reach, aim } from './driver'
import { onLot, lotCamera } from './motors'

const ease = (t, a, b) => {
  const f = clamp((t - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
const pulse = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d))

// Route someone on the passenger side around the nearer end of the vehicle.
function approach(auto, start, end, bike) {
  const from = auto.worldToLocal(start.clone())
  const path = []
  if (from.x > 0) {
    const clearance = bike ? 0.87 : 1.42
    const z = (from.z > 0 ? 1 : -1) * ((auto.userData.spec?.meta.length || 4.66) * 0.5 + 0.48)
    if (Math.abs(from.z) < Math.abs(z)) path.push(V(clearance, 0, z))
    path.push(V(-clearance, 0, z))
  }
  path.push(end.clone())
  return path.map((p) => auto.localToWorld(p))
}
export function clearBoarding(g) {
  g.boarding?.door?.set(0)
  g.boarding = null
}
export function board(g, enter, foot) {
  const { auto, hero } = g
  const bike = !!auto.userData.spec?.bike
  const door = bike ? null : hinge(auto)
  const stance = bike ? V(-0.64, 0, 0.33) : V(-1.39, 0, 1.02)
  const outside = auto.worldToLocal(foot.clone())
  const path = enter ? approach(auto, foot, stance, bike) : []
  auto.rotation.set(0, -g.angle, 0, 'YXZ')
  g.speed = g.steer = g.accel = 0
  g.boosting = g.slide = g.aim = g.firing = false
  g.cam = 0
  g.pitch = g.look = 0
  g.yaw = g.angle
  g.boarding = {
    enter,
    door,
    bike,
    path,
    stance,
    outside,
    elapsed: 0,
    duration: bike ? 1.28 : 1.58,
    eye: camera.position.clone(),
    rotation: camera.quaternion.clone(),
  }
  if (enter) {
    hero.root.position.copy(foot)
    hero.root.visible = true
  } else {
    hero.reset()
    seatDriver(g)
    pose(hero, g.boarding, 1)
  }
}

export function stepBoarding(g, dt) {
  const { hero, boarding: m } = g
  if (m.path.length) {
    const root = hero.root
    const delta = m.path[0].clone().sub(root.position)
    const length = delta.length()
    if (length > dt * 2.65) {
      root.position.addScaledVector(delta, (dt * 2.65) / length)
      root.rotation.y += angle(root.rotation.y, Math.atan2(-delta.x, -delta.z)) * Math.min(1, dt * 17)
      hero.animate(dt, 'Walking', 1.5)
      return false
    }
    root.position.copy(m.path.shift())
    if (m.path.length) return false
    hero.reset()
    seatDriver(g)
    m.eye.copy(camera.position)
    m.rotation.copy(camera.quaternion)
  }
  if (!m.bike) {
    const cue = m.duration * (m.enter ? 0.965 : 0.93)
    if (m.elapsed < cue && m.elapsed + dt >= cue) effect('door')
  }
  m.elapsed += dt
  const progress = Math.min(1, m.elapsed / m.duration)
  pose(hero, m, m.enter ? progress : 1 - progress)
  if (progress < 1) return false
  clearBoarding(g)
  if (m.enter) hero.steerDriver(0)
  return true
}

// One reversible motion. The inside leg leads through the doorway and the
// other stays planted until the hips are supported by the seat.
function pose(hero, m, t) {
  const { bike, door, stance, outside } = m
  const { model, seated, joints } = hero
  const sit = bike ? ease(t, 0.29, 0.84) : ease(t, 0.31, 0.74)
  const lean = pulse(t, 0.09, 0.44, 0.59, 0.88)
  const step = ease(t, 0.13, 0.39)
  const turn = pulse(t, 0.21, 0.41, 0.54, 0.8)
  door?.set(pulse(t, 0.06, 0.31, 0.76, 1))
  const p = model.position.copy(stance)
  if (!m.enter) p.lerp(outside, 1 - ease(t, 0, 0.23))
  if (bike) {
    p.x += 0.13 * step
    p.y += 0.085 * lean
  } else {
    p.z -= 0.53 * step
    p.x -= 0.09 * step
    p.y -= 0.15 * turn
  }
  p.lerp(seated, sit)
  // Rotate around the hips so ducking under the roof never lifts the feet.
  model.rotation.set(0, PI + (bike ? -0.38 * lean : 0.64 * turn - 0.47 * pulse(t, 0, 0.12, 0.18, 0.38)), 0)
  const hipHeight = hero.hips.position.y * 0.01
  const duck = bike ? 0.28 * lean : 0.76 * lean
  model.rotateX(duck)
  p.y += hipHeight * (1 - Math.cos(duck))
  // Use the actual rotated up vector, including yaw, to keep the hip pivot fixed.
  const offset = V(0, hipHeight, 0).applyQuaternion(model.quaternion)
  p.x -= offset.x
  p.z -= offset.z
  for (const { b, stand, seat } of joints) {
    const n = b.name
    let amount = sit
    if (n.includes('Leg') || n.includes('Foot')) {
      if (n.startsWith('Right')) amount = bike ? ease(t, 0.52, 0.87) : ease(t, 0.23, 0.53)
      else amount = ease(t, 0.54, 0.85)
    } else if (n.includes('Arm') || n.includes('Hand')) {
      amount = bike ? ease(t, 0.03, 0.38) : n.startsWith('Left') ? ease(t, 0.63, 0.98) : ease(t, 0.04, 0.42)
    }
    b.quaternion.slerpQuaternions(stand, seat, amount)
    if (n === 'Head') b.rotateX(-duck * 0.55)
  }
  if (t <= 0 || t >= 1) return
  const car = model.parent
  const vector = (x, y, z) => V(x, y, z).applyQuaternion(car.quaternion)
  const world = (v) => car.localToWorld(v)
  for (const { sign, thigh, shin, foot, toe, arm, fore, hand, ankle } of hero.limbs) {
    const right = sign > 0
    const lift = bike
      ? right
        ? pulse(t, 0.14, 0.41, 0.57, 0.82)
        : pulse(t, 0.58, 0.72, 0.74, 0.94)
      : right
        ? pulse(t, 0.22, 0.38, 0.41, 0.57)
        : pulse(t, 0.47, 0.64, 0.69, 0.86)
    const across = bike
      ? right
        ? ease(t, 0.32, 0.7)
        : ease(t, 0.61, 0.93)
      : right
        ? ease(t, 0.21, 0.59)
        : ease(t, 0.48, 0.88)
    const plant = stance.clone()
    if (!m.enter) plant.lerp(outside, 1 - ease(t, 0, 0.23))
    plant.x += sign * 0.13
    plant.y += 0.1
    plant.z += sign * 0.04 - (bike ? 0 : 0.51 * step)
    const target = plant.lerp(ankle, across)
    target.y += lift * (bike && right ? 0.95 : 0.32)
    if (bike && right) target.z += lift * 0.64
    const weight = pulse(t, 0, 0.13, 0.87, 1)
    const point = foot.getWorldPosition(V()).lerp(world(target), weight)
    const knee = bike && right ? V(0.46 + lift, 0, -1 + lift * 1.15) : V(0.21 * sign, 0, -1)
    reach(thigh, shin, foot, point, knee.applyQuaternion(car.quaternion))
    aim(foot, toe, vector(0.07 * sign, -0.26, -1))
    let grab
    if (bike) grab = world(V(sign * 0.348, 0.92, -0.34))
    else if (right) grab = door.panel.localToWorld(V(0.08, 0.78, 0.96))
    else grab = door.panel.localToWorld(V(0.09, 0.71, 0.78))
    const blend = bike
      ? pulse(t, 0.03, 0.29, 0.79, 1)
      : right
        ? pulse(t, 0, 0.09, 0.26, 0.43)
        : pulse(t, 0.49, 0.66, 0.85, 0.99)
    if (blend > 0)
      reach(arm, fore, hand, hand.getWorldPosition(V()).lerp(grab, blend), vector(0.4 * sign, -1, 0.13))
  }
}

export function boardingCamera(g, eye, look) {
  const m = g.boarding
  const t = m.elapsed / m.duration
  const focus = g.auto.localToWorld(V(m.bike ? -0.21 : -0.68, 1, 0.21))
  const side = g.auto.localToWorld(V(m.bike ? -3.5 : -4.1, 2.12, 2.42))
  if (m.path.length) {
    focus.lerp(g.hero.root.position.clone().add(V(0, 1, 0)), 0.65)
    side.lerp(g.hero.root.position.clone().add(V(0, 3, 0)), 0.27)
  }
  const blend = ease(t, 0.75, 1)
  if (!m.enter) {
    const end = g.auto.localToWorld(m.outside.clone().add(V(0.45, 1.64, 3.34)))
    eye.copy(end)
    look.copy(g.auto.localToWorld(m.outside.clone().add(V(0.45, 0.556, -6.66))))
  }
  eye.lerp(side, 1 - blend)
  look.lerp(focus, 1 - blend)
  const weight = m.path.length ? 0.16 : ease(t, 0, 0.19)
  camera.position.lerpVectors(m.eye, eye, weight)
  if (onLot(g.auto.position)) lotCamera(camera.position)
  const previous = V(0, 0, -3).applyQuaternion(m.rotation).add(m.eye)
  camera.lookAt(previous.lerp(look, weight))
  if (m.path.length) {
    m.eye.copy(camera.position)
    m.rotation.copy(camera.quaternion)
  }
}
