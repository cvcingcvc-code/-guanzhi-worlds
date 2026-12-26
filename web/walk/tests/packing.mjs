import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {cook,packStudy} from '../tools/models.mjs'
import {readStudy} from './read-study.mjs'

const root=process.env.BUILD||fileURLToPath(new URL('../../walk-dist/',import.meta.url))
const out=resolve(process.env.OUT||'.artifacts/walk/packing')
await mkdir(out,{recursive:true})
const result=await build({stdin:{contents:"export * from './unpack'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const {unpackStudy}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const Native=globalThis.DecompressionStream
const array=b=>new Uint8Array(b).buffer
const report=[]
for(const name of ['boat','bay']){
  const file=join(root,'art',name+'.bin')
  const wire=await readFile(file)
  const original=await cook(name,join(out,name+'-rebuilt.bin'))
  assert.equal(wire.toString('ascii',0,4),'GWZ1')
  assert(wire.length<original.length*.42,'packing budget')
  assert.equal(Buffer.compare(wire,packStudy(original)),0,'rebuild must give identical archive')
  assert.equal(Buffer.compare(original,await readStudy(file)),0,'independent zlib reader')
  if(process.env.COMPARE){
    const old=await readFile(join(process.env.COMPARE,'art',name+'.bin'))
    assert.equal(Buffer.compare(original,old),0,'geometry or colour changed since the uncompressed build')
  }
  const damaged=Buffer.from(wire)
  damaged[damaged.length-1]^=32
  const withSize=n=>{
    const copy=Buffer.from(wire)
    copy.writeUInt32LE(n,4)
    return copy
  }
  const samples=[wire.subarray(0,4),wire.subarray(0,8),wire.subarray(0,-16),damaged,
    withSize(2097154),withSize(0),withSize(original.length-2),withSize(original.length+2)]
  for(const native of [true,false]){
    globalThis.DecompressionStream=native?Native:undefined
    const signal=new AbortController().signal
    const start=performance.now()
    try{
      const decoded=await unpackStudy(array(wire),signal)
      const elapsed=Math.round((performance.now()-start)*10)/10
      assert.equal(Buffer.compare(original,Buffer.from(decoded)),0,'byte mismatch')
      const raw=array(original)
      assert.equal(await unpackStudy(raw,signal),raw)
      for(const bad of samples)await assert.rejects(unpackStudy(array(bad),signal))
      const stop=new AbortController()
      const task=unpackStudy(array(wire),stop.signal)
      stop.abort()
      await assert.rejects(task,e=>e.name==='AbortError')
      await assert.rejects(unpackStudy(array(wire),stop.signal),e=>e.name==='AbortError')
      console.log('OK',name,native?'native':'fallback','no byte changes, cancelled, rejected',samples.length,'invalid files')
      report.push({name,native,bytes:wire.length,raw:original.length,elapsedNodeMs:elapsed,rejected:samples.length,
        digest:createHash('sha256').update(new Uint8Array(decoded)).digest('hex'),comparedWithOldBuild:!!process.env.COMPARE})
    }finally{globalThis.DecompressionStream=Native}
  }
}
await writeFile(join(out,'pack.json'),JSON.stringify(report,null,2)+'\n')
