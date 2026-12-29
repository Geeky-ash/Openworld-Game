import { T, V, PI, angle, clamp, dir, right, blob } from './base'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from '../assets/leonard.glb'

// A cached shadow pass can leave Three's skeleton stamped with the next
// frame number. Refresh it if this frame skipped the shadow pass.
export function refreshSkin(n) {
  if (!n.isSkinnedMesh) return
  let shadowFrame = -2
  n.onAfterShadow = (renderer) => {
    shadowFrame = renderer.info.render.frame
  }
  n.onBeforeRender = (renderer) => {
    if (shadowFrame === renderer.info.render.frame - 1) n.skeleton.update()
  }
}
export const loadLeonard = () => new GLTFLoader().loadAsync(url)
export function leonard(asset, parent, weaponModel) {
  const root = new T.Group(),
    model = asset.scene
  parent.add(root)
  root.add(model)
  model.scale.setScalar(0.01)
  model.rotation.y = PI
  model.traverse((n) => {
    if (n.isSkinnedMesh) {
      n.frustumCulled = false
      n.castShadow = n.receiveShadow = true
      refreshSkin(n)
    }
  })
  const shadow = blob(root, 0.95, 0.77, 0.023)
  const mixer = new T.AnimationMixer(model),
    actions = {}
  for (const clip of asset.animations) actions[clip.name] = mixer.clipAction(clip)
  const get = (n) => model.getObjectByName(n)
  const hips = get('Hips')
  if (weaponModel) root.add(weaponModel.g)
  const state = { name: '', actions, root, hips, model, animate, reset }
  function reset() {
    if (model.parent !== root) root.add(model)
    model.position.set(0, 0, 0)
    model.rotation.set(0, PI, 0)
    state.joints = null
    state.steerDriver = null
    mixer.stopAllAction()
    state.name = ''
    animate(0, 'Breathing Idle')
  }
  function animate(dt, name, rate = 1, game = {}) {
    const next = actions[name]
    if (name !== state.name) {
      const prev = actions[state.name]
      next.reset().play()
      if (
        prev &&
        ['Walking', 'Running', 'Injured Run'].includes(name) &&
        ['Walking', 'Running', 'Injured Run'].includes(state.name)
      )
        next.time = (prev.time / prev.getClip().duration) * next.getClip().duration
      state.name = name
    }
    if (name === 'Crouch To Prone' || name === 'Crouch Death' || name === 'Crouch To Standing With Rifle') {
      next.timeScale = 0
      const time =
        name === 'Crouch To Prone'
          ? game.proneTime
          : name === 'Crouch Death'
            ? 2.37 - game.dying
            : 1.1 - game.standing
      next.time = clamp(time, 0, next.getClip().duration - 0.001)
    } else if (game.flight) {
      next.time = game.flight.pose
      next.timeScale = 0
    } else next.timeScale = rate
    // Preserve the current mixture when the player reverses input mid-fade.
    const fade = Math.min(1, dt / 0.135)
    let remaining = 1
    for (const act of Object.values(actions)) {
      if (act === next || !act.isScheduled()) continue
      const weight = Math.max(0, act.weight - fade)
      if (weight < 0.0001) act.stop()
      else {
        act.setEffectiveWeight(weight)
        remaining -= weight
      }
    }
    next.setEffectiveWeight(Math.max(0, remaining))
    mixer.update(dt)
    hips.position.x = hips.position.z = 0
    // Subtract the airborne travel from the pose. The motor supplies elevation.
    for (const spec of jumps) {
      const act = actions[spec.name]
      if (!act.isScheduled()) continue
      const u = clamp((act.time - spec.start) / (spec.contact - spec.start), 0, 1)
      const lift = spec.drop ? spec.baked * (1 - u * u) : spec.baked * 4 * u * (1 - u)
      hips.position.y -= act.weight * lift
    }
    shadow.position.y = 0.023 - (game.jump || 0)
    if (weaponModel) {
      weaponModel.g.visible = !!game.weapon
      if (game.weapon) aimWeapon(game)
    }
  }
  function aimWeapon(g) {
    const rifle = g.weapon === 3
    const cycle = rifle ? Math.sin(PI * clamp((0.93 - g.cool) / 0.64, 0, 1)) : 0
    const loading = rifle && g.reload ? Math.sin((PI * g.reload) / 2.25) : 0
    const pitch = g.pitch + g.recoil - 0.44 * loading - 0.11 * cycle - (rifle && !g.aim ? 0.16 : 0)
    const aim = V(0, Math.sin(pitch), -Math.cos(pitch)).applyQuaternion(root.quaternion)
    const local = V(0, 1, 0)
    function point(bone, target) {
      const q = bone.getWorldQuaternion(new T.Quaternion())
      const cur = local.clone().applyQuaternion(q)
      const delta = new T.Quaternion().setFromUnitVectors(cur, target.normalize())
      bone.quaternion
        .copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert())
        .multiply(delta)
        .multiply(q)
      bone.updateMatrixWorld(true)
    }
    // Solve each elbow in a plane through its shoulder and the weapon grip.
    function reach(side, target) {
      const arm = get(side + 'Arm'),
        fore = get(side + 'ForeArm'),
        hand = get(side + 'Hand')
      const a = arm.getWorldPosition(V()),
        b = fore.getWorldPosition(V()),
        c = hand.getWorldPosition(V())
      const upper = a.distanceTo(b),
        lower = b.distanceTo(c)
      const axis = target.clone().sub(a),
        distance = clamp(axis.length(), 0.02, upper + lower - 0.001)
      axis.normalize()
      const along = (upper * upper - lower * lower + distance * distance) / (2 * distance)
      const bend = V(side === 'Right' ? 0.48 : -0.48, -1, 0).applyQuaternion(root.quaternion)
      bend.addScaledVector(axis, -axis.dot(bend)).normalize()
      point(
        arm,
        axis
          .multiplyScalar(along)
          .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along))),
      )
      point(fore, target.clone().sub(fore.getWorldPosition(V())))
      point(hand, aim.clone())
    }
    if (rifle) {
      const target = get('RightArm')
        .getWorldPosition(V())
        .addScaledVector(aim, 0.275 - g.recoil * 0.38)
      target.add(V(-0.067, g.aim ? -0.025 : -0.115, 0).applyQuaternion(root.quaternion))
      reach('Right', target)
    } else {
      point(get('RightArm'), aim.clone().add(V(0, -0.22, 0)))
      point(get('RightForeArm'), aim.clone().add(V(0, 0.18, 0)))
      point(get('RightHand'), aim.clone())
    }
    const grip = get('RightHand').getWorldPosition(V()).addScaledVector(aim, 0.067)
    const rack = weaponModel.g
    rack.position.copy(root.worldToLocal(grip))
    rack.rotation.set(pitch, 0, -loading * 0.6)
    weaponModel.select(g.weapon, cycle)
    if (rifle) reach('Left', rack.localToWorld(V(-0.04, -0.035, -0.187 + 0.12 * loading)))
    state.muzzle = rack.localToWorld(V(0, 0.07, rifle ? -0.89 : g.weapon === 1 ? -0.17 : -0.34))
  }
  reset()
  return state
}

