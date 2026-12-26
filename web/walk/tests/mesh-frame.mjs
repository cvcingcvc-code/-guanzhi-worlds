// Compare every generated surface with Three's reference implementation,
// including upper detail levels and both study models with a second index list.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {readStudy} from './read-study.mjs'
import {join} from 'node:path'
import {BufferGeometry,BufferAttribute,MeshBasicMaterial} from 'three'
const source="export * from './kit';export * from './assets';export * from './river';export * from './palace';export * from './wanderer';export * from './jetty';export * from './doorway';"
const result=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {Kit,studyModel,riverStage,palaceStage,traveller,loadModel,gangway}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const root=process.env.BUILD||fileURLToPath(new URL('../../walk-dist/',import.meta.url))
const material=new MeshBasicMaterial()
let meshes=0,vertices=0,faces=0
function verify(mesh,count=mesh.geometry.index.count){
  const g=mesh.geometry,ref=new BufferGeometry()
  ref.setAttribute('position',g.getAttribute('position').clone())
  ref.setIndex(new BufferAttribute(g.index.array.subarray(0,count),1))
  ref.computeVertexNormals()
  ref.computeBoundingBox()
  ref.computeBoundingSphere()
  assert(g.boundingBox.equals(ref.boundingBox))
  assert(g.boundingSphere.equals(ref.boundingSphere))
  const a=g.attributes.normal.array,b=ref.attributes.normal.array
  assert.equal(a.length,b.length)
  assert.equal(Buffer.compare(Buffer.from(a.buffer),Buffer.from(b.buffer)),0,'normal bytes '+meshes)
  assert(a.every(Number.isFinite))
  meshes++;vertices+=a.length/3;faces+=count/3
}
const inspect=group=>group.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.ink)verify(o)})
for(const stage of [riverStage,palaceStage]){
  const world=new Kit(material)
  stage(world);world.finish()
  inspect(world.group)
}
inspect(traveller(material).root)
for(const side of ['boat','canal'])inspect(gangway(material,side))
for(const [land,name] of [['river','boat'],['snow','bay']]){
  const bytes=await readStudy(join(root,'art',name+'.bin'))
  const request=globalThis.fetch
  try{
    globalThis.fetch=async()=>new Response(bytes)
    const model=await loadModel(land,new AbortController().signal)
    const mesh=studyModel(model,material)
    assert(mesh.geometry.index.count>model.full)
    verify(mesh,model.full)
  }finally{globalThis.fetch=request}
}
assert(meshes>120&&vertices>200000&&faces>200000)
console.log('OK exact normals, boxes and spheres',meshes,'meshes',vertices,'vertices',faces,'triangles')
