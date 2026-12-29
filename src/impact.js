import { T, V, clamp, scene, mesh, paint, flat } from './base'

// Deform only the hit instance. Traffic and parked cars share geometry until
// their first impact, and the original buffers are kept intact for repairs.
export function repair(vehicle) {
  const u = vehicle.userData
  if (!u.dents) return
  for (const [m, original] of u.dents) {
    m.geometry.dispose()
    m.geometry = original
  }
  u.door?.dispose()
  for (const [part, position] of u.trim) part.position.copy(position)
  u.trim = null
  u.dents = null
  u.damage = 0
  u.hitTime = undefined
  u.kick = 0
}

function dent(vehicle, point, inward, amount) {
  const u = vehicle.userData
  vehicle.updateWorldMatrix(true, true)
  const origin = vehicle.worldToLocal(point.clone())
  const into = inward.clone().applyQuaternion(vehicle.quaternion.clone().invert()).normalize()
  const bike = u.spec?.bike
  const radius = bike ? 0.56 : 1.04
  const center = V(clamp(origin.x, -0.89, 0.89), bike ? 0.58 : 0.55, clamp(origin.z, -2.18, 2.18))
  const inverse = vehicle.matrixWorld.clone().invert()
  const shell = u.near?.getObjectByName('NearBody') || vehicle.children[0]
  // Move separate lights, plates and bumper trim with the crumple zone.
  const trim = u.near ? [...u.near.children, ...u.headlights.children] : vehicle.children
  for (const part of trim) {
    if (!part.isMesh || part === shell || part.position.y < 0.15) continue
    const home = u.trim.get(part) || part.position
    const weight = 1 - home.distanceToSquared(center) / (radius * radius)
    if (weight <= 0) continue
    if (!u.trim.has(part)) u.trim.set(part, home.clone())
    part.position.addScaledVector(into, amount * weight * weight * (bike ? 0.12 : 0.3))
    const delta = part.position
      .clone()
      .sub(u.trim.get(part))
      .clampLength(0, bike ? 0.18 : 0.42)
    part.position.copy(u.trim.get(part)).add(delta)
  }
  const pointLocal = V(),
    base = V()
  shell.traverse((m) => {
    if (!m.isMesh) return
    const toCar = inverse.clone().multiply(m.matrixWorld)
    const back = toCar.clone().invert()
    const original = u.dents.get(m) || m.geometry
    const src = original.attributes.position
    let dest = u.dents.has(m) ? m.geometry.attributes.position : null
    let changed = false
    for (let i = 0; i < src.count; i++) {
      base.fromBufferAttribute(src, i).applyMatrix4(toCar)
      const weight = 1 - base.distanceToSquared(center) / (radius * radius)
      if (weight <= 0 || base.y < 0.15) continue
      if (!dest) {
        u.dents.set(m, original)
        m.geometry = original.clone()
        dest = new T.Float32BufferAttribute(new Float32Array(src.count * 3), 3)
        for (let k = 0; k < src.count; k++) dest.setXYZ(k, src.getX(k), src.getY(k), src.getZ(k))
        m.geometry.setAttribute('position', dest)
        m.geometry.deleteAttribute('normal')
      }
      pointLocal.fromBufferAttribute(dest, i).applyMatrix4(toCar)
      const fold = Math.sin(base.x * 17 + base.z * 15 + base.y * 12)
      const push = weight * weight * amount * (bike ? 0.14 : 0.34)
      pointLocal.addScaledVector(into, push * (0.87 + 0.13 * fold))
      pointLocal.y += push * (0.16 + 0.17 * fold)
      const limit = bike ? 0.19 : 0.44
      if (pointLocal.distanceToSquared(base) > limit * limit) pointLocal.sub(base).setLength(limit).add(base)
      pointLocal.applyMatrix4(back)
      dest.setXYZ(i, pointLocal.x, pointLocal.y, pointLocal.z)
      changed = true
    }
    if (changed) {
      dest.needsUpdate = true
      m.geometry.computeVertexNormals()
      m.geometry.computeBoundingSphere()
    }
  })
}

export function damageVehicle(vehicle, time, speed, point, inward) {
  const u = vehicle.userData
  if (speed <= 5 || time - u.hitTime < 0.85) return
  const strength = clamp((speed - 4) / 30, 0.1, 1)
  u.hitTime = time
  u.damage = Math.min(100, (u.damage || 0) + Math.ceil(strength * 29))
  u.door?.dispose()
  u.trim ??= new Map()
  u.dents ??= new Map()
  u.kick = strength
  u.side = inward.clone().applyQuaternion(vehicle.quaternion.clone().invert()).x
  dent(vehicle, point, inward, strength)
}

