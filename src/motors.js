import { asphalt } from './coast'
import {
  paint,
  std,
  Surface,
  T,
  V,
  scene,
  blob,
  route,
  dist,
  dir,
  right,
  PI,
  flat,
  mesh,
  box,
  textMap,
  clamp,
} from './base'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import car67 from '../assets/motors/c67.glb'
import data67 from '../assets/motors/c67.json'
import credit67 from '../assets/motors/c67-license.txt'

import carc60 from '../assets/motors/c60.glb'
import datac60 from '../assets/motors/c60.json'
import creditc60 from '../assets/motors/c60-license.txt'
import carc64 from '../assets/motors/c64.glb'
import datac64 from '../assets/motors/c64.json'
import creditc64 from '../assets/motors/c64-license.txt'
import carsting from '../assets/motors/sting.glb'
import datasting from '../assets/motors/sting.json'
import creditsting from '../assets/motors/sting-license.txt'
import cartaxi from '../assets/motors/taxi.glb'
import datataxi from '../assets/motors/taxi.json'
import credittaxi from '../assets/motors/taxi-license.txt'
import carbike from '../assets/motors/bike.glb'
import databike from '../assets/motors/bike.json'
import creditbike from '../assets/motors/bike-license.txt'
export const collection = [
  {
    name: '1967 Sting Ray 427',
    label: '1967',
    url: car67,
    meta: data67,
    credit: credit67,
    top: 53,
    accel: 14,
  },
  {
    name: '1960 Corvette C1',
    label: '1960',
    url: carc60,
    meta: datac60,
    credit: creditc60,
    top: 46,
    accel: 11.6,
  },
  {
    name: '1964 Sting Ray',
    label: '1964',
    url: carc64,
    meta: datac64,
    credit: creditc64,
    top: 51,
    accel: 13,
  },
  {
    name: 'Corvette Stingray',
    label: 'STINGRAY',
    url: carsting,
    meta: datasting,
    credit: creditsting,
    top: 57,
    accel: 15.7,
  },
  {
    name: 'Canyon ’75 Taxi',
    label: 'TAXI',
    url: cartaxi,
    meta: datataxi,
    credit: credittaxi,
    top: 0,
    accel: 0,
  },
  {
    name: 'Harley-Davidson Sportster 1200',
    label: 'SPORTSTER',
    url: carbike,
    meta: databike,
    credit: creditbike,
    bike: true,
    top: 49,
    accel: 16,
  },
]
const start = route(1584)
const across = right(start.h),
  forward = dir(start.h)
const point = (d, s, y = 0.116) =>
  start.clone().addScaledVector(across, d).addScaledVector(forward, s).setY(y)
