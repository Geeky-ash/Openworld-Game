import { T, V } from './base'

// The optimised bodies are welded. Split only the driver's panel, once on
// first use. Clip triangles at the seams, interpolating UVs, colours and normals.
function split(source, matrix, planes) {
  const geo = source.geometry,
    pos = geo.attributes.position
  const points = [],
    mask = [],
    cuts = [],
    fixed = [],
    moving = []
  for (let i = 0; i < pos.count; i++) {
    const p = V().fromBufferAttribute(pos, i).applyMatrix4(matrix)
    points.push(p)
    let out = 0
    for (let k = 0; k < planes.length; k++) if (planes[k](p) < 0) out |= 1 << k
    mask.push(out)
  }
  const fan = (arr, poly) => {
    for (let i = 2; i < poly.length; i++) arr.push(poly[0], poly[i - 1], poly[i])
  }
  const index = geo.index?.array
  for (let i = 0; i < (index?.length || pos.count); i += 3) {
    const a = index ? index[i] : i,
      b = index ? index[i + 1] : i + 1,
      c = index ? index[i + 2] : i + 2
    if (mask[a] & mask[b] & mask[c]) {
      fixed.push(a, b, c)
      continue
    }
    if (!(mask[a] | mask[b] | mask[c])) {
      moving.push(a, b, c)
      continue
    }
    let poly = [a, b, c]
    for (const plane of planes) {
      const inside = [],
        outside = []
      let j = poly.at(-1),
        d = plane(points[j])
      for (const k of poly) {
        const e = plane(points[k])
        if (d < 0 !== e < 0) {
          const t = d / (d - e),
            id = points.length
          points.push(points[j].clone().lerp(points[k], t))
          cuts.push([j, k, t])
          inside.push(id)
          outside.push(id)
        }
        ;(e < 0 ? outside : inside).push(k)
        j = k
        d = e
      }
      fan(fixed, outside)
      poly = inside
      if (poly.length < 3) break
    }
    fan(moving, poly)
  }
  if (!moving.length) return
  const body = new T.BufferGeometry(),
    door = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const n = attr.itemSize,
      arr = new Float32Array(points.length * n)
    for (let i = 0; i < pos.count; i++) for (let k = 0; k < n; k++) arr[i * n + k] = attr.getComponent(i, k)
    let tail = pos.count * n
    for (const [a, b, t] of cuts)
      for (let k = 0; k < n; k++) arr[tail++] = arr[a * n + k] * (1 - t) + arr[b * n + k] * t
    const buffer = new T.BufferAttribute(arr, n)
    body.setAttribute(name, buffer)
    door.setAttribute(name, buffer)
  }
  body.setIndex(fixed)
  door.setIndex(moving)
  return [body, door]
}

export function hinge(auto) {
  const u = auto.userData
  if (u.door) return u.door
  const id = u.spec?.meta.id
  const [front, back, top, edge] = {
    c60: [-0.44, 0.77, 0.98, 0.88],
    c67: [-0.43, 0.77, 1.2, 0.82],
    c64: [-0.42, 0.78, 1.105, 0.88],
    sting: [-0.58, 0.78, 1.14, 0.93],
  }[id] || [-0.65, 0.89, 1.2, 1]
  const planes = [
    (p) => -p.x - edge * 0.63,
    (p) => p.y - 0.265,
    (p) => top - p.y,
    (p) => p.z - front - Math.max(0, p.y - 0.82) * 1.04,
    (p) => back - p.z,
  ]
  const panel = new T.Group(),
    frame = new T.Group()
  panel.position.set(-edge, 0, front)
  const original = []
  auto.updateWorldMatrix(true, true)
  const inverse = auto.matrixWorld.clone().invert()
  const shell = u.near?.getObjectByName('NearBody') || auto.children[0]
  shell.traverse((o) => {
    if (!o.isMesh) return
    const matrix = inverse.clone().multiply(o.matrixWorld)
    const halves = split(o, matrix, planes)
    if (!halves) return
    original.push(o)
    for (const [i, geo] of halves.entries()) {
      if (!geo.index.count) continue
      const part = new T.Mesh(geo, o.material)
      part.applyMatrix4(matrix)
      if (i) part.position.sub(panel.position)
      part.castShadow = o.castShadow
      part.receiveShadow = o.receiveShadow
      ;(i ? panel : frame).add(part)
    }
  })
  // Some of the factory cars have a single-sided painted shell and no cabin.
  let lining
  if (!u.spec) {
    lining = new T.MeshStandardMaterial({ color: 0x25282d, roughness: 0.74 })
    const liner = new T.Mesh(new T.BoxGeometry(0.046, 0.53, back - front - 0.09), lining)
    liner.position.set(0.065, 0.565, (back - front) * 0.5)
    panel.add(liner)
    const pull = new T.Mesh(new T.BoxGeometry(0.086, 0.065, 0.5), lining)
    pull.position.set(0.12, 0.645, 0.75)
    panel.add(pull)
  }
  auto.add(frame, panel)
  u.door = {
    panel,
    dispose() {
      this.set(0)
      for (const group of [panel, frame]) {
        group.removeFromParent()
        for (const part of group.children) part.geometry.dispose()
      }
      lining?.dispose()
      u.door = null
    },
    set(open) {
      panel.rotation.y = -open * 1.04
      panel.visible = frame.visible = open > 0
      for (const o of original) o.visible = !panel.visible
    },
  }
  u.door.set(0)
  return u.door
}
