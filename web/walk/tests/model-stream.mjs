// Provide bounded synthetic bodies to the model decoder. No network.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {build} from 'esbuild'
const base=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const code=await build({stdin:{contents:"export {loadModel} from './assets';export {maxStudy} from './unpack'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const url='data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64')
const {loadModel,maxStudy}=await import(url)
const original=globalThis.fetch
const clean=()=>new AbortController().signal
const oversize=async(declared)=>{
  let reads=0,cancel=false
  globalThis.fetch=async()=>new Response(new ReadableStream({
    pull(c){
      if(reads===64)return c.close()
      reads++;c.enqueue(new Uint8Array(65536))
    },
    cancel(){cancel=true}
  }),{headers:declared?{'Content-Length':String(64*65536)}:{}})
  const accepted=[]
  await assert.rejects(loadModel('river',clean(),n=>accepted.push(n)),/Oversized model response/)
  assert(cancel)
  assert(reads<=maxStudy/65536+2)
  if(declared)assert.equal(accepted.length,0)
  else assert.equal(accepted.at(-1),maxStudy)
  console.log('OK',declared?'declared':'chunked','accepted',accepted.at(-1)||0,'producer pulls',reads,'cancelled')
}
try{
  await oversize(true)
  await oversize(false)
  let cancelled=0
  globalThis.fetch=async()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(8))},cancel(){cancelled++}}))
  const stop=new AbortController()
  const pending=loadModel('river',stop.signal,()=>stop.abort())
  await assert.rejects(pending,{name:'AbortError'})
  assert.equal(cancelled,1)
  await assert.rejects(loadModel('river',stop.signal),{name:'AbortError'})
  globalThis.fetch=async()=>new Response(new Uint8Array(16),{headers:{'content-length':'32'}})
  await assert.rejects(loadModel('river',clean()),/Truncated model response/)
  globalThis.fetch=async()=>new Response(null,{status:204})
  await assert.rejects(loadModel('river',clean()),/Missing model body/)
  for(const [world,name] of [['river','boat'],['snow','bay']]){
    const bytes=await readFile(join(base,'art',name+'.bin'))
    let i=0
    const headers=world==='river'?{'content-encoding':'gzip','content-length':'27'}:{'content-length':String(bytes.length)}
    globalThis.fetch=async()=>new Response(new ReadableStream({pull(c){
      if(i>=bytes.length)return c.close()
      const end=Math.min(bytes.length,i+12263)
      c.enqueue(bytes.subarray(i,end));i=end
    }}),{headers})
    const notes=[]
    const model=await loadModel(world,clean(),(n,size)=>notes.push({n,size}))
    assert(model.full>30000)
    assert(notes.length>7)
    assert.equal(notes.at(-1).n,bytes.length)
    assert(notes.every(({n,size},i)=>n>(notes[i-1]?.n||0)&&size===(world==='river'?undefined:bytes.length)))
    globalThis.fetch=async()=>{throw Error('cache miss')}
    assert.equal(await loadModel(world,clean(),()=>assert.fail('No second progress sequence')),model)
    await assert.rejects(loadModel(world,stop.signal),{name:'AbortError'})
    console.log('OK',world,'stream progress, retry and cache',notes.length)
  }
}finally{globalThis.fetch=original}
