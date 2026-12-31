// Raw Blender GLBs -> KTX2 textures + Meshopt geometry in public/models.
//   node scripts/optimize-assets.mjs [name...]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, prune, weld, quantize, reorder } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync, copyFileSync, rmSync } from 'node:fs'

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const cli = (...a) => execFileSync('npx', ['gltf-transform', ...a], { stdio: 'pipe' })
const only = process.argv.slice(2)
for (const tier of ['desktop', 'mobile', 'low']) {
  mkdirSync(`public/models/${tier}`, { recursive: true })
  for (const file of readdirSync(`assets-source/export-raw/${tier}`)) {
    const name = file.replace('.glb', '')
    if (only.length && !only.includes(name)) continue
    const src = `assets-source/export-raw/${tier}/${file}`
    const out = `public/models/${tier}/${file}`
    let input = src
    if (name === 'molar' && existsSync('/usr/bin/ktx')) {
      cli('uastc', src, '/tmp/a.glb', '--slots', 'normalTexture', '--level', '2', '--rdo', '--rdo-lambda', '1.5', '--zstd', '18')
      cli('etc1s', '/tmp/a.glb', '/tmp/b.glb', '--quality', '200')
      input = '/tmp/b.glb'
    }
    const doc = await io.read(input)
    await doc.transform(dedup(), weld(), prune({ keepLeaves: true }))
    // The chair articulates around authored pivots, so its node transforms are left untouched.
    if (name !== 'chair') await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8 }))
    await doc.transform(reorder({ encoder: MeshoptEncoder }))
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER })
    await io.write(out, doc)
    console.log(`${tier}/${name}: ${(statSync(src).size / 1024).toFixed(0)} KB -> ${(statSync(out).size / 1024).toFixed(0)} KB`)
  }
}