export const lot = point(21, 19)
export const lotYaw = start.h + PI * 0.66
export function onLot(p) {
  const x = p.x - start.x,
    z = p.z - start.z
  const d = x * across.x + z * across.z,
    s = x * forward.x + z * forward.z
  return d > 16.7 && d < 51.5 && s > 11.2 && s < 21.45
}
export function lotCamera(eye) {
  const s = eye.clone().sub(start).dot(forward)
  eye.addScaledVector(forward, clamp(s, 11.85, 21.05) - s)
}
function label(text, p, w, h, yaw, background = '#142633', ink = '#ffda48') {
  const face = mesh(
    new T.PlaneGeometry(w, h),
    flat(0xffffff, { map: textMap(text, background, ink, 512, 108), side: T.FrontSide }),
  )
  face.position.copy(p)
  face.rotation.y = -yaw + PI
  return face
}
export async function buildLot(g) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const surface = new Surface()
  surface.quad(
    point(16.72, 11.24, 0.119),
    point(51.48, 11.24, 0.119),
    point(51.48, 21.4, 0.119),
    point(16.72, 21.4, 0.119),
    5,
    1.46,
    0xe2e3e4,
  )
  surface.build(asphalt)
  box(point(34.1, 16.32, 0.046), 34.8, 0.14, 10.18, 0x474b4f, start.h, 160, false)
  const gold = 0xffca39
  for (let d = 19; d < 50; d += 3) box(point(d, 20.91, 0.124), 1.46, 0.008, 0.09, gold, start.h, 95, false)
  box(point(18.7, 12.2, 1.56), 0.113, 3.1, 0.113, 0x152631, start.h)
  label('P   MY GARAGE', point(18.7, 12.2, 2.9), 3.36, 0.76, start.h - PI / 2)
  label('P   MY GARAGE', point(18.72, 12.2, 2.9), 3.36, 0.76, start.h + PI / 2)
  g.collection = []
  for (const [i, spec] of collection.entries()) {
    const d = 23 + i * 4.35,
      park = point(d, 14.44, 0.125),
      heading = start.h - 0.46
    const asset = await loader.loadAsync(spec.url)
    spec.model = asset.scene
    const o = vehicle(spec)
    o.userData.bay = { park, heading }
    parkAtHome(o)
    g.collection.push(o)
    for (const side of [-1, 1]) {
      const line = park.clone().addScaledVector(right(heading), side * 1.52)
      box(line, 0.09, 0.012, 5.6, 0xf7f3d7, heading, 100, false)
    }
    box(park.clone().addScaledVector(dir(heading), -2.6), 3.05, 0.014, 0.12, gold, heading, 110, false)
    const stop = park.clone().addScaledVector(dir(heading), -2.41).setY(0.193)
    box(stop, 2.15, 0.15, 0.21, 0x242933, heading, 100, false)
    for (const offset of [-0.77, 0, 0.77])
      box(stop.clone().addScaledVector(right(heading), offset), 0.38, 0.155, 0.22, gold, heading, 100, false)
    const plaque = park.clone().addScaledVector(dir(heading), -2.82)
    box(plaque.clone().setY(0.78), 0.07, 1.31, 0.07, 0x192632, heading, 96)
    label('0' + (i + 1) + '   /   ' + spec.label, plaque.setY(1.61), 1.95, 0.42, heading)
  }
}
// Put the Sportster's kickstand triangles at the end of each index buffer.
// Changing the draw range retracts the stand without an extra mesh or draw.
function kickstand(body) {
  const parts = []
  body.updateWorldMatrix(true, true)
  body.traverse((o) => {
    if (!o.isMesh) return
    const geo = o.geometry,
      index = geo.index.array,
      positions = geo.attributes.position
    const low = new Uint8Array(positions.count),
      v = V()
    for (let i = 0; i < low.length; i++) {
      v.fromBufferAttribute(positions, i).applyMatrix4(o.matrixWorld)
      low[i] = +(v.y < 0.09 && v.x < -0.14 && Math.abs(v.z) < 0.12)
    }
    const stand = [],
      fixed = []
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2]
      ;(low[a] || low[b] || low[c] ? stand : fixed).push(a, b, c)
    }
    if (!stand.length) return
    index.set(fixed)
    index.set(stand, fixed.length)
    parts.push([geo, fixed.length])
  })
  return (riding) => {
    for (const [geo, count] of parts) geo.setDrawRange(0, riding ? count : Infinity)
  }
}
// Measure the bumper on each imported body once, before the car moves.
const plates = new Map()
function registration(parent, spec) {
  const id = spec.meta.id,
    taxi = id === 'taxi'
  if (!plates.has(id)) {
    const code = { c60: '1960', c64: '1964', c67: '1967', sting: '0077', taxi: '7525', bike: '1200' }[id]
    const texture = paint(384, 96, (c) => {
      c.fillStyle = '#202329'
      c.fillRect(0, 0, 384, 96)
      c.fillStyle = taxi ? '#ffba16' : '#f5f5ea'
      c.fillRect(5, 5, 374, 86)
      c.fillStyle = '#1f5182'
      c.font = 'bold 17px Arial'
      c.fillText('IND', 10, 70)
      c.fillStyle = '#171923'
      c.font = 'bold 57px Arial'
      c.fillText('MH 01 ' + (taxi ? 'TX' : 'MD') + ' ' + code, 49, 69, 320)
    })
    const width = { bike: 0.23, c67: 0.34, c60: 0.4, c64: 0.39, taxi: 0.34, sting: 0.41 }[id]
    const plate = mesh(
      new T.PlaneGeometry(width, spec.bike ? 0.065 : taxi ? 0.145 : 0.134),
      std(0xffffff, { map: texture }),
      parent,
    )
    const body = parent.getObjectByName('NearBody')
    body.updateWorldMatrix(true, true)
    const height = { bike: 0.53, c67: 0.48, c60: 0.48, c64: 0.39, taxi: 0.556, sting: 0.558 }[id]
    const ray = new T.Raycaster(V(0, height, spec.meta.length), V(0, 0, -1))
    const hit = ray.intersectObject(body, true)[0]
    plate.position.set(0, height, (hit?.point.z ?? spec.meta.length * 0.5) + 0.018)
    plates.set(id, plate)
  } else parent.add(plates.get(id).clone())
}
export function vehicle(spec) {
  const root = new T.Group(),
    near = new T.Group(),
    far = new T.Group()
  scene.add(root)
  root.add(near, far)
  const wheels = [],
    front = []
  for (const o of [...spec.model.clone().children]) {
    const high = o.name.startsWith('Near'),
      parent = high ? near : far
    o.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = high
        m.receiveShadow = high
      }
    })
    const key = o.name.replace(/^(Near|Far)/, '')
    if (key === 'Body') parent.add(o)
    else {
      const pivot = new T.Group()
      pivot.position.copy(o.position)
      pivot.position.y = spec.meta.wheels[key][3]
      o.position.set(0, 0, 0)
      pivot.add(o)
      parent.add(pivot)
      if (high) {
        wheels.push(o)
        if (key.startsWith('Front')) front.push(pivot)
      }
    }
  }
  far.visible = false
  const lamps = flat(0xa2100a),
    beam = flat(0xfff8d7)
  const len = spec.meta.length,
    width = spec.meta.size[0]
  const headlights = new T.Group()
  near.add(headlights)
  for (const sign of [-1, 1]) {
    if (spec.bike) {
      mesh(new T.SphereGeometry(0.081, 12, 8), beam, headlights).position.set(0, 0.842, -0.633)
      mesh(new T.SphereGeometry(0.044, 10, 8), lamps, near).position.set(0.026, 0.61, 1.035)
      break
    }
    const light = mesh(new T.SphereGeometry(0.085, 10, 7), beam, headlights)
    light.position.set(sign * width * 0.32, 0.565, -len * 0.48)
    const [x, y, r, h] = {
      c67: [0.419, 0.606, 0.04, 0.04],
      c60: [0.785, 0.635, 0.027, 0.019],
      c64: [0.535, 0.53, 0.037, 0.037],
      sting: [0.574, 0.862, 0.064, 0.028],
      taxi: [0.765, 0.755, 0.03, 0.03],
    }[spec.meta.id]
    const rear = mesh(new T.SphereGeometry(1, 10, 6), lamps, near)
    rear.scale.set(r, h, 0.018)
    const ray = new T.Raycaster(V(sign * x, y, len), V(0, 0, -1))
    const body = near.getObjectByName('NearBody')
    body.updateWorldMatrix(true, true)
    rear.position.set(sign * x, y, ray.intersectObject(body, true)[0]?.point.z ?? len * 0.477)
  }
  registration(near, spec)
  blob(root, width * 1.86, len * 1.34, 0.022)
  root.userData = { spec, wheels, front, near, far, lamps, headlights }
  if (spec.bike) root.userData.stand = kickstand(near.getObjectByName('NearBody'))
  return root
}
export function parkAtHome(o) {
  const { park, heading } = o.userData.bay
  o.position.copy(park)
  o.rotation.set(0, -heading, 0, 'YXZ')
  for (const f of o.userData.front) f.rotation.y = 0
  o.visible = true
}
export function level(o, p, night, active = false) {
  const d = dist(o.position, p),
    u = o.userData
  o.visible = active || d < 178
  u.stand?.(active)
  u.near.visible = active || d < (u.near.visible ? 14 : 12)
  u.far.visible = !u.near.visible
  u.headlights.visible = night
}
export function closest(g, p) {
  let chosen = null,
    best = 3.28
  for (const o of [g.fleet[g.save.vehicle], ...g.collection]) {
    const d = dist(o.position, p)
    if (o.visible && d < best && (!o.userData.spec || o.userData.spec.top)) {
      chosen = o
      best = d
    }
  }
  return chosen
}
export function activate(g, o) {
  g.auto = o
  o.visible = true
  g.angle = -o.rotation.y
  g.auto.add(g.headlights, g.headlights.target)
  if (o.userData.spec?.bike) g.headlights.position.set(0, 0.86, -0.73)
  else g.headlights.position.set(0, 0.79, -2.18)
  g.speed = g.steer = 0
  g.look = 0
  g.cam = 0
  g.yaw = g.angle
}
// Capsule against the parked vehicles, including cars the player left on another street.
export function contact(g, p, r) {
  let hit = false
  for (const o of [g.fleet[g.save.vehicle], ...g.collection]) {
    if (!o.visible || (g.driving && o === g.auto) || dist(o.position, p) > 4.5) continue
    const meta = o.userData.spec?.meta
    const width = (meta?.size[0] || 1.95) * 0.5
    const half = (meta?.length || 4.55) * 0.5 - width
    const axis = dir(-o.rotation.y),
      delta = p.clone().sub(o.position).setY(0)
    delta.addScaledVector(axis, -clamp(axis.dot(delta), -half, half))
    const length = delta.length()
    if (length < width + r) {
      if (length < 0.001) delta.copy(right(-o.rotation.y))
      p.addScaledVector(delta.normalize(), width + r - length)
      hit = o
    }
  }
  return hit
}
