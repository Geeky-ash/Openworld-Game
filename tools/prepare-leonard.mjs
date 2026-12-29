// Offline only. Bake one skin and in-place clips. Do not modify the source FBXs.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import * as T from 'three'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

const images = []
globalThis.window = {
  URL: {
    createObjectURL(blob) {
      images.push(blob)
      return 'blob:' + images.length
    },
  },
}
T.TextureLoader.prototype.load = function (id) {
  const t = new T.Texture()
  t.userData.id = +id.slice(5) - 1
  return t
}
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const names = [
  'Breathing Idle',
  'Walking',
  'Running',
  'Running Backward',
  'Running Right Turn',
  'Injured Run',
  'Crouching Idle',
  'Crouched Walking',
  'Jumping',
  'Big Jump',
  'Jumping Down',
  'Crouch To Standing With Rifle',
  'Crouch To Prone',
  'Crouch Death',
  'Crouched Run',
  'Idle Crouching Aiming',
  'Rifle Crouch Walk',
  'Walk Crouching Backward',
  'Walk Crouching Left',
]
let model, bodyImage, hairImage, normalImage
const clips = []
for (const name of names) {
  const b = fs.readFileSync('public/models/character/' + name + '.fbx')
  const fbx = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
  const skinned = []
  fbx.traverse((o) => {
    if (o.isSkinnedMesh) skinned.push(o)
  })
  const clip = fbx.animations[0]
  clip.name = name
  if (skinned.length) {
    assert(!model, 'More than one skin')
    model = fbx
    // FBXLoader builds coincident helper bones when several meshes use the same joint.
    // Give only the outer, animated joint the original name, keeping all bind matrices intact.
    const seen = new Set()
    model.traverse((n) => {
      if (!n.isBone) return
      const key = n.name.replace(/^mixamorig\d*/, '')
      n.name = seen.has(key) ? key + '_bind_' + n.id : key
      seen.add(key)
    })
    const body = new T.MeshStandardMaterial({ name: 'LeonardBody', roughness: 0.86 })
    const hair = new T.MeshStandardMaterial({
      name: 'LeonardHair',
      side: T.DoubleSide,
      alphaTest: 0.32,
      roughness: 0.8,
    })
    for (const m of skinned) {
      if (m.material.name === 'Ch31_hair') {
        hairImage = images[m.material.map.userData.id]
        m.material = hair
      } else {
        bodyImage = images[m.material.map.userData.id]
        normalImage = images[m.material.normalMap.userData.id]
        m.material = body
      }
      m.geometry = mergeVertices(m.geometry, 1e-5)
      m.normalizeSkinWeights()
    }
  }
  assert(model)
  for (const t of clip.tracks) {
    t.name = t.name.replace(/^mixamorig\d*/, '')
    assert(model.getObjectByName(t.name.split('.')[0]), t.name)
    if (t.name.endsWith('.position')) {
      assert.equal(t.name, 'Hips.position')
      for (let i = 0; i < t.values.length; i += 3) t.values[i] = t.values[i + 2] = 0
    }
  }
  clips.push(clip.optimize())
  console.log(name, skinned.length, 'meshes', clip.duration.toFixed(2), 's')
}
model.updateMatrixWorld(true)
const raw = Buffer.from(
  await new GLTFExporter().parseAsync(model, { binary: true, animations: clips, onlyVisible: false }),
)
const end = 20 + raw.readUInt32LE(12),
  doc = JSON.parse(raw.subarray(20, end).toString())
const chunks = [raw.subarray(end + 8)]
const pad = (buf, value = 0) => Buffer.concat([buf, Buffer.alloc((4 - (buf.length % 4)) % 4, value)])
doc.textures = []
doc.images = []
async function texture(blob, size, alpha = false) {
  const data = execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-i',
      'pipe:0',
      '-vf',
      'vflip,scale=' + size + ':' + size + ':flags=lanczos',
      '-frames:v',
      '1',
      '-c:v',
      alpha ? 'png' : 'mjpeg',
      '-pix_fmt',
      alpha ? 'rgba' : 'yuvj444p',
      '-q:v',
      '3',
      '-f',
      'image2pipe',
      'pipe:1',
    ],
    { input: Buffer.from(await blob.arrayBuffer()), maxBuffer: 10 * 1024 * 1024 },
  )
  const view =
    doc.bufferViews.push({
      buffer: 0,
      byteOffset: chunks.reduce((s, x) => s + x.length, 0),
      byteLength: data.length,
    }) - 1
  chunks.push(pad(data))
  const source = doc.images.push({ bufferView: view, mimeType: alpha ? 'image/png' : 'image/jpeg' }) - 1
  return { index: doc.textures.push({ source }) - 1 }
}
const body = doc.materials.find((m) => m.name === 'LeonardBody')
body.pbrMetallicRoughness ??= {}
body.pbrMetallicRoughness.baseColorTexture = await texture(bodyImage, 2048)
body.normalTexture = { ...(await texture(normalImage, 1024)), scale: 0.65 }
const hair = doc.materials.find((m) => m.name === 'LeonardHair')
hair.pbrMetallicRoughness ??= {}
hair.pbrMetallicRoughness.baseColorTexture = await texture(hairImage, 1024, true)
const bin = Buffer.concat(chunks)
doc.buffers[0].byteLength = bin.length
const json = pad(Buffer.from(JSON.stringify(doc)), 32)
const header = Buffer.from(raw.subarray(0, 20)),
  binHeader = Buffer.from(raw.subarray(end, end + 8))
header.writeUInt32LE(28 + bin.length + json.length, 8)
header.writeUInt32LE(json.length, 12)
binHeader.writeUInt32LE(bin.length, 0)
fs.writeFileSync('assets/leonard.glb', Buffer.concat([header, json, binHeader, bin]))
