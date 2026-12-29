import { NodeIO, Logger } from '@gltf-transform/core'
import { joinPrimitives, prune, simplifyPrimitive } from '@gltf-transform/functions'
import { MeshoptSimplifier as simplifier } from 'meshoptimizer'
import { mkdirSync, readdirSync, statSync } from 'node:fs'
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN))
await simplifier.ready
mkdirSync('build/people', { recursive: true })
for (const name of readdirSync('assets').filter((n) => /^(older-)?(wo)?man-.*\.glb$/.test(n))) {
  const path = 'assets/' + name,
    out = 'build/people/' + name
  if (
    statSync(out, { throwIfNoEntry: false })?.mtimeMs >
    Math.max(statSync(path).mtimeMs, statSync(new URL(import.meta.url)).mtimeMs)
  )
    continue
  const doc = await io.read(path),
    root = doc.getRoot()
  const body = root.listNodes().find((n) => n.getSkin())
  const mat = doc.createMaterial('Far').setRoughnessFactor(0.85)
  const parts = body
    .getMesh()
    .listPrimitives()
    .map((original) => {
      const part = original.clone()
      const color = part.getMaterial().getBaseColorFactor().slice(0, 3)
      part.setAttribute('TANGENT', null).setAttribute('TEXCOORD_0', null).setMaterial(mat)
      const pos = part.getAttribute('POSITION')
      const rgb = new Uint8Array(pos.getCount() * 3)
      for (let i = 0; i < rgb.length; i++) rgb[i] = Math.round(color[i % 3] * 255)
      part.setAttribute(
        'COLOR_0',
        doc.createAccessor().setBuffer(pos.getBuffer()).setType('VEC3').setArray(rgb).setNormalized(true),
      )
      return part
    })
  const far = joinPrimitives(parts)
  simplifyPrimitive(far, { simplifier, ratio: 0.095, error: 0.04 })
  body.setName('NearBody')
  const node = doc
    .createNode()
    .setMatrix(body.getMatrix())
    .setSkin(body.getSkin())
    .setName('FarBody')
    .setMesh(doc.createMesh('Reduced').addPrimitive(far))
  ;(body.getParentNode() || root.listScenes()[0]).addChild(node)
  await doc.transform(prune())
  console.log(name, far.getIndices().getCount() / 3)
  await io.write(out, doc)
}
