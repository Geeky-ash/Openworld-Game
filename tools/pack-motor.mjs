import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import sharp from 'sharp'
export async function packMotor(io, doc, path) {
  await MeshoptEncoder.ready
  io.registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
  for (const tex of doc.getRoot().listTextures()) {
    const main = doc
      .getRoot()
      .listMaterials()
      .some((m) => m.getBaseColorTexture() === tex && m.getName() === 'Trim_0')
    const limit = main ? 1024 : 512
    if (Math.max(...tex.getSize()) > limit) {
      tex.setImage(
        await sharp(tex.getImage()).resize(limit, limit, { fit: 'inside' }).webp({ quality: 85 }).toBuffer(),
      )
    }
  }
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
  await io.write(path, doc)
}
