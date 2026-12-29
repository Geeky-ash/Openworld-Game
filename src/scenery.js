import { T, V, stamp, route, map, end, beginProp, barrier, collide, walls, abs } from './base'
import covered from '../assets/covered_car.glb'
import rocks from '../assets/rock_moss_set_01.glb'
import jacaranda from '../assets/jacaranda_tree.glb'
import pot from '../assets/potted_plant_04.glb'
import small from '../assets/tree_small_02.glb'
import shrub from '../assets/searsia_lucida.glb'

export async function scenery(loader) {
  const inventory = {}
  for (const [name, url] of Object.entries({ covered, rocks, jacaranda, pot, small, shrub })) {
    const { scene } = await loader.loadAsync(url)
    scene.updateMatrixWorld()
    const parts = []
    scene.traverse((o) => {
      if (!o.isMesh) return
      const geo = o.geometry.applyMatrix4(o.matrixWorld)
      geo.computeBoundingBox()
      o.material.roughness = 0.88
      o.material.metalness = 0.02
      o.material.userData.scenery = name
      parts.push({ geo, mat: o.material })
    })
    inventory[name] = parts
  }
  // Static transforms are baked once. The same meshes are instanced and culled by block.
  function put(name, s, d, y, size, turn = 0, index) {
    const point = route(s, d, y)
    const range = { covered: 140, jacaranda: 185, small: 122, rocks: 82, pot: 65, shrub: 72 }[name]
    const parts = inventory[name]
    for (const { geo, mat } of index == null ? parts : [parts[index % parts.length]])
      stamp(
        geo,
        mat,
        point,
        V(size, size, size),
        0xffffff,
        point.h + turn,
        range,
        name !== 'rocks' && name !== 'shrub',
      )
    return point
  }
  const blocked = (s, d, r) => map.joins.some((j) => abs(j - s) < 9) || collide(route(s, d), r, walls)
  for (let center = 112; center < end - 30; center += 248) {
    for (let s = center; s < center + 25; s += 3) {
      if (s > 1591 && s < 1610) continue // Leave the garage entrance clear.
      if ([-1.55, 0, 1.55].some((x) => blocked(s + x, 14.12, 1.24))) continue
      const cover = beginProp('covered')
      put('covered', s, 14.12, 0.105, 1)
      for (const x of [-1.34, 0, 1.34]) {
        const p = route(s + x, 14.12)
        barrier(p.x, p.z, 0.96, cover)
      }
      break
    }
  }
  for (let i = 0, s = 63; s < end - 10; s += 88, i++) {
    const tree = i % 3 === 2 ? 'jacaranda' : 'small'
    if (!blocked(s, 15.45, 2.15)) {
      beginProp('tree')
      const p = put(tree, s, 15.45, 0.082, tree === 'jacaranda' ? 0.59 : 1.19, 2.4 * i)
      barrier(p.x, p.z, tree === 'jacaranda' ? 0.5 : 0.24)
    }
    if (!blocked(s + 7, 13.74, 1)) {
      for (const a of [0, 1.25]) put('shrub', s + 7 + a, 13.74, 0.09, 1.08, a + i)
    }
  }
  for (let s = 41; s < end - 8; s += 82) {
    if (blocked(s, -13.68, 0.85)) continue
    beginProp('pot')
    const p = put('pot', s, -13.68, 0.16, 4.2)
    barrier(p.x, p.z, 0.33)
  }
  for (let i = 0, s = 26; s < 2900; s += 21, i++) put('rocks', s, -25.9, -0.48, 1.34, i * 2.4, i)
}