// Source takeoff/contact times in seconds and baked hip travel in centimetres.
const jumps = [
  {
    name: 'Jumping',
    start: 0.53,
    contact: 1.084,
    baked: 56,
    prep: 0.18,
    peak: 0.87,
    seconds: 0.66,
    recover: 0.24,
    end: 1.58,
  },
  {
    name: 'Big Jump',
    start: 0.49,
    contact: 1.34,
    baked: 78,
    prep: 0.14,
    peak: 1.27,
    seconds: 0.82,
    recover: 0.56,
    end: 2.33,
  },
  {
    name: 'Jumping Down',
    drop: true,
    start: 0.785,
    contact: 1.163,
    baked: 85,
    prep: 0,
    recover: 0.31,
    end: 1.72,
  },
]
export function jump(g, down) {
  if (g.flight || g.prone || g.proneTime || g.dying) return
  g.standing = 0
  const big =
    !g.crouched &&
    !g.aim &&
    down('ShiftLeft', 'ShiftRight') &&
    down('KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown')
  const spec = jumps[big ? 1 : 0]
  g.crouched = false
  g.flight = { spec, age: 0, pose: 0, base: g.hero.root.position.y }
}
function vertical(g, dt, floorY) {
  const p = g.hero.root.position
  const drop = p.y - floorY
  if (drop > 0.28 && (!g.flight || g.flight.landed !== undefined || g.flight.age < g.flight.spec.prep)) {
    g.flight = { spec: jumps[2], base: p.y, age: 0, pose: jumps[2].start }
  }
  const f = g.flight
  if (!f) {
    p.y = floorY
    g.jump = 0
    return
  }
  const spec = f.spec
  f.age += dt
  if (f.age < spec.prep) {
    f.base = floorY
    f.pose = (spec.start * f.age) / spec.prep
    p.y = floorY
  } else if (f.landed === undefined && spec.drop) {
    const u = clamp(f.age / Math.sqrt(Math.max(0.001, f.base - floorY) / 6), 0, 1)
    p.y = f.base + (floorY - f.base) * u * u
    f.pose = spec.start + (spec.contact - spec.start) * u
    if (u >= 1) f.landed = f.age
  } else if (f.landed === undefined) {
    const u = (f.age - spec.prep) / spec.seconds
    const height = f.base + spec.peak * 4 * u * (1 - u)
    const hit = 0.5 + 0.5 * Math.sqrt(Math.max(0, 1 - (floorY - f.base) / spec.peak))
    const phase = u < 0.5 ? u : 0.5 + (0.5 * (u - 0.5)) / Math.max(0.01, hit - 0.5)
    f.pose = spec.start + (spec.contact - spec.start) * Math.min(1, phase)
    p.y = Math.max(floorY, height)
    if (u >= hit) {
      f.landed = f.age
      p.y = floorY
    }
  } else {
    p.y = floorY
    const recovery = clamp((f.age - f.landed) / spec.recover, 0, 1)
    f.pose = spec.contact + (spec.end - spec.contact) * recovery
    if (recovery === 1) g.flight = null
  }
  g.jump = Math.max(0, p.y - floorY)
}
export function resetWalker(g) {
  Object.assign(g, {
    injured: false,
    prone: false,
    proneTime: 0,
    standing: 0,
    dying: 0,
    eyeHeight: 1.64,
    crouched: false,
    turnTimer: 0,
    lastRun: null,
    turnAmount: 0,
    grace: 0,
    flight: null,
    jump: 0,
  })
  g.hero.reset()
}
export function stepWalker(g, dt, down, resolve) {
  const forward = +down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
    side = +down('KeyD') - down('KeyA')
  g.yaw += (+down('ArrowRight') - down('ArrowLeft')) * dt * 1.92
  g.proneTime = clamp(g.proneTime + (g.prone ? dt : -dt), 0, 1.8)
  g.standing = Math.max(0, g.standing - dt)
  const v = dir(g.yaw).multiplyScalar(forward).addScaledVector(right(g.yaw), side).normalize()
  const run = down('ShiftLeft', 'ShiftRight') && !g.aim && !g.crouched,
    moving = !!(forward || side)
  if (g.proneTime) v.set(0, 0, 0)
  const dash = down('ShiftLeft', 'ShiftRight') && !g.aim && g.crouched
  const back = run && forward < 0
  const root = g.hero.root,
    p = root.position
  const heading = Math.atan2(v.x, -v.z)
  g.turnTimer = Math.max(0, (g.turnTimer || 0) - dt)
  g.grace = Math.max(0, (g.grace || 0) - dt)
  if (run && moving && !back) {
    const change = g.lastRun == null ? 0 : angle(g.lastRun, heading)
    // Accumulate a quick mouse sweep across frames as well as discrete WASD turns.
    g.turnAmount = Math.max(0, g.turnAmount * Math.exp(-dt / 0.16) + change)
    if (g.turnAmount > 0.75 && g.turnAmount < 2.42 && g.grace && g.turnTimer === 0) {
      g.turnTimer = 0.61
      g.turnAmount = 0
    }
    g.lastRun = heading
    g.grace = 0.145
  } else {
    g.turnTimer = 0
    if (back || !run || !g.grace) {
      g.lastRun = null
      g.turnAmount = 0
    }
  }
  if (moving || g.weapon || g.proneTime) {
    const h = g.weapon || g.proneTime ? g.yaw : heading + (back ? PI : 0)
    root.rotation.y += angle(root.rotation.y, -h) * (1 - Math.exp(-dt * (g.weapon ? 26 : 18)))
  }
  const x = p.x,
    z = p.z
  p.addScaledVector(
    v,
    (dash ? 3.25 : g.crouched ? 1.3 : back ? 3.4 : run ? (g.injured ? 4.25 : 6) : 2.12) * dt,
  )
  vertical(g, dt, resolve(p, x, z))
  g.walking = dt ? Math.hypot(p.x - x, p.z - z) / dt : 0
  const active = g.walking > 0.08
  if (active || g.weapon !== 3) g.standing = 0
  const name = g.proneTime
    ? 'Crouch To Prone'
    : g.standing
      ? 'Crouch To Standing With Rifle'
      : g.crouched
        ? active
          ? dash
            ? 'Crouched Run'
            : g.weapon && forward < 0
              ? 'Walk Crouching Backward'
              : g.weapon && side < 0 && !forward
                ? 'Walk Crouching Left'
                : g.weapon === 3
                  ? 'Rifle Crouch Walk'
                  : 'Crouched Walking'
          : g.weapon === 3
            ? 'Idle Crouching Aiming'
            : 'Crouching Idle'
        : !active
          ? 'Breathing Idle'
          : back
            ? 'Running Backward'
            : g.turnTimer
              ? 'Running Right Turn'
              : run
                ? g.injured
                  ? 'Injured Run'
                  : 'Running'
                : 'Walking'
  const rate = g.crouched
    ? 1
    : g.turnTimer
      ? 1.1
      : active
        ? clamp(g.walking / (back ? 3.45 : run ? (g.injured ? 4.25 : 5.4) : 1.68), 0.62, 1.42)
        : 1
  g.hero.animate(dt, g.flight?.spec.name || name, rate, g)
  return run
}
