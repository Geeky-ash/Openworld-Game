// Offline conversion. Archives are opened read-only and never extracted as executable files.
import { packMotor } from './pack-motor.mjs'
import { Document, NodeIO, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { MeshoptSimplifier as simplify } from 'meshoptimizer'
import { unzipSync, strFromU8 } from 'fflate'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import sharp from 'sharp'
import { Vector3, Matrix4, Matrix3, Box3, Color } from 'three'
import assert from 'node:assert/strict'

const specs = {
  c60: ['1960_chevrolet_corvette_c1', 4.58, 180, 0x25a7b7],
  c64: ['1964_chevrolet_corvette_sting_ray', 4.68, 0, 0x36598d],
  sting: ['corvette_stingray', 4.5, 180, 0xffad13],
  taxi: ['canyon_75_taxi_-_low_poly_model', 4.88, 90, 0],
  bike: ['harley_davidson_sportster_1200_custom__3d', 2.24, 180, 0],
  c67: ['1967_chevrolet_corvette_sting_ray_427', 4.45, 180, 0xba2220],
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setLogger(new Logger(Logger.Verbosity.WARN))
await simplify.ready
sharp.cache(false)
sharp.concurrency(1)
mkdirSync('assets/motors', { recursive: true })
for (const id of process.argv.slice(2)) await convert(id)
async function convert(id) {
  const [file, length, degrees, paint] = specs[id]
  const resources = unzipSync(
    readFileSync((process.env.MODEL_DIR || homedir() + '/Downloads') + '/' + file + '.zip'),
  )
  const json = JSON.parse(strFromU8(resources['scene.gltf']))
  const doc = await io.readJSON({ json, resources }),
    root = doc.getRoot()
  const parts = [],
    box = new Box3(),
    v = new Vector3()
  const axis = new Matrix4().makeRotationY((degrees * Math.PI) / 180)
  for (const node of root.listNodes()) {
    if (!node.getMesh()) continue
    const matrix = axis.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix()))
    const normal = new Matrix3().getNormalMatrix(matrix)
    for (const p of node.getMesh().listPrimitives()) {
      const m = p.getMaterial(),
        name = node.getName().toLowerCase()
      const pos = new Float32Array(p.getAttribute('POSITION').getArray()),
        nor = new Float32Array(p.getAttribute('NORMAL').getArray())
      const bounds = new Box3()
      for (let i = 0; i < pos.length; i += 3) {
        v.fromArray(pos, i).applyMatrix4(matrix).toArray(pos, i)
        bounds.expandByPoint(v)
        v.fromArray(nor, i).applyNormalMatrix(normal).toArray(nor, i)
      }
      const idx = new Uint32Array(p.getIndices().getArray())
      if (matrix.determinant() < 0)
        for (let i = 0; i < idx.length; i += 3) {
          let a = idx[i]
          idx[i] = idx[i + 1]
          idx[i + 1] = a
        }
      const mat = m.getName().toLowerCase()
      if (mat === 'm_floor' || mat === 'shadow') continue
      const wheel =
        id === 'c64'
          ? ['wheel', 'tire'].includes(mat)
          : id === 'sting'
            ? +name.split('_')[1] >= 195
            : id === 'taxi'
              ? name.includes('wheelstock')
              : id === 'bike'
                ? node.getParentNode().getName().includes('Wheel')
                : /wheel_wheel|rotor[lr][fr]|caliper[lr][fr]/.test(name)
      const group = wheel ? 'wheel' : 'shell'
      box.union(bounds)
      parts.push({ pos, nor, uv: p.getAttribute('TEXCOORD_0')?.getArray(), idx, mat, group, m, bounds, name })
    }
  }
  const scale = length / (box.max.z - box.min.z),
    origin = box.getCenter(new Vector3())
  origin.y = box.min.y
  const out = new Document(),
    buffer = out.createBuffer(),
    scene = out.createScene()
  out.getRoot().setDefaultScene(scene)
  const attrs = (type, array, norm = false) =>
    out.createAccessor().setBuffer(buffer).setType(type).setArray(array).setNormalized(norm)
  const buckets = new Map(),
    tex = new Map()
  for (const part of parts) {
    const { pos, bounds, mat, name, m, idx } = part
    const center = bounds.getCenter(new Vector3())
    const key =
      part.group === 'wheel'
        ? (center.z < origin.z ? 'Front' : 'Back') +
          (id === 'bike' ? 'Center' : center.x < origin.x ? 'L' : 'R')
        : 'Body'
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(part)
    for (let i = 0; i < pos.length; i += 3)
      v.fromArray(pos, i).sub(origin).multiplyScalar(scale).toArray(pos, i)
    const glass = /^(glass|window|tintedglass|glass.001)$/.test(mat) || mat.includes('transperent')
    const metal = /chrome|mirror|rim|metal/.test(mat)
    const body = (/^body(_2)?$/.test(mat) && id !== 'c64') || (id === 'sting' && mat === 'material')
    const color = body
      ? new Color(paint)
      : glass
        ? new Color(0x456681)
        : metal
          ? new Color(0xcad2d8)
          : new Color().fromArray(m.getBaseColorFactor())
    const source = part.uv && !glass && !body && !metal ? m.getBaseColorTexture() : null
    if (source && !tex.has(source)) {
      const img = sharp(source.getImage()).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
      const { data, info } = await img.clone().ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      const texture = out
        .createTexture()
        .setImage(await img.webp({ quality: 84 }).toBuffer())
        .setMimeType('image/webp')
      out.createExtension(EXTTextureWebP).setRequired(true)
      tex.set(source, { data, info, texture })
    }
    part.tex = tex.get(source)
    part.color = color
    part.kind = glass ? 'Glass' : body ? 'Paint' : metal ? 'Chrome' : 'Trim'
  }
  const materials = new Map()
  let total = 0,
    farTotal = 0
  const wheels = {}
  for (const [group, list] of buckets) {
    const pivot = new Vector3()
    if (group !== 'Body') {
      const bb = new Box3()
      for (const p of list) bb.union(p.bounds)
      bb.getCenter(pivot).sub(origin).multiplyScalar(scale)
      wheels[group] = [...pivot.toArray(), ((bb.max.y - bb.min.y) * scale) / 2]
      for (const { pos } of list)
        for (let i = 0; i < pos.length; i += 3) v.fromArray(pos, i).sub(pivot).toArray(pos, i)
    }
    for (const far of [false, true]) {
      const batches = new Map()
      for (const a of list) {
        const { pos, nor, idx, uv, kind, tex, color } = a
        const tag = far
          ? 'Far'
          : kind +
            (tex ? tex.texture.getName() + '_' + out.getRoot().listTextures().indexOf(tex.texture) : '')
        if (!batches.has(tag))
          batches.set(tag, { pos: [], nor: [], rgb: [], uv: [], idx: [], kind, tex: far ? null : tex })
        const b = batches.get(tag)
        let selected = idx
        const ratio = far
          ? { c64: 0.006, sting: 0.007, bike: 0.006, taxi: 0.14 }[id] || 0.022
          : { c64: 0.058, sting: 0.084, bike: 0.083, taxi: 0.95 }[id] || 0.284
        const target = Math.max(12, Math.floor((idx.length * ratio) / 3) * 3)
        if (idx.length > target) {
          selected = simplify.simplify(idx, pos, 3, target, far ? 0.12 : 0.022, ['Permissive', 'Prune'])[0]
          if (selected.length > target * 1.3 || !selected.length) {
            const reduced = simplify.simplifySloppy(idx, pos, 3, null, target, 0.1)[0]
            if (reduced.length) selected = reduced
            else if (idx.length > 300 && far) continue
          }
        }
        const remap = new Map()
        for (const i of selected) {
          if (!remap.has(i)) {
            remap.set(i, b.pos.length / 3)
            for (let k = 0; k < 3; k++) {
              b.pos.push(pos[3 * i + k])
              b.nor.push(Math.round(nor[3 * i + k] * 32767))
            }
            const c = color.clone()
            if (tex) {
              const u = uv[2 * i],
                w = uv[2 * i + 1]
              if (far) {
                const { width, height } = tex.info
                const j =
                  4 *
                  (Math.floor((u - Math.floor(u)) * width) + width * Math.floor((w - Math.floor(w)) * height))
                c.multiply(
                  new Color().setRGB(tex.data[j] / 255, tex.data[j + 1] / 255, tex.data[j + 2] / 255, 'srgb'),
                )
              } else b.uv.push(u, w)
            }
            for (const value of c.toArray()) b.rgb.push(Math.round(Math.min(1, value) * 255))
          }
          b.idx.push(remap.get(i))
        }
      }
      if (!batches.size) continue
      const mesh = out.createMesh()
      for (const [tag, b] of batches) {
        if (!b.idx.length) continue
        if (!materials.has(tag)) {
          const m = out
            .createMaterial(tag)
            .setDoubleSided(true)
            .setMetallicFactor(b.kind === 'Chrome' ? 0.38 : 0.08)
            .setRoughnessFactor(b.kind === 'Paint' ? 0.25 : 0.52)
          if (!far && b.kind === 'Glass') m.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, 0.54])
          if (b.tex) m.setBaseColorTexture(b.tex.texture)
          materials.set(tag, m)
        }
        const prim = out.createPrimitive().setMaterial(materials.get(tag))
        prim.setAttribute('POSITION', attrs('VEC3', new Float32Array(b.pos)))
        prim.setAttribute('NORMAL', attrs('VEC3', new Int16Array(b.nor), true))
        prim.setAttribute('COLOR_0', attrs('VEC3', new Uint8Array(b.rgb), true))
        if (b.tex) prim.setAttribute('TEXCOORD_0', attrs('VEC2', new Float32Array(b.uv)))
        prim.setIndices(
          attrs('SCALAR', b.pos.length / 3 > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx)),
        )
        mesh.addPrimitive(prim)
        if (far) farTotal += b.idx.length / 3
        else total += b.idx.length / 3
      }
      scene.addChild(
        out
          .createNode((far ? 'Far' : 'Near') + group)
          .setMesh(mesh)
          .setTranslation(pivot.toArray()),
      )
    }
  }
  const info = { id, length, size: box.getSize(v).multiplyScalar(scale).toArray(), total, farTotal, wheels }
  console.log(info)
  assert(total < 60000 && farTotal < total)
  const path = 'assets/motors/' + id
  await packMotor(io, out, path + '.glb')
  writeFileSync(path + '.json', JSON.stringify(info))
  writeFileSync(path + '-license.txt', resources['license.txt'])
}
