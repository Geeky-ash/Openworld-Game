// Read the player's archives in memory. Keep only game-ready meshes and colour maps.
import { reduceScene } from './foliage.mjs'
import { NodeIO, Logger } from '@gltf-transform/core'
import { prune, dedup, textureCompress } from '@gltf-transform/functions'
import { unzipSync, strFromU8 } from 'fflate'
import { homedir } from 'node:os'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setLogger(new Logger(Logger.Verbosity.WARN))
for (const id of process.argv.slice(2)) {
  const file = id + '_2k.gltf'
  const resources = unzipSync(
    readFileSync((process.env.MODEL_DIR || homedir() + '/Downloads') + '/' + file + '.zip'),
  )
  const json = JSON.parse(strFromU8(resources[file]))

  const doc = await io.readJSON({ json, resources }),
    root = doc.getRoot()
  for (const node of root.listNodes()) {
    if (/_bullet|_magazine|service_pistol_\w+_b$/.test(node.getName())) node.dispose()
  }
  for (const m of root.listMaterials()) {
    m.setNormalTexture(null)
      .setMetallicRoughnessTexture(null)
      .setOcclusionTexture(null)
      .setMetallicFactor(0.08)
      .setRoughnessFactor(0.65)
    if (m.getName().endsWith('_glass')) m.setBaseColorFactor([0.08, 0.13, 0.16, 0.65])
  }
  if (!['service_pistol', 'bolt_action_rifle_7_62'].includes(id)) reduceScene(doc, id)
  await doc.transform(prune(), dedup())
  const size = ['covered_car', 'bolt_action_rifle_7_62'].includes(id) ? 1024 : 512
  await doc.transform(
    textureCompress({ encoder: sharp, resize: [size, size], targetFormat: 'webp', quality: 85 }),
  )
  const glb = await io.writeBinary(doc)
  console.log(
    id,
    glb.length,
    root.listNodes().map((n) => [n.getName(), n.getTranslation().map((x) => +x.toFixed(3))]),
  )
  await io.write('assets/' + id + '.glb', doc)
}
