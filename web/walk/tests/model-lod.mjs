// The full mesh stays byte-for-byte recoverable; the alternate is an index list.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {readStudy} from './read-study.mjs'
import {join} from 'node:path'
const {outputFiles}=await build({stdin:{contents:"export * from './assets';export {studyModel} from './kit'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const mod='data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64')
const root=process.env.BUILD||fileURLToPath(new URL('../../walk-dist/',import.meta.url))
for(const [land,name] of [['river','boat'],['snow','bay']]){
  const src=await readStudy(join(root,'art',name+'.bin'))
  let wanted=src
  function provide(){return Promise.resolve(new Response(new Uint8Array(wanted)))}
  const original=globalThis.fetch
  try{
    globalThis.fetch=provide
    const {studyModel,loadModel}=await import(mod)
    const get=()=>loadModel(land,new AbortController().signal)
    for(const invalid of [src.subarray(0,5),src.subarray(0,11),src.subarray(0,-1),src.subarray(0,-6),Buffer.from(src).fill(255,src.length-2)]) {
      wanted=invalid
      await assert.rejects(get)
    }
    wanted=src
    const model=await get()
    const {full,n,indices,offset}=model
    const coarse=indices.subarray(full)
    assert(coarse.length>0&&coarse.length<full/3)
    const mesh=studyModel(model)
    assert.deepEqual(mesh.geometry.drawRange,{start:0,count:full})
    const pos=mesh.geometry.attributes.position
    const extent=ix=>{
      const ranges=[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]],surfaces=new Set()
      for(const i of ix){
        assert(i<n)
        surfaces.add(mesh.geometry.attributes.ink.array[4*i+3])
        for(let j=0;j<3;j++){
          const v=pos.array[3*i+j]
          ranges[j][0]=Math.min(v,ranges[j][0])
          ranges[j][1]=Math.max(v,ranges[j][1])
        }
      }
      return {ranges,surfaces}
    }
    const high=extent(indices.subarray(0,full)),low=extent(coarse)
    assert.deepEqual(low.surfaces,high.surfaces)
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)assert(Math.abs(low.ranges[i][j]-high.ranges[i][j])<.35)
    const old=Buffer.alloc(8+10*n+full*2)
    old.writeUInt32LE(n);old.writeUInt32LE(full,4)
    src.copy(old,8,offset,offset+10*n+full*2)
    if(process.env.LEGACY_BUILD)assert(old.equals(await readStudy(join(process.env.LEGACY_BUILD,'art',name+'.bin'))))
    wanted=old
    const legacy=await (await import(mod+'#legacy')).loadModel(land,new AbortController().signal)
    assert.equal(legacy.full,legacy.indices.length)
    assert.equal((await get()).indices.length,indices.length)
    console.log('OK',name,full/3,coarse.length/3,'triangles, same material codes and bounds, validation, cache, legacy',process.env.LEGACY_BUILD?'byte match':'reader')
    mesh.geometry.dispose()
  }finally{globalThis.fetch=original}
}