export function recoil(vehicle, time) {
  const u = vehicle.userData
  if (!u.kick) return
  const t = time - u.hitTime
  const bounce = Math.sin(t * 17) * Math.exp(-t * 5) * u.kick
  vehicle.rotation.x += bounce * 0.105
  vehicle.rotation.z -= bounce * u.side * 0.18
  if (t > 0.85) u.kick = 0
}

let cracks
const scars = []
function markWall(point, direction) {
  if (!cracks) {
    const map = paint(256, 256, (c) => {
      const grad = c.createRadialGradient(128, 128, 3, 128, 128, 89)
      grad.addColorStop(0, '#191714cd')
      grad.addColorStop(1, '#201c1600')
      c.fillStyle = grad
      c.fillRect(0, 0, 256, 256)
      for (let j = 0; j < 13; j++) {
        const angle = j * 2.4
        let x = 128,
          y = 128
        for (let k = 0; k < 6; k++) {
          const a = angle + Math.sin(j * 21 + k * 17) * 0.63
          c.beginPath()
          c.moveTo(x, y)
          x += Math.cos(a) * (12 + (j % 8))
          y += Math.sin(a) * (12 + (j % 8))
          c.lineTo(x, y)
          c.strokeStyle = '#302b25ce'
          c.lineWidth = (6 - k) * 0.53
          c.stroke()
        }
      }
    })
    cracks = flat(0xffffff, {
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  }
  const scar = scars.length >= 20 ? scars.shift() : mesh(new T.PlaneGeometry(1.35, 1.05), cracks, scene)
  scar.position.copy(point).addScaledVector(direction, 0.045)
  scar.quaternion.setFromUnitVectors(V(0, 0, 1), direction)
  scars.push(scar)
}

// Keep roadside props in their original batches. Update only the affected
// instance transforms during the short settling animation.
const moving = new Set()
export function damageScenery(hit, point, normal, speed) {
  if (!hit || speed < 7) return
  const obj = hit.object
  if (!obj) {
    if (hit.pts) markWall(point, normal)
    return
  }
  if (obj.bent) return
  obj.bent = true
  const kind = obj.kind
  const light = kind === 'pot' || kind === 'bench'
  obj.down = light || (kind === 'lamp' && speed > 16)
  const axis = V(-normal.z, 0, normal.x)
  const pivot = V(hit.x, point.y - 0.55, hit.z)
  const angle = kind === 'covered' ? 0 : obj.down ? 1.48 : kind === 'lamp' ? 0.55 : 0.24
  const displacement = light ? 1.12 : kind === 'covered' ? 0.26 : 0
  for (const part of obj.parts) {
    part.original = new T.Matrix4()
    if (kind === 'lamp' && part.batch.material.blending === T.AdditiveBlending) {
      part.original.makeTranslation(0, -8000, 0)
      continue
    }
    part.batch.getMatrixAt(part.index, part.original)
    const color = new T.Color()
    part.batch.getColorAt(part.index, color)
    part.batch.setColorAt(part.index, color.multiplyScalar(kind === 'covered' ? 0.47 : 0.66))
    part.batch.instanceColor.needsUpdate = true
  }
  moving.add({ obj, angle, displacement, normal, axis, pivot, age: 0 })
}
export function updateSceneryDamage(dt) {
  for (const a of moving) {
    a.age += dt
    const t = Math.min(1, a.age / (a.obj.kind === 'lamp' ? 0.82 : 0.44))
    const f = t * t * (3 - 2 * t)
    const m = new T.Matrix4().makeRotationAxis(a.axis, a.angle * f)
    const origin = a.pivot.clone().applyMatrix4(m)
    const offset = a.pivot
      .clone()
      .sub(origin)
      .addScaledVector(a.normal, -a.displacement * f)
    if (a.obj.down && a.obj.kind !== 'lamp') offset.y += 0.32 * f
    m.setPosition(offset)
    const temp = new T.Matrix4()
    for (const { batch, index, original } of a.obj.parts) {
      batch.setMatrixAt(index, temp.multiplyMatrices(m, original))
      batch.instanceMatrix.needsUpdate = true
    }
    if (t === 1) moving.delete(a)
  }
}
