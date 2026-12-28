/** Keep packed textures, compress only complete vertex and triangle views, validate both directions. */
import {readFile, writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {MeshoptEncoder as encoder, MeshoptDecoder as decoder} from 'meshoptimizer'
import validator from 'gltf-validator'

const [input, output] = process.argv.slice(2)
if (!input || !output?.endsWith('.glb')) throw Error('Usage: node pack.mjs source.glb destination.glb')
const sha = buffer => createHash('sha256').update(buffer).digest('hex')
const src = await readFile(input)
const u32 = (...values) => Buffer.from(new Uint32Array(values).buffer)
const pad = (n, value=0) => Buffer.alloc((4-n%4)%4, value)
const end = 20+src.readUInt32LE(12)
assert.ok(src.subarray(0,12).equals(u32(0x46546c67, 2, src.length)))
assert.equal(src.readUInt32LE(end+4), 0x004e4942)
const doc = JSON.parse(src.subarray(20, end))
const binary = src.subarray(end+8)
assert.equal(doc.buffers.length, 1)
assert.equal(binary.length, doc.buffers[0].byteLength)
assert.ok(!doc.buffers[0].uri && !doc.images?.some(i => i.uri))
assert.equal(doc.cameras.length, 1)
assert.equal(doc.asset.extras.axis, 'X Z -Y')
const result = await validator.validateBytes(new Uint8Array(src), {maxIssues:0})
assert.equal(result.issues.numErrors, 0, JSON.stringify(result.issues))
assert.equal(result.issues.truncated, false)

// This validator predates EXT_mesh_gpu_instancing. Check the TRS accessors
// ourselves, including all plants and unit quaternions, before compression.
let plants = 0
for (const node of doc.nodes) {
  const instance = node.extensions?.EXT_mesh_gpu_instancing
  if (!instance) continue
  assert.ok(doc.extensionsRequired.includes('EXT_mesh_gpu_instancing'))
  const count = doc.accessors[instance.attributes.TRANSLATION].count
  assert.ok(count>0)
  for (const key of ['TRANSLATION','ROTATION','SCALE']) {
    const a = doc.accessors[instance.attributes[key]]
    const values = key==='ROTATION' ? 4 : 3
    assert.equal(a.type,'VEC'+values)
    assert.equal(a.componentType,5126)
    assert.equal(a.count,count)
    const view = doc.bufferViews[a.bufferView]
    assert.equal(view.byteLength,count*values*4)
    const data = new Float32Array(binary.buffer,binary.byteOffset+view.byteOffset,count*values)
    assert.ok(data.every(Number.isFinite))
    if (key==='SCALE') assert.ok(data.every(v=>v>0))
    if (key==='ROTATION') for (let i=0;i<data.length;i+=4)
      assert.ok(Math.abs(1-Math.hypot(...data.subarray(i,i+4)))<1e-5)
  }
  plants+=count
}
assert.equal(plants,doc.scenes[0].extras.foliage?.plants ?? 0)

await Promise.all([encoder.ready, decoder.ready])
const ext = 'KHR_meshopt_compression'
const data = []
let countBytes = 0, checked = 0
function append(bytes) {
  const offset = countBytes, rest = pad(bytes.length)
  data.push(bytes, rest)
  countBytes += bytes.length + rest.length
  return offset
}
const lookup = new Map(doc.accessors.map(a => [a.bufferView, a]))
assert.equal(lookup.size, doc.accessors.length)
for (const [id, view] of doc.bufferViews.entries()) {
  const bytes = binary.subarray(view.byteOffset, view.byteOffset+view.byteLength)
  const accessor = lookup.get(id)
  if (!accessor) {
    assert.ok(doc.images.some(i => i.bufferView === id))
    view.byteOffset = append(bytes)
    continue
  }
  const count = accessor.count
  const stride = view.byteLength / count
  assert.ok(Number.isInteger(stride))
  const indexed = view.target === 34963
  const mode = indexed ? 'TRIANGLES' : 'ATTRIBUTES'
  const compressed = encoder.encodeGltfBuffer(bytes, count, stride, mode, 1)
  const decoded = new Uint8Array(bytes.length)
  decoder.decodeGltfBuffer(decoded, count, stride, compressed, mode)
  if (!indexed) {
    assert.ok(bytes.equals(decoded), 'Attribute changed')
  } else {
    // Meshoptimizer can cyclically rotate a triangle without changing its winding.
    const Index = stride === 2 ? Uint16Array : Uint32Array
    const a = new Index(bytes.buffer, bytes.byteOffset, count), b = new Index(decoded.buffer)
    for (let i=0; i<count; i+=3) {
      const start = a[i] === b[i] ? 0 : a[i] === b[i+1] ? 1 : 2
      for (let k=0; k<3; k++) assert.equal(a[i+k], b[i+(k+start)%3])
      checked++
    }
  }
  view.buffer = 1
  view.extensions = {[ext]: {buffer:0, byteOffset:append(compressed), byteLength:compressed.length,
                               byteStride:stride, count, mode}}
}
assert.equal(checked, doc.scenes[0].extras.counts.triangles)
doc.buffers = [{byteLength:countBytes}, {byteLength:binary.length, extensions:{[ext]:{fallback:true}}}]
doc.extensionsRequired = [...(doc.extensionsRequired ?? []),ext]
doc.extensionsUsed = [...(doc.extensionsUsed ?? []),ext]
const meta = Buffer.from(JSON.stringify(doc))
const header = Buffer.concat([meta, pad(meta.length, 32)])
const packed = Buffer.concat([u32(0x46546c67, 2, 28+header.length+countBytes, header.length, 0x4e4f534a),
                              header, u32(countBytes, 0x004e4942), ...data])
const receipt = {
  source:doc.asset.extras, camera:doc.cameras[0], scene:doc.scenes[0].extras,
  ...(plants ? {checkedInstances:plants}:{}),
  raw:{bytes:src.length, sha256:sha(src), validator:validator.version(), issues:result.issues},
  bytes:packed.length, sha256:sha(packed), compression:ext, checkedTriangles:checked,
  checkedViews:lookup.size, textures:doc.images?.length || 0, materials:doc.materials.length
}
await writeFile(output, packed, {flag:'wx'})
await writeFile(output.replace(/\.glb$/,'.json'), JSON.stringify(receipt, null, 2)+'\n', {flag:'wx'})
assert.ok(packed.equals(await readFile(output)))
console.log(output, receipt.bytes, 'bytes,', checked, 'triangles,', result.issues.numWarnings, 'raw warnings')
