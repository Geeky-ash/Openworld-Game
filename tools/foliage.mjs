import { MeshoptSimplifier as reduce } from 'meshoptimizer'
import { simplifyPrimitive } from '@gltf-transform/functions'
import { Vector3 } from 'three'
await reduce.ready

// For dense leaf meshes keep a spatial sample of the source triangles.
// Enlarge the retained leaves in their own planes to preserve canopy coverage.
function canopy(doc, p, count, radius) {
  const indices = p.getIndices().getArray(),
    pos = p.getAttribute('POSITION').getArray()
  const uv = p.getAttribute('TEXCOORD_0').getArray()
  const xyz = [],
    normal = [],
    coords = [],
    order = []
  const v = [new Vector3(), new Vector3(), new Vector3()]
  for (let i = 0; i < count; i++) {
    const first = Math.floor((((i + 0.5) / count) * indices.length) / 3) * 3
    const center = new Vector3()
    for (let j = 0; j < 3; j++) center.add(v[j].fromArray(pos, 3 * indices[first + j]))
    center.divideScalar(3)
    const n = new Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])).normalize()
    for (let j = 0; j < 3; j++) {
      const id = indices[first + j]
      const point = v[j]
        .sub(center)
        .normalize()
        .multiplyScalar(radius * (0.85 + 0.25 * Math.sin(i)))
        .add(center)
      xyz.push(...point.toArray())
      normal.push(...n.toArray())
      coords.push(uv[id * 2], uv[id * 2 + 1])
      order.push(order.length)
    }
  }
  const attr = (type, data) =>
    doc.createAccessor().setType(type).setBuffer(p.getIndices().getBuffer()).setArray(data)
  for (const k of p.listSemantics()) p.setAttribute(k, null)
  p.setIndices(attr('SCALAR', new Uint16Array(order)))
  p.setAttribute('POSITION', attr('VEC3', new Float32Array(xyz)))
    .setAttribute('NORMAL', attr('VEC3', new Float32Array(normal)))
    .setAttribute('TEXCOORD_0', attr('VEC2', new Float32Array(coords)))
}
export function reduceScene(doc, id) {
  const root = doc.getRoot()
  const jac = id === 'jacaranda_tree'
  for (const node of root.listNodes()) {
    if (id === 'searsia_lucida' && !node.getName().includes('_e_')) {
      node.dispose()
      continue
    }
    if (id === 'searsia_lucida' || id === 'rock_moss_set_01') node.setTranslation([0, 0, 0])
    for (const p of node.getMesh().listPrimitives()) {
      const m = p.getMaterial(),
        name = m.getName()
      m.setAlphaMode('OPAQUE').setDoubleSided(true)
      p.setAttribute('COLOR_0', null).setAttribute('TEXCOORD_1', null)
      if (name.endsWith('_leaves') && id !== 'searsia_lucida') {
        canopy(doc, p, jac ? 9100 : 5400, jac ? 0.48 : 0.102)
      } else if (name.endsWith('_branches') || (jac && name.endsWith('_trunk'))) {
        const a = p.getIndices(),
          v = p.getAttribute('POSITION').getArray()
        const [out] = reduce.simplifySloppy(
          new Uint32Array(a.getArray()),
          v,
          3,
          null,
          (jac ? 5100 : 1800) * 3,
          0.025,
        )
        a.setArray(out)
        simplifyPrimitive(p, { simplifier: reduce, ratio: 0.98, error: 0.002 })
      } else {
        const limit =
          id === 'rock_moss_set_01'
            ? 520
            : id === 'covered_car'
              ? 1500
              : id === 'searsia_lucida'
                ? 1000
                : jac
                  ? 3700
                  : 1150
        simplifyPrimitive(p, {
          simplifier: reduce,
          ratio: Math.min(1, (limit * 3) / p.getIndices().getCount()),
          error: 0.065,
        })
      }
      console.log(
        name,
        p.getIndices().getCount() / 3,
        'triangles',
        p.getAttribute('POSITION').getCount(),
        'vertices',
      )
    }
  }
}
