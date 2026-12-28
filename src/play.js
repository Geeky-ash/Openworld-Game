import {
  T,
  V,
  map,
  scene,
  camera,
  mesh,
  flat,
  std,
  paint,
  route,
  end,
  project,
  dir,
  right,
  dist,
  sin,
  cos,
  atan2,
  PI,
  tau,
  mix,
  min,
  max,
  clamp,
  hypot,
  abs,
  rand,
  pick,
  floor,
  round,
  angle,
  walls,
  collide,
} from './base'
import { person, car, carColor } from './models'
import { sunlight, night, shore } from './coast'
import { effect } from './audio'
import { insideVenue, nearbyVenue, venues } from './stadium'

export const events = [
  {
    name: 'Art Deco Sprint',
    from: 175,
    to: 1510,
    pace: 28,
    prize: 2500,
    desc: 'Nariman Point to Wankhede',
    count: 6,
  },
  {
    name: 'Southbound',
    from: 3475,
    to: 530,
    pace: 38,
    prize: 4800,
    desc: 'Chowpatty to Churchgate',
    count: 10,
  },
  {
    name: 'Queen’s Necklace',
    from: 86,
    to: 3730,
    pace: 46.7,
    prize: 7800,
    desc: 'Full waterfront after dark',
    count: 13,
  },
]
export const places = [
  ['Nariman Point', 240],
  ['Brabourne Stadium', 855],
  ['Churchgate', 1120],
  ['Wankhede Stadium', 1550],
  ['Marine Lines', 2040],
  ['Gymkhana Grounds', 2470],
  ['Girgaon Chowpatty', 3650],
]
export const paints = [
  ['Vermilion', '#ff3915'],
  ['Saffron', '#ffa817'],
  ['Lagoon', '#00b9ba'],
  ['Ultramarine', '#3053ff'],
  ['Pearl', '#e6ebf3'],
  ['Graphite', '#252830'],
]
const names = ['Dev', 'Isha', 'Reva', 'Kabir', 'Arun', 'Jay', 'Meera', 'Sana', 'Nikhil', 'Raj']
export const keys = new Set()
export const down = (...a) => a.some((k) => keys.has(k))
const toward = (a, b, t) => a + clamp(b - a, -t, t)
export const cars = [
  { name: 'Coast GT', id: 0, top: 48, accel: 12.8 },
  { name: 'Apex RS', id: 4, top: 50, accel: 14.5 },
  { name: 'Storm V8', id: 1, top: 55, accel: 15.7 },
]
let save = {
  vehicle: 0,
  cash: 1500,
  paint: 0,
  level: 0,
  wins: [],
  times: {},
  sound: true,
  quality: 1,
  jobs: 0,
}
try {
  Object.assign(save, JSON.parse(localStorage.getItem('drive.mumbai.v1')))
} catch {}
export function persist() {
  try {
    localStorage.setItem('drive.mumbai.v1', JSON.stringify(save))
  } catch {}
}
export const g = {
  save,
  menu: 'home',
  time: 0,
  started: false,
  driving: true,
  speed: 0,
  steer: 0,
  accel: 0,
  slide: false,
  boost: 100,
  boosting: false,
  health: 100,
  heat: 0,
  weapon: 0,
  ammo: [0, 12, 30],
  reload: 0,
  recoil: 0,
  cool: 0,
  shake: 0,
  cam: 0,
  yaw: 0,
  pitch: 0,
  look: 0,
  walking: 0,
  jump: 0,
  fall: 0,
  damage: 0,
  notice: '',
  until: 0,
  race: null,
  job: null,
  result: null,
  aim: false,
  firing: false,
  traffic: [],
  npcs: [],
  rivals: [],
  near: [],
  targets: [],
  goal: null,
  position: 1,
}
export function toast(s, seconds = 3) {
  g.notice = s
  g.until = g.time + seconds
}
const carPose = (o, p, sign = 1) => {
  o.position.copy(p)
  o.rotation.y = -p.h + (sign < 0 ? PI : 0)
}
export function playerPos() {
  return g.driving ? g.auto.position : g.hero.root.position
}
function cn(s, d) {
  return route(clamp(s, 2, end - 2), d, 0.018)
}
function resetWorld(s) {
  for (let [i, o] of g.traffic.entries()) {
    o.s = s + (i - 7) * 32 + rand(-9, 9)
    o.cool = 0
    o.pause = 0
    if (abs(o.s - s) < 14) o.s = s + 16
  }
  for (let [i, n] of g.npcs.entries()) {
    n.s = s + (i - 6) * 13 + rand(-4, 4)
    n.d = rand(-21.2, -15.15)
    n.fear = 0
    n.out = 0
    if (i === 6) {
      n.s = s + 1.9
      n.d = -15.2
      n.v = 0
    }
  }
}
export function spawn(s = 1584, sign = 1) {
  let p = cn(s, sign * -9.68)
  Object.assign(g, {
    until: 0,
    speed: 0,
    steer: 0,
    driving: true,
    yaw: p.h + (sign < 0 ? PI : 0),
    pitch: 0,
    look: 0,
    weapon: 0,
    reload: 0,
    jump: 0,
    fall: 0,
    damage: 0,
    heat: 0,
    health: 100,
    boost: 100,
    cam: 0,
    fire: false,
    aim: false,
    boosting: false,
    shake: 0,
    angle: p.h + (sign < 0 ? PI : 0),
  })
  g.tour = null
  g.hero.root.visible = false
  carPose(g.auto, p, sign)
  resetWorld(s)
  g.road = project(p)
  g.near = walls.filter((b) => dist(p, b) < b.r + 32)
}
function gate() {
  const group = new T.Group(),
    gold = flat(0xffcc23),
    ink = flat(0x191d24)
  for (let i of [-1, 1]) {
    let post = mesh(new T.CylinderGeometry(0.083, 0.13, 5, 10), gold, group)
    post.position.set(i * 5.18, 2.5, 0)
    for (let j = 0; j < 3; j++)
      for (let k of [-1, 1]) {
        let a = mesh(new T.BoxGeometry(0.19, 0.92, 0.13), j === 1 ? ink : gold, group)
        a.rotation.z = k * i * 0.58
        a.position.set(i * (5.15 + j * 0.31), 2.15 + k * 0.37, 0)
      }
  }
  let line = mesh(new T.BoxGeometry(10.3, 0.014, 0.42), gold, group)
  line.position.y = 0.025
  scene.add(group)
  group.visible = false
  return group
}
export function selectCar(i) {
  if (i > save.wins.length || i < 0 || !cars[i]) return
  let old = g.auto
  old.visible = false
  g.auto = g.fleet[i]
  g.auto.visible = true
  g.auto.position.copy(old.position)
  g.auto.rotation.copy(old.rotation)
  g.auto.add(g.headlights, g.headlights.target)
  save.vehicle = i
  persist()
}
export function setup() {
  g.fleet = cars.map((c) => car(c.id, true))
  for (let o of g.fleet) o.visible = false
  g.auto = g.fleet[save.vehicle]
  g.auto.visible = true
  g.hero = person(0)
  g.cop = car(5)
  g.cop.visible = false
  g.gate = gate()
  for (let i = 0; i < 16; i++) {
    let sign = i % 2 === 0 ? 1 : -1
    g.traffic.push({
      o: car(
        i % 5 ? 2 + (i % 2) : 1,
        false,
        pick([0xfdfaf8, 0x9aaabb, 0x707d8d, 0x334452, 0xe9d4bc, 0xffffff]),
        i % 4 === 2,
      ),
      d: -sign * pick([2.76, 6.46, 10.02]),
      v: sign * rand(10, 20),
      sign,
    })
  }
  for (let i = 0; i < 14; i++)
    g.npcs.push({
      ...person(1 + (i % 5)),
      id: i,
      name: names[i % 10],
      v: pick([0, 1, -1.22, 1.3, -1.44, 1.13]),
    })
  for (let id of [4, 1]) g.rivals.push({ o: car(id) })
  let target = paint(256, 256, (c, w, h) => {
    for (let i = 5; i > 0; i--) {
      c.beginPath()
      c.arc(128, 128, 25 * i, 0, tau)
      c.fillStyle = i % 2 ? '#ef4828' : '#fff8d2'
      c.fill()
    }
  })
  let mat = flat(0xffffff, { map: target, alphaTest: 0.5, side: T.DoubleSide })
  for (let i = 0; i < 6; i++) {
    const t = mesh(new T.CircleGeometry(0.69, 32), mat)
    t.visible = false
    g.targets.push(t)
  }
  g.headlights = new T.SpotLight(0xfff0cb, 640, 52, 0.49, 0.66, 1.45)
  g.headlights.position.set(0, 0.79, -2.18)
  g.headlights.target.position.set(0, -0.63, -15)
  g.auto.add(g.headlights, g.headlights.target)
  g.trace = mesh(new T.CylinderGeometry(0.008, 0.008, 1, 5), flat(0xffd064))
  g.trace.visible = false
  carColor.value.set(save.paint === 0 ? 0xff3915 : paints[save.paint][1])
  spawn()
  g.auto.position.copy(cn(1584, -8.12))
  frame(0.01)
}
export function cancel() {
  g.race = null
  g.job = null
  g.goal = null
  g.gate.visible = false
  for (let a of g.rivals) a.o.visible = false
  for (let t of g.targets) t.visible = false
}
export function race(i) {
  cancel()
  let data = events[i],
    sign = Math.sign(data.to - data.from)
  spawn(data.from, sign)
  sunlight(i === 2)
  g.race = { ...data, i, sign, next: 1, time: -3, checkpoint: data.from, v: 0 }
  g.position = 3
  g.cam = 0
  for (let [j, o] of g.rivals.entries()) {
    o.s = data.from + (j + 1) * 2 * sign
    o.v = 0
    o.d = -(j ? 2.81 : 6.42) * sign
    o.o.visible = true
    carPose(o.o, cn(o.s, o.d), sign)
  }
  for (let [j, o] of g.traffic.entries()) {
    o.s = data.from + (82 + j * 31) * sign
    o.d = -o.sign * pick([2.83, 6.42, 10])
    if (o.sign === sign) {
      o.d = -sign * [6.45, 2.82, 6.45, 10.04, 2.82, 10.04, 6.45, 2.82][floor(j / 2)]
      o.v = sign * (14 + (j % 4) * 0.6)
    }
  }
  g.until = 0
  effect('tick')
}
function finish(win, title, detail, pay) {
  let r = g.race
  if (r && win) {
    save.times[r.i] = min(save.times[r.i] || Infinity, r.time)
    if (!save.wins.includes(r.i)) save.wins.push(r.i)
  } else if (g.job && win) save.jobs++
  save.cash = max(0, save.cash + pay)
  persist()
  g.result = { win, title, detail, pay, retry: r?.i, again: g.job?.type }
  g.speed = 0
  g.firing = false
  cancel()
  effect(win ? 'gate' : 'hit')
  g.menu = 'result'
}
export function tour(index) {
  cancel()
  spawn(places[index][1])
  enterPitch(venues.find((v) => v.index === index))
}
export function entrance() {
  if (!g.race && !g.job && !g.tour) return nearbyVenue(playerPos())
}
export function enterPitch(venue) {
  if (!venue) return
  if (g.driving) toggleCar()
  if (g.driving) return
  g.tour = venue
  g.talk = null
  g.hero.root.position.set(g.tour.x + 1.9, 0.03, g.tour.z + 21)
  g.cam = g.pitch = g.jump = g.fall = g.yaw = 0
  g.hero.root.rotation.y = 0
  g.nearCenter = null
  toast(venue.name + ' Stadium  /  Follow the green EXIT signs to leave', 4)
}
export function returnToCar() {
  if (!g.tour || g.driving) return
  g.hero.root.position.copy(g.auto.position)
  toggleCar()
  g.tour = insideVenue(g.auto.position)
  g.nearCenter = null
  g.cam = 0
  toast('Back in your car', 2)
}
export function startJob(type) {
  cancel()
  if (type === 'gallery') {
    spawn(3550)
    toggleCar()
    let p = cn(3550, -19)
    p.y = 0.16
    g.hero.root.position.copy(p)
    g.yaw = p.h - PI / 2
    g.pitch = -0.015
    g.weapon = 1
    g.ammo[1] = 12
    g.job = { type, time: 50, count: 0 }
    for (let [i, t] of g.targets.entries()) {
      t.position.copy(route(3550 + (i - 2.5) * 2.83, -30 - (i % 2) * 2, 1.66 + (i % 2) * 0.98))
      t.rotation.y = -g.yaw
      t.visible = true
    }
    toast('Beach range  /  Hit all six targets in 50 seconds')
  } else {
    let forward = g.road.s < 1900
    let s = forward ? 3340 : 280
    g.job = { type: 'courier', s, time: abs(s - g.road.s) / 21 + 29, sign: forward ? 1 : -1 }
    toast('Deliver the parcel to ' + (forward ? 'Chowpatty' : 'Nariman Point'), 5)
  }
}
export function toggleCar() {
  if (g.driving) {
    if (abs(g.speed) > 4) {
      toast('Slow down to step out')
      return
    }
    g.speed = 0
    g.driving = false
    g.boosting = false
    g.weapon = 0
    g.hero.root.visible = true
    g.yaw = g.angle
    g.pitch = 0
    g.look = 0
    g.cam = 0
    let p = g.auto.position.clone().addScaledVector(right(g.angle), -1.91)
    if (collide(p, 0.46, g.near) || project(p).d < shore(g.road.s) + 0.55)
      p = g.auto.position.clone().addScaledVector(right(g.angle), 1.91)
    g.hero.root.position.copy(p)
    g.hero.root.rotation.y = -g.angle
    g.walking = 0
    if (g.race) {
      cancel()
      toast('Race left')
    }
  } else if (dist(g.auto.position, playerPos()) < 4.6) {
    g.driving = true
    g.hero.root.visible = false
    g.weapon = 0
    g.yaw = g.angle
    g.pitch = 0
    g.aim = false
    g.jump = 0
    g.reload = 0
  } else toast('Find the car on the map or press X to return')
  effect('click')
}
export function rescue() {
  let r = g.race,
    j = g.job
  if (j?.type === 'gallery') {
    startJob('gallery')
    return
  }
  let sign = r?.sign || j?.sign || (cos(g.angle - g.road.h) > 0 ? 1 : -1)
  let s = clamp(g.tour ? g.tour.s : r ? r.checkpoint + sign * 3 : g.road.s, 32, end - 35),
    health = g.health,
    heat = g.heat,
    boost = g.boost
  spawn(s, sign)
  g.health = health
  g.heat = heat
  g.boost = boost
  if (r && r.time > 0) r.time += 2
  toast(r ? 'Back at checkpoint  /  +2 seconds' : 'Back on Marine Drive')
}
function hurt(n) {
  if (g.damage > 0) return
  g.health -= n
  g.damage = 0.9
  g.shake = 0.36
  effect('hit')
}
function crime(n = 8) {
  if (!g.heat) g.policeS = clamp(g.road.s - 42, 0, end)
  g.heat = clamp(g.heat + n, 0, 36)
}
export function reload() {
  if (!g.driving && g.weapon && !g.reload && g.ammo[g.weapon] < (g.weapon === 1 ? 12 : 30)) {
    g.reload = g.weapon === 1 ? 1 : 1.42
    effect('click')
  }
}
export function shoot() {
  if (g.menu || g.driving || !g.weapon || g.cool > 0 || g.reload) return
  const id = g.weapon
  if (g.ammo[id] === 0) {
    reload()
    return
  }
  g.ammo[id]--
  g.cool = id === 1 ? 0.27 : 0.104
  g.recoil = 0.116
  g.shake = 0.041
  effect('shot')
  const ray = new T.Ray(camera.position.clone(), camera.getWorldDirection(V()))
  let endpoint = ray.at(90, V()),
    nearest = 90,
    hit
  function test(p, r, cb) {
    let a = ray.intersectSphere(new T.Sphere(p, r), V())
    if (a && a.distanceTo(ray.origin) < nearest) {
      nearest = a.distanceTo(ray.origin)
      endpoint = a
      hit = cb
    }
  }
  for (let t of g.targets)
    if (t.visible)
      test(t.position, 0.73, () => {
        t.visible = false
        effect('gate')
        g.job.count++
        if (g.job.count === 6) finish(true, 'Sharp eye', 'All six targets down', 1450)
      })
  for (let n of g.npcs)
    if (n.root.visible) {
      for (let y of [0.55, 1.1, 1.57])
        test(n.root.position.clone().add(V(0, y, 0)), 0.33, () => {
          n.out = 12
          crime(15)
        })
      if (dist(playerPos(), n.root.position) < 64) n.fear = 6
    }
  if (g.cop.visible)
    test(g.cop.position.clone().add(V(0, 0.8, 0)), 1.6, () => {
      crime(7)
      g.policeS = clamp(g.policeS - 35, 0, end)
    })
  for (let c of g.traffic)
    if (c.o.visible)
      test(c.o.position.clone().add(V(0, 0.78, 0)), 1.33, () => {
        c.pause = 4
        crime(6)
      })
  const gallery = g.job?.type === 'gallery'
  if (!gallery) crime(4)
  if (hit) hit()
  let a = g.hero.root.position
    .clone()
    .addScaledVector(right(g.yaw), 0.24)
    .addScaledVector(dir(g.yaw), 0.8)
    .add(V(0, 1.36, 0))
  let delta = endpoint.clone().sub(a)
  g.trace.position.copy(a).lerp(endpoint, 0.5)
  g.trace.scale.y = delta.length()
  g.trace.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize())
  g.trace.visible = true
  if (!g.ammo[id]) reload()
}
function bound(v, car) {
  let t = project(v),
    rad = car ? 1.18 : 0.34
  let left = shore(t.s) + rad + 0.97,
    rightLimit = t.s > 3280 ? 225 : 400
  if (t.s < 3 || t.s > end - 3 || t.d < left || t.d > rightLimit) {
    let p = route(clamp(t.s, 4, end - 4), clamp(t.d, left + 0.1, rightLimit - 0.5))
    v.x = p.x
    v.z = p.z
    return true
  }
  return false
}
function floorHeight(s, d) {
  if (d < -21 && s > 2910) return 0.14 - 2.14 * clamp((-d - 21) / (-shore(s) - 9), 0, 1)
  return d < -12.32 ? 0.165 : d > 17.4 ? -0.066 : d > 12.34 ? 0.1 : abs(d) < 0.8 ? 0.25 : 0.013
}
function ground(p, t) {
  const v = insideVenue(p)
  if (!v) return floorHeight(t.s, t.d)
  if (abs(p.x - v.x) < 2 && abs(p.z - v.z) < 11) return 0.117
  return dist(v, p) < 74 ? 0.034 : 0.024
}
function drive(dt, p) {
  let a = +down('KeyW', 'ArrowUp'),
    brake = +down('KeyS', 'ArrowDown'),
    steer = +down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
  let speed = abs(g.speed),
    drift = down('Space'),
    limit = cars[save.vehicle].top + save.level * 3
  g.boosting = down('ShiftLeft', 'ShiftRight') && a && g.boost > (g.boosting ? 0.03 : 5) && g.speed > 2
  g.boost = clamp(g.boost + (g.boosting ? -21 : 4.4) * dt, 0, 100)
  g.slide = !!(drift && speed > 8)
  g.accel = a
  const previous = g.speed
  const acceleration = (cars[save.vehicle].accel + save.level * 1.12) * (1 - (0.58 * speed) / limit)
  if (a) g.speed += dt * (g.speed < 0 ? 24 : acceleration + (g.boosting ? 14 : 0))
  if (brake) g.speed -= dt * (g.speed > 0 ? 24 : 7.1)
  if ((!a && !brake) || drift) g.speed = toward(g.speed, 0, dt * ((drift ? 14 : 2.3) + speed * 0.066))
  let cap = limit + (g.boosting ? 14 : 0)
  if (abs(g.road.d) > 12.34) cap = abs(g.road.d) < 17.4 ? 12 : 26
  if (abs(g.road.d) < 0.82) cap = 14
  g.speed = clamp(g.speed, -12, max(cap, previous - (cap < 28 ? 34 : 9) * dt))
  g.steer = mix(g.steer, steer, 1 - Math.exp(-dt * 10))
  g.angle += g.steer * dt * clamp(g.speed / 5, -1, 1) * (1.72 / (1 + speed * 0.032)) * (drift ? 1.68 : 1)
  let offset = angle(g.angle, g.road.h),
    side = 1
  if (abs(offset) > PI / 2) {
    offset = angle(g.angle, g.road.h + PI)
    side = -1
  }
  if (!steer && !drift && abs(offset) < 0.23 && abs(g.road.d) < 12.35 && speed > 2) {
    let target = clamp(round((abs(g.road.d) - 2.84) / 3.78), 0, 2) * 3.78 + 2.84
    let correction = clamp((Math.sign(g.road.d) * target - g.road.d) * 0.026 * side, -0.025, 0.025)
    g.angle += (offset + correction) * min(1, dt * 5.8)
  }
  p.addScaledVector(dir(g.angle), g.speed * dt)
  let hit = bound(p, true)
  for (let i of [-1, 1]) {
    let a = p.clone().addScaledVector(dir(g.angle), i * 1.18),
      b = a.clone()
    if (collide(b, 1.02, g.near)) {
      p.add(b.sub(a))
      hit = true
    }
  }
  if (hit) {
    if (speed > 11) hurt(min(22, speed * 0.44))
    g.speed *= -0.23
  }
  let t = project(p)
  p.y = mix(p.y, ground(p, t), min(1, dt * 16))
  for (let wheel of g.auto.userData.wheels) wheel.rotation.x -= (g.speed * dt) / 0.363
  g.auto.rotation.set((brake - a) * 0.008, -g.angle, g.steer * min(speed / 1000, 0.043), 'YXZ')
  g.auto.userData.lamps.color.set(brake || drift ? 0xffc2a3 : 0xff2814)
  if (g.look <= 0) g.yaw += angle(g.yaw, g.angle) * min(1, dt * 6.75)
}
function walk(dt, p) {
  let forward = +down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
    side = +down('KeyD') - down('KeyA')
  g.yaw += (+down('ArrowRight') - down('ArrowLeft')) * dt * 1.92
  let v = dir(g.yaw).multiplyScalar(forward).addScaledVector(right(g.yaw), side).normalize()
  let run = down('ShiftLeft', 'ShiftRight') && !g.aim
  g.walking = v.length() * (run ? 6 : 2.12)
  p.addScaledVector(v, g.walking * dt)
  if (g.walking && floor(g.time * (run ? 3.5 : 2.1)) !== floor((g.time - dt) * (run ? 3.5 : 2.1)) && !g.jump)
    effect('step')
  if (g.weapon || g.walking) {
    let h = g.weapon ? g.yaw : atan2(v.x, -v.z)
    g.hero.root.rotation.y += angle(g.hero.root.rotation.y, -h) * min(1, dt * (g.weapon ? 26 : 14))
  }
  collide(p, 0.36, g.near)
  bound(p, false)
  let r = g.auto.position.clone().sub(p)
  if (r.length() < 1.5) p.addScaledVector(r.normalize(), r.length() - 1.52)
  g.fall -= dt * 14
  g.jump = max(0, g.jump + dt * g.fall)
  if (!g.jump) g.fall = 0
  let t = project(p)
  p.y = ground(p, t) + g.jump
  g.hero.animate(dt, g.walking, g.weapon, g.pitch, g.recoil)
}
function population(dt, p) {
  let { s, d } = g.road
  g.talk = null
  for (let [i, n] of g.npcs.entries()) {
    if (g.tour) {
      n.root.visible = false
      continue
    }
    if (n.out > 0) {
      n.out -= dt
      n.root.visible = false
      continue
    }
    if (abs(n.s - s) > 100) n.s = s + Math.sign(s - n.s) * rand(78, 97)
    let v = n.fear > 0 ? (n.s < s ? -4.7 : 4.7) : n.v
    if (n.fear > 0) n.fear -= dt
    n.s += v * dt
    n.root.visible = n.s > 2 && n.s < end - 2 && abs(d) < 100
    if (!n.root.visible) continue
    let q = route(n.s, n.d, 0.16),
      l = dist(q, p)
    n.root.position.copy(q)
    n.root.rotation.y = -q.h + (v < 0 ? PI : v === 0 ? -PI / 2 : 0)
    if (l < 4.1 && !g.driving && !g.weapon && n.fear <= 0) {
      g.talk = n
      n.root.rotation.y = atan2(q.x - p.x, q.z - p.z)
      v = 0
      n.s -= n.v * dt
    }
    if (l < 64) n.animate(dt, abs(v))
    if (l < 1.3 && g.driving && abs(g.speed) > 3) {
      n.out = 10
      crime(13)
      g.speed *= 0.62
      effect('hit')
    }
    if (l < 9 && g.driving && abs(g.speed) > 9) n.fear = 3
  }
  for (let c of g.traffic) {
    if (abs(c.s - s) > 284) {
      c.s = s + Math.sign(s - c.s) * rand(239, 277)
      if (g.race && g.race.sign === c.sign) {
        c.d = -c.sign * pick([2.82, 6.45, 10.04])
        for (let other of g.traffic)
          if (other !== c && abs(other.s - c.s) < 24 && abs(other.d - c.d) < 2) c.s += c.sign * 20
      }
    }
    if (c.pause > 0) c.pause -= dt
    else c.s += c.v * dt
    c.cool -= dt
    let q = cn(c.s, c.d)
    c.o.visible = c.s > 2 && c.s < end - 2 && abs(d) < 250
    if (!c.o.visible) continue
    if (abs(q.h - g.road.h) < 0.1 && dist(q, p) < 4.4 && abs(g.speed) < 3 && c.cool <= 0) {
      c.s -= c.v * dt
      if (dist(q, p) < 3) c.s -= c.sign * 2
    }
    carPose(c.o, q, c.sign)
    if (dist(q, p) < (g.driving ? 2.54 : 1.2) && c.cool <= 0) {
      let relative = abs(g.speed * cos(g.angle - q.h) - c.v)
      if (relative > 4) hurt(clamp(relative * 0.41, 4, 21))
      g.speed *= 0.54
      c.cool = 1.45
      c.pause = 0.82
      p.addScaledVector(right(q.h), d < c.d ? -0.92 : 0.92)
    }
  }
  g.cop.visible = g.heat > 0
  if (g.heat) {
    let ds = s - g.policeS
    g.policeS += clamp(ds, -31 * dt, 31 * dt)
    let q = cn(g.policeS, clamp(d, -10.7, 10.7))
    carPose(g.cop, q, ds > 0 ? 1 : -1)
    for (let [i, a] of g.cop.userData.flash.entries())
      a.color.set(floor(g.time * 7) % 2 === i ? (i ? 0xff3114 : 0x117aff) : 0xffffff)
    if (dist(p, q) < 6) hurt(14)
    g.heat = max(0, g.heat - dt * (abs(ds) > 50 || abs(d) > 24 ? 2.8 : 0.72))
    if (!g.heat) toast('Pursuit escaped')
  }
}
function objectives(dt) {
  let r = g.race,
    j = g.job,
    { s, d } = g.road
  if (r) {
    let t = r.time
    r.time += dt
    if (t < 0 && floor(t) !== floor(r.time)) effect(r.time >= 0 ? 'gate' : 'tick')
    let target = mix(r.from, r.to, r.next / r.count)
    g.goal = cn(target, -r.sign * 6.55)
    g.position = r.time < 0 ? 3 : 1
    for (let [i, c] of g.rivals.entries()) {
      if (r.time > 0) {
        c.v = min(r.pace - i * 2.2 + sin(g.time + i) * 1.9, c.v + dt * (9.25 - i * 0.4))
        c.s += c.v * dt * r.sign
        if ((c.s - s) * r.sign > 0) g.position++
        carPose(c.o, cn(c.s, c.d), r.sign)
        if ((c.s - r.to) * r.sign > 0) c.o.visible = false
      }
    }
    if (r.time > 0 && abs(s - target) < 8 && d * r.sign < 0.65 && d * r.sign > -13.2) {
      effect('gate')
      r.checkpoint = target
      r.next++
      g.boost = min(100, g.boost + 12)
      if (r.next > r.count) {
        let win = g.position === 1
        finish(
          win,
          win ? 'First place' : 'Finished ' + (g.position === 2 ? 'second' : 'third'),
          r.name + '  /  ' + r.time.toFixed(2) + ' s',
          win ? r.prize : 500,
        )
        return
      }
    }
    if (r.time > abs(r.to - r.from) / r.pace + 40) {
      finish(false, 'Out of time', 'The race has ended', 0)
      return
    }
  } else if (j) {
    j.time -= dt
    if (j.time <= 0) {
      finish(false, 'Time’s up', 'Try another job on the promenade', 0)
      return
    }
    if (j.type === 'courier') {
      g.goal = cn(j.s, -6.5 * j.sign)
      if (dist(playerPos(), g.goal) < 10)
        finish(true, 'Delivered', 'Parcel handed over  /  ' + Math.ceil(j.time) + ' s left', 2100)
    }
  }
  g.gate.visible = !!g.goal
  if (g.goal) carPose(g.gate, g.goal)
}
export function frame(dt) {
  g.time += dt
  g.look -= dt
  g.damage -= dt
  g.cool -= dt
  g.recoil = max(0, g.recoil - dt * 0.77)
  g.shake = max(0, g.shake - dt)
  if (g.reload > 0) {
    g.reload -= dt
    if (g.reload <= 0) {
      g.reload = 0
      g.ammo[g.weapon] = g.weapon === 1 ? 12 : 30
      effect('click')
    }
  }
  if (g.recoil < 0.078) g.trace.visible = false
  if (g.firing) shoot()
  const p = playerPos()
  if (!g.nearCenter || dist(g.nearCenter, p) > 9) {
    g.near = walls.filter((b) => dist(p, b) < b.r + 38)
    g.nearCenter = p.clone()
  }
  if (g.driving) {
    if (!g.race || g.race.time >= 0) drive(dt, p)
  } else walk(dt, p)
  const venue = insideVenue(p)
  if (venue && venue !== g.tour && !g.job && !g.race) toast(venue.name + ' Stadium', 2)
  g.tour = venue
  g.road = project(p)
  population(dt, p)
  objectives(dt)
  if (g.health <= 0) {
    let busted = g.heat > 0
    spawn(clamp(g.road.s, 36, end - 36))
    finish(
      false,
      busted ? 'Busted' : 'Wrecked',
      busted ? 'Police fine' : 'Repairs at the garage',
      -min(500, save.cash),
    )
  }
  if (!g.heat && g.damage < -4) g.health = min(100, g.health + dt * 2)
}
export function view(dt) {
  let p = playerPos(),
    look = p.clone(),
    yaw = g.yaw,
    pitch = g.pitch,
    cam = g.cam
  let x = 0,
    y = 0,
    z = 0,
    fov = 58,
    menu = g.menu === 'home' || !g.started
  if (menu) {
    x = -4.85
    y = 1.39
    z = -4.94
    yaw = g.angle
    look.addScaledVector(right(yaw), -1.64).addScaledVector(dir(yaw), 1.04).setY(1.56)
    fov = 54
  } else if (g.menu === 'garage') {
    x = -4
    y = 2
    z = 4.85
    yaw = g.angle
    look.copy(g.auto.position).addScaledVector(right(yaw), 1.9).setY(0.95)
    p = g.auto.position
  } else if (cam === 2) {
    z = -70
    y = 150
    look.addScaledVector(dir(yaw), 15)
    fov = 68
    let stadium = venues.find((o) => dist(p, o) < 240)
    if (stadium) {
      look.lerp(V(stadium.x, 0, stadium.z), 0.58)
      y = 174
    }
  } else if (g.driving) {
    let q = abs(g.speed) / 52
    fov = 58 + q * 8 + (g.boosting ? 5 : 0)
    if (cam === 1) {
      y = 1.43
      z = 1.29
      look.addScaledVector(dir(yaw), 19).y += 0.54
    } else {
      y = 3.03 + q * 0.39
      z = -7.05 - q * 0.85
      look.addScaledVector(dir(yaw), 6).y += 1.06
    }
  } else {
    x = g.weapon ? 0.54 : 0.45
    y = g.weapon ? 1.62 : 1.64
    z = g.weapon ? (g.aim ? -1.07 : -1.84) : -3.34
    fov = g.aim ? 42 : 59
  }
  let eye = p.clone().addScaledVector(right(yaw), x).addScaledVector(dir(yaw), z)
  if (!g.driving && cam !== 2 && !menu && g.menu !== 'garage') {
    eye.y = p.y + y + z * sin(pitch)
    let o = p.clone().setY(eye.y)
    const nearbyWalls = g.near.filter((b) => b.pts || b.r > 20)
    for (let t = 0.18; t <= 1; t += 0.09) {
      let v = o.clone().lerp(eye, t)
      if (collide(v, 0.21, nearbyWalls)) {
        eye.lerpVectors(o, eye, max(0.15, t - 0.15))
        break
      }
    }
    look.copy(eye).addScaledVector(dir(yaw), 10)
    look.y += 10 * Math.tan(pitch + (g.weapon ? 0 : -0.108) + g.recoil * 0.23)
  } else eye.y += y
  if (g.shake > 0 && g.started) eye.add(V(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(g.shake * 0.35))
  camera.position.copy(eye)
  camera.lookAt(look)
  camera.fov = mix(camera.fov, fov, dt ? min(1, dt * 9) : 1)
  camera.updateProjectionMatrix()
  g.headlights.visible = !!night.value
}
