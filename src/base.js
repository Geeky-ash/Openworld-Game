import * as T from 'three'
import map from '../assets/map.json'
export { T, map }
export const { sin, cos, atan2, sqrt, hypot, PI, abs, min, max, round, floor } = Math,
  tau = 2 * PI
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => max(a, min(v, b)),
  mix = (a, b, t) => a + (b - a) * t,
  angle = (a, b) => atan2(sin(b - a), cos(b - a)),
  dir = (h) => V(sin(h), 0, -cos(h)),
  right = (h) => V(cos(h), 0, sin(h)),
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
let seed = 547111
export function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return mix(a, b, seed / 4294967296)
}
export const pick = (a) => a[floor(rand() * a.length)]
export const road = map.route.map(([x, z]) => V(x, 0, z)),
  end = (road.length - 1) * 6
export function route(s, d = 0, y = 0) {
  let f = clamp(s / 6, 0, road.length - 1),
    i = min(road.length - 2, floor(f)),
    a = road[i],
    b = road[i + 1],
    v = a.clone().lerp(b, f - i)
  let p = road[max(0, i - 1)],
    q = road[min(i + 2, road.length - 1)],
    h = atan2(q.x - p.x, p.z - q.z)
  v.h = h
  v.x += d * cos(h)
  v.z += d * sin(h)
  v.y = y
  return v
}
export function project(v) {
  let best = Infinity,
    index = 0
  for (let i = 0; i < road.length; i++) {
    let t = (road[i].x - v.x) ** 2 + (road[i].z - v.z) ** 2
    if (t < best) {
      best = t
      index = i
    }
  }
  let s = index * 6,
    c = route(s),
    x = v.x - c.x,
    z = v.z - c.z
  return { s: s + x * sin(c.h) - z * cos(c.h), d: x * cos(c.h) + z * sin(c.h), h: c.h }
}
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(59, 1, 0.09, 4400)
export function paint(width, height, fn, repeat = false) {
  let canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  fn(canvas.getContext('2d'), width, height)
  let tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  tex.colorSpace = T.SRGBColorSpace
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}
export const std = (color, opts = {}) => new T.MeshStandardMaterial({ color, ...opts }),
  flat = (color, opts = {}) => new T.MeshBasicMaterial({ color, ...opts }),
  mesh = (g, m, parent = scene) => {
    let o = new T.Mesh(g, m)
    parent.add(o)
    return o
  }
export const shadowMap = paint(96, 96, (c, w, h) => {
  let g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, '#000e')
  g.addColorStop(0.5, '#000a')
  g.addColorStop(1, '#0000')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
})
const shade = flat(0x201f26, { transparent: true, map: shadowMap, depthWrite: false, opacity: 0.89 })
export function blob(parent, w, l, y = 0.035) {
  let a = mesh(new T.PlaneGeometry(w, l), shade, parent)
  a.rotation.x = -PI / 2
  a.position.y = y
  return a
}
export function textMap(name, bg = '#102a37', fg = 'white', width = 512, height = 100) {
  return paint(width, height, (c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.fillStyle = fg
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold ' + h * 0.65 + 'px Arial'
    c.fillText(name, w * 0.5, h * 0.52, w * 0.92)
  })
}
// Batch static props per city block and retain fine detail only within its viewing range.
const chunks = new Map(),
  instances = [],
  scratch = new T.Object3D(),
  cube = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(1, 1, 1, 8),
  plain = std(0xffffff)
