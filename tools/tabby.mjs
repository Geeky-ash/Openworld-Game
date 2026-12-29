// Original tabby mesh on Quaternius's CC0 cat skeleton and clips.
import { NodeIO } from '@gltf-transform/core'
import { prune } from '@gltf-transform/functions'
import * as T from 'three'
const io = new NodeIO(),
  doc = await io.read(process.argv[2] || 'assets/cat.glb'),
  root = doc.getRoot()
const node = root.listNodes().find((n) => n.getSkin()),
  bones = node
    .getSkin()
    .listJoints()
    .map((n) => n.getName())
const bind = new T.Matrix4().fromArray(node.getWorldMatrix()).invert()
const pos = [],
  rgb = [],
  joints = [],
  weights = [],
  indices = [],
  normals = []
const vec = (...args) => new T.Vector3(...args)
const fur = 0xb97e4e,
  cream = 0xffedce,
  ink = 0x382920,
  white = 0xfff8e5
function add(geo, bone, color) {
  const offset = pos.length / 3,
    attr = geo.attributes.position
  geo.computeVertexNormals()
  for (let i = 0; i < attr.count; i++) {
    const p = vec().fromBufferAttribute(attr, i)
    const c = new T.Color(typeof color === 'function' ? color(p) : color)
    const normal = vec().fromBufferAttribute(geo.attributes.normal, i).transformDirection(bind)
    pos.push(...p.applyMatrix4(bind).toArray())
    normals.push(...normal.toArray())
    rgb.push(...c.toArray())
    joints.push(bones.indexOf(bone), 0, 0, 0)
    weights.push(1, 0, 0, 0)
  }
  for (const i of geo.index.array) indices.push(i + offset)
}
function oval(bone, c, x, y, z, w, h, l, angle = 0, detail = 10) {
  add(new T.SphereGeometry(1, detail, 8).scale(w, h, l).rotateX(angle).translate(x, y, z), bone, c)
}
function tube(bone, c, r, points) {
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => vec(...p))), 12, r, 6, false), bone, c)
}
const coat = (p) =>
  p.y < 0.49 ? cream : p.y > 0.77 && Math.sin(23 * p.z + Math.abs(p.x) * 4) > 0.33 ? 0x76432b : fur
oval('Body', coat, 0, 0.687, -0.18, 0.276, 0.322, 0.849, -0.03, 36)
oval('Body', fur, 0, 0.86, 0.392, 0.265, 0.423, 0.256, 0.39)
oval('Body', cream, 0, 0.78, 0.51, 0.194, 0.34, 0.155, 0.35)
oval(
  'Head',
  (p) => (p.y > 1.21 && Math.cos(p.x * 53) > 0.56 ? 0x694333 : fur),
  0,
  1.126,
  0.62,
  0.337,
  0.29,
  0.305,
  0.04,
  24,
)
oval('Head', cream, 0, 1.01, 0.826, 0.179, 0.121, 0.119)
for (const sign of [-1, 1]) {
  const side = sign > 0 ? 'L' : 'R'
  for (const [part, z] of [
    ['FrontLeg', 0.3],
    ['BackLeg', -0.63],
  ]) {
    const front = part === 'FrontLeg',
      bone = part + '.' + side
    const x = sign * 0.202
    oval('Body', fur, x * 0.87, 0.644, z, 0.164, 0.33, front ? 0.158 : 0.215, front ? -0.14 : 0.23)
    oval(bone, fur, x, 0.391, z, 0.096, 0.235, front ? 0.104 : 0.14, front ? 0.06 : 0.43)
    oval(bone, cream, x, 0.183, z - 0.021, 0.072, 0.161, 0.074, -0.17)
    oval(bone, cream, x, 0.069, z + 0.036, 0.093, 0.068, 0.14)
  }
  for (const inner of [false, true]) {
    const g = new T.ConeGeometry(inner ? 0.103 : 0.147, inner ? 0.22 : 0.309, 6)
    g.scale(1, 1, 0.48)
      .rotateZ(-sign * 0.31)
      .translate(sign * 0.221, 1.394, inner ? 0.719 : 0.654)
    add(g, 'Head', inner ? 0xc68172 : 0x885336)
  }
  const x = sign * 0.145
  oval('Head', ink, x, 1.163, 0.88, 0.073, 0.066, 0.043)
  oval('Head', 0xacc776, x, 1.164, 0.891, 0.062, 0.054, 0.043)
  oval('Head', 0x15110b, x, 1.164, 0.927, 0.019, 0.053, 0.012)
  oval('Head', white, x - 0.019, 1.191, 0.941, 0.012, 0.012, 0.008)
  oval('Head', cream, sign * 0.085, 1.045, 0.897, 0.104, 0.08, 0.072)
  for (let j = -1; j <= 1; j++)
    tube('Head', white, 0.003, [
      [sign * 0.1, 1.049, 0.949],
      [sign * 0.21, 1.046 + j * 0.026, 0.971],
      [sign * 0.39, 1.03 + j * 0.058, 0.94],
    ])
}
oval('Head', 0x784037, 0, 1.098, 0.966, 0.049, 0.032, 0.025)
tube('Tail', (p) => (p.y > 1.57 || Math.cos(p.y * 23) > 0.36 ? ink : fur), 0.066, [
  [0, 0.78, -0.87],
  [0, 1, -1.12],
  [0.041, 1.38, -1.22],
  [0.17, 1.64, -1.18],
  [0.317, 1.69, -1.14],
])
oval('Tail', ink, 0.317, 1.69, -1.14, 0.066, 0.066, 0.066)
const attr = (type, a) => doc.createAccessor().setBuffer(root.listBuffers()[0]).setType(type).setArray(a)
const prim = doc
  .createPrimitive()
  .setMaterial(doc.createMaterial('Tabby').setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(0.9))
for (const [key, values] of Object.entries({
  POSITION: pos,
  NORMAL: normals,
  COLOR_0: rgb,
  WEIGHTS_0: weights,
  JOINTS_0: joints,
})) {
  prim.setAttribute(
    key,
    attr(
      values.length === pos.length ? 'VEC3' : 'VEC4',
      key === 'JOINTS_0' ? new Uint16Array(values) : new Float32Array(values),
    ),
  )
}
prim.setIndices(attr('SCALAR', new Uint16Array(indices)))
node.setMesh(doc.createMesh('Tabby').addPrimitive(prim))
await doc.transform(prune())
await io.write('assets/cat.glb', doc)
