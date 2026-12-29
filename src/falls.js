import { V, PI, end, dir, right, angle, project, clamp, collide, dist } from './base'
import { shore } from './coast'

const smooth = (x, a, b) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// Keep the same rig and LOD throughout the fall. Rotate about the hips,
// leaving the pedestrian's ground shadow on the pavement.
export function fallRig(model) {
  const joints = [
    'Spine',
    'Head',
    'UpperArm_L',
    'LowerArm_L',
    'UpperArm_R',
    'LowerArm_R',
    'UpperLeg_L',
    'LowerLeg_L',
    'UpperLeg_R',
    'LowerLeg_R',
  ].map((name) => model.getObjectByName(name))
  const hips = model.getObjectByName('Hips')
  const saved = joints.map((b) => b.quaternion.clone())
  let posed = false
  return (f) => {
    if (!f) {
      if (posed) {
        joints.forEach((b, i) => b.quaternion.copy(saved[i]))
        model.rotation.set(0, PI, 0)
        model.position.set(0, 0, 0)
        posed = false
      }
      return
    }
    joints.forEach((b, i) => saved[i].copy(b.quaternion))
    posed = true
    const t = f.t,
      d = f.duration,
      u = Math.min(1, t / d),
      after = t - d
    const blend = smooth(u, 0, 0.26) * (1 - smooth(after, 1.3, 2.1))
    const rise = smooth(after, 1, 1.65) * (1 - smooth(after, 1.65, 2.1))
    const tilt = smooth(u, 0, 0.96) * (1 - smooth(after, 1.12, 2.06))
    const bounce = after > 0 ? 0.105 * Math.abs(Math.sin(after * 15)) * Math.exp(-after * 5) : 0
    const swing = Math.sin(PI * u)
    const roll = blend * (0.14 + 0.48 * swing) * f.spin
    model.rotation.set(-PI * 0.5 * tilt, PI, roll, 'YXZ')
    const pivot = hips.position.clone().multiply(model.scale)
    // Ballistic arc from standing hip height to the ground, followed by a get-up.
    const height =
      t < d
        ? pivot.y * (1 - u) + 0.205 * u + 4.905 * t * (d - t)
        : pivot.y * (1 - tilt) + 0.205 * tilt + bounce - 0.21 * rise
    model.position.copy(V(0, height, 0).sub(pivot.applyQuaternion(model.quaternion)))
    const [spine, head, la, lf, ra, rf, ll, lk, rl, rk] = joints
    spine.rotateX((0.14 + 0.27 * swing) * blend + 0.62 * rise)
    head.rotateX(-0.15 * blend)
    la.rotateZ((0.52 + 0.77 * swing) * blend)
    ra.rotateZ(-(0.26 + 0.84 * swing) * blend)
    lf.rotateX(-0.65 * blend)
    rf.rotateX(-0.46 * blend)
    ll.rotateX(-0.47 * blend - 0.86 * rise)
    lk.rotateX(0.72 * blend + 1.1 * rise)
    rl.rotateX(-0.29 * swing - 0.62 * rise)
    rk.rotateX(0.36 * blend + 0.98 * rise)
  }
}

export function strikePedestrian(g, n, p) {
  const speed = Math.abs(g.speed)
  if (!g.driving || speed < 3 || g.boarding) return false
  const forward = dir(g.angle).multiplyScalar(Math.sign(g.speed)),
    side = right(g.angle)
  const delta = n.root.position.clone().sub(p),
    bike = g.auto.userData.spec?.bike
  const offset = delta.dot(side),
    ahead = delta.dot(forward)
  if (Math.abs(offset) > (bike ? 0.68 : 1.23) || ahead < -0.15 || ahead > (bike ? 1.42 : 2.51)) return false
  const force = clamp((speed - 3) / 30, 0, 1),
    spin = offset < 0 ? -1 : 1
  const travel = forward.addScaledVector(side, spin * (0.52 + 0.18 * force)).normalize()
  const lift = 0.13 + force * 1.25
  const duration = (Math.sqrt(2 * 9.81 * lift) + Math.sqrt(2 * 9.81 * (lift + 0.76))) / 9.81
  n.fall = {
    t: 0,
    duration,
    lift,
    spin,
    travel,
    speed: 2.6 + force * 10,
    start: n.root.rotation.y,
    yaw: Math.atan2(-travel.x, -travel.z),
  }
  return true
}

export function stepFall(g, n, dt, p, ground) {
  const f = n.fall
  f.t += dt
  const pos = n.root.position
  const old = pos.clone()
  if (f.t > f.duration) f.speed = Math.max(0, f.speed - dt * 21)
  pos.addScaledVector(f.travel, dt * f.speed)
  if (collide(pos, 0.3, g.near)) f.speed = 0
  let q = project(pos)
  if (q.d < shore(q.s) + 0.6 || q.s < 3 || q.s > end - 3) {
    pos.copy(old)
    q = project(pos)
    f.speed = 0
  }
  pos.y = ground(pos, q)
  n.root.rotation.y = f.start + angle(f.start, f.yaw) * smooth(f.t, 0, 0.32)
  n.root.visible = dist(pos, p) < 83
  n.speed = 0
  n.distance = dist(pos, p)
  if (f.t > f.duration + 2.1) {
    n.s = q.s
    n.d = q.d
    n.fear = 3
    n.fall = null
    n.poseFall(null)
  }
}