// Retain instance slots only for roadside objects with collision shapes.
let prop = null
export function beginProp(kind) {
  prop = { kind, parts: [] }
  return prop
}
export function endProp() {
  prop = null
}
export function stamp(geo, mat, p, scale, color = 0xffffff, rotation = 0, far = 280, cast = true) {
  const x = floor(p.x / 90),
    z = floor(p.z / 90),
    key = [x, z, geo.id, mat.id, far, +cast].join('|')
  let c = chunks.get(key)
  if (!c) {
    c = { x: x * 90 + 45, z: z * 90 + 45, geo, mat, far, cast, m: [], t: [] }
    chunks.set(key, c)
  }
  scratch.position.copy(p)
  scratch.scale.copy(scale)
  if (typeof rotation === 'number') scratch.rotation.set(0, -rotation, 0)
  else scratch.quaternion.copy(rotation)
  scratch.updateMatrix()
  if (prop) {
    const part = { index: c.m.length }
    prop.parts.push(part)
    ;(c.parts ??= []).push(part)
  }
  c.m.push(scratch.matrix.clone())
  c.t.push(new T.Color(color))
}
export function box(p, w, h, l, color, yaw = 0, far, cast, mat = plain) {
  stamp(cube, mat, p, V(w, h, l), color, yaw, far, cast)
}
export function beam(a, b, r, col, far = 260, cast = true, mat = plain, geo = rod) {
  let d = b.clone().sub(a),
    len = d.length()
  stamp(
    geo,
    mat,
    a.clone().lerp(b, 0.5),
    V(r, len, r),
    col,
    new T.Quaternion().setFromUnitVectors(V(0, 1), d.normalize()),
    far,
    cast,
  )
}
export function flush() {
  for (let c of chunks.values()) {
    let o = new T.InstancedMesh(c.geo, c.mat, c.m.length)
    c.m.forEach((m, i) => {
      o.setMatrixAt(i, m)
      o.setColorAt(i, c.t[i])
    })
    for (const part of c.parts || []) part.batch = o
    o.castShadow = c.cast
    o.receiveShadow = true
    o.computeBoundingSphere()
    scene.add(o)
    instances.push({ o, x: c.x, z: c.z, r: c.far + 68 })
  }
  chunks.clear()
}
export function cull(p, quality = 1) {
  const distance = quality === 0 ? 0.52 : quality === 1 ? 0.84 : 1
  for (const b of instances) {
    const r = 68 + (b.r - 68) * distance
    b.o.visible = (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < r * r
  }
}
export class Surface {
  constructor() {
    this.v = []
    this.uv = []
    this.idx = []
    this.rgb = []
  }
  pt(p, u, v, col) {
    this.v.push(p.x, p.y, p.z)
    this.uv.push(u, v)
    let t = new T.Color(col)
    this.rgb.push(t.r, t.g, t.b)
  }
  quad(a, b, c, d, u = 1, v = 1, col = 0xffffff, x = 0, y = 0) {
    let n = this.v.length / 3
    this.pt(a, x, y, col)
    this.pt(b, x + u, y, col)
    this.pt(c, x + u, y + v, col)
    this.pt(d, x, y + v, col)
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  floor(pts, y, scale, col) {
    let v = pts.map(([x, z]) => new T.Vector2(x, z)),
      n = this.v.length / 3
    for (let f of T.ShapeUtils.triangulateShape(v, [])) this.idx.push(n + f[2], n + f[1], n + f[0])
    for (let p of v) this.pt(V(p.x, y, p.y), p.x / scale, p.y / scale, col)
  }
  geometry() {
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.v, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }
  build(mat, shadow = false, parent = scene) {
    mat.vertexColors = true
    mat.side = T.DoubleSide
    let o = mesh(this.geometry(), mat, parent)
    o.castShadow = shadow
    o.receiveShadow = true
    return o
  }
}
export const walls = []
export function barrier(x, z, r, object = prop) {
  walls.push({ x, z, r, object })
  endProp()
}
export function collide(v, r, near) {
  let hit = false
  for (let b of near) {
    if (b.object?.down) continue
    let x = v.x - b.x,
      z = v.z - b.z
    if (abs(x) > r + b.r || abs(z) > r + b.r) continue
    if (b.pts) {
      for (let i = 0, j = b.pts.length - 1; i < b.pts.length; j = i++) {
        let [a, c] = b.pts[j],
          [e, f] = b.pts[i],
          u = e - a,
          w = f - c,
          t = clamp(((v.x - a) * u + (v.z - c) * w) / (u * u + w * w || 1), 0, 1)
        x = v.x - a - t * u
        z = v.z - c - t * w
        let l = hypot(x, z)
        if (l < r && l > 0) {
          v.x += x * (r / l - 1)
          v.z += z * (r / l - 1)
          hit = b
        }
      }
    } else {
      let l = hypot(x, z)
      if (l < r + b.r && l > 0) {
        v.x += x * ((r + b.r) / l - 1)
        v.z += z * ((r + b.r) / l - 1)
        hit = b
      }
    }
  }
  return hit
}
