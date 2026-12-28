/** Build independent HTTP assets from local models. Nothing is published. */
import {fileURLToPath} from 'node:url'
import {join, resolve} from 'node:path'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {build} from 'esbuild'

const source = fileURLToPath(new URL('.',import.meta.url))
const [out, input=join(source,'assets')] = process.argv.slice(2)
if (!out) throw Error('Usage: node web/dunhuang/build.mjs new-output [alternate-assets]')
const sha = bytes=>createHash('sha256').update(bytes).digest('hex')
const json = async name=>JSON.parse(await readFile(join(input, name+'.json'),'utf8'))
const receipt = await json('sources')
const catalog = await json('catalog')
const paintings = catalog.paintings ?? []
const entries = [...catalog.scenes,catalog.study,...paintings]
assert.ok(entries.length>=3 && entries.length===new Set(entries.map(x=>x.key)).size)
const manifest = {}
const files = new Map()
function add(name, bytes, digest) {
  assert.ok(!files.has(name))
  const data = Buffer.from(bytes)
  manifest[name] = {bytes:data.length, sha256:sha(data)}
  if (digest) assert.equal(manifest[name].sha256,digest,name)
  files.set(name,data)
}
for (const entry of entries) {
  const {key} = entry
  assert.match(key,/^[a-z0-9-]+$/)
  const report = await json(key)
  const bytes = await readFile(join(input,key+'.glb'))
  assert.equal(report.raw.issues.numErrors,0)
  assert.equal(report.bytes,bytes.length)
  assert.equal(report.checkedTriangles,report.scene.counts.triangles)
  assert.equal(report.scene.layers, entry.layers?.length??1)
  assert.equal(report.scene.study,entry===catalog.study)
  assert.equal(!!report.scene.mural,paintings.includes(entry))
  if (report.scene.mural) {
    const {trail,motion} = report.scene.mural
    assert.ok(trail.length>=2 && motion.some(m=>m.method!=='static'),key+' needs motion')
    assert.ok(trail.every((p,i)=>p.length===10 && p.every(Number.isFinite) && (!i || p[0]===trail[i-1][0]+1)))
    if (entry.subjects) {
      const frames=entry.subjects
      assert.ok(frames.length>=2 && frames[0][0]===trail[0][0] && frames.at(-1)[0]===trail.at(-1)[0])
      assert.ok(frames.every(([frame,x,v=0],i)=>Number.isInteger(frame) && (!i || frames[i-1][0]<frame) &&
        Number.isFinite(x) && x>=0 && x<=1 && Number.isFinite(v)))
    }
    if (entry.waterTint) assert.ok(entry.waterTint.length===3 && entry.waterTint.every(v=>Number.isFinite(v) && v>=0 && v<=1))
    if (entry.minimumWidth!==undefined) {
      assert.ok(!report.scene.mural.visibility,'A taller view requires the untrimmed set')
      assert.ok(Number.isFinite(entry.minimumWidth) && entry.minimumWidth>0 && entry.minimumWidth<=1)
    }
    const first=trail[0][0],last=trail.at(-1)[0]
    entry.opening??=first
    assert.ok(Number.isInteger(entry.opening) && entry.opening>=first && entry.opening<=last)
    entry.at=(entry.opening-first)/(last-first)
    if (entry.at) {
      entry.arrival=key+'-arrival.webp'
      add('assets/'+entry.arrival,await readFile(join(input,entry.arrival)),receipt.posters[key+'-arrival'].sha256)
    }
    if (report.scene.mural.rounding) {
      const grid=report.scene.mural.rounding
      assert.equal(grid.limitM,report.scene.mural.toleranceM)
      assert.ok(grid.maxCombinedBoundM<grid.limitM && grid.objects.length>0)
    }
    assert.equal(report.raw.issues.numWarnings,0)
  }
  if (entry.offsets) {
    assert.equal(entry.offsets.length,report.scene.layers)
    assert.ok(entry.offsets.every(p=>p.length===3 && p.every(Number.isFinite)))
  }
  if (entry.notes) assert.equal(entry.notes.length,report.scene.layers)
  assert.equal(bytes.readUInt32LE(8),bytes.length)
  const doc = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
  assert.ok([...doc.buffers,...(doc.images??[])].every(o=>!o.uri))
  assert.equal(doc.asset.extras.blend,report.source.blend)
  assert.deepEqual(doc.scenes[0].extras,report.scene)
  assert.deepEqual(doc.cameras[0],report.camera)
  assert.ok(report.source.unit==='m' && report.source.axis==='X Z -Y')
  entry.bytes=bytes.length
  entry.poster=key+'.webp'
  add('assets/'+key+'.glb',bytes,report.sha256)
  add('assets/'+entry.poster,await readFile(join(input,entry.poster)),receipt.posters[key].sha256)
}
add('script.woff',await readFile(join(input,'script.woff')),receipt.lettering.sha256)
for (const name of ['folio.css','seal.svg','rosette.svg'])
  add(name,await readFile(join(source,name)))
add(paintings.length?'outside.html':'index.html',await readFile(join(source,'index.html')))
const licenses = (await readFile(join(source,'../THIRD_PARTY.md'),'utf8'))
  .replaceAll('Guanzhi Title','Guanzhi Scroll').replaceAll('title.woff','script.woff')
  .replace('独立组件无需这个文件。','本卷使用独立提取的标题子集。')
add('THIRD_PARTY.md',licenses)
const bundle = async (name,define)=>{
  const code=await build({entryPoints:[join(source,name+'.ts')],target:'es2022',format:'esm',platform:'browser',
    legalComments:'inline',bundle:true,minify:true,write:false,define})
  add(name+'.js',code.outputFiles[0].contents)
}
const {scenes,study,scope} = catalog
await bundle('folio',{__FOLIO__:JSON.stringify({scenes,study,scope,hasMural:paintings.length>0})})
if (paintings.length) {
  const entrance=catalog.entrance??'pond'
  assert.ok(catalog.muralScope && paintings.some(item=>item.key===entrance))
  add('index.html',await readFile(join(source,'mural.html')))
  add('mural.css',await readFile(join(source,'mural.css')))
  await bundle('mural',{__MURAL__:JSON.stringify({paintings,entrance,scope:catalog.muralScope})})
}
await mkdir(resolve(out),{recursive:false})
await mkdir(join(out,'assets'))
for (const [name,data] of files) {
  await writeFile(join(out,name),data,{flag:'wx'})
  assert.equal(sha(await readFile(join(out,name))),manifest[name].sha256)
}
await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'})
console.log(files.size,'local assets,',Object.values(manifest).reduce((n,x)=>n+x.bytes,0),'bytes')
