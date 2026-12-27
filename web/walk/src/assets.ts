import type {Land} from './places'
import {maxStudy,unpackStudy} from './unpack'

export type Transfer=(received:number,expected?:number)=>void

// Bound the response itself as well as the eventual decompressed geometry.
// Content-Length may describe a content-coded response instead of the
// decoded bytes that Fetch delivers. Do not use that length as a progress bar.
async function collect(r:Response,signal:AbortSignal,note?:Transfer){
  if(!r.body)throw Error('Missing model body')
  const reader=r.body.getReader()
  const stop=()=>{void reader.cancel().catch(()=>{})}
  signal.addEventListener('abort',stop,{once:true})
  try{
    const length=r.headers.get('content-encoding')?0:Number(r.headers.get('content-length'))
    if(length>maxStudy)throw Error('Oversized model response')
    const expected=Number.isInteger(length)&&length>0?length:undefined
    let data=new Uint8Array(expected||65536),size=0
    while(!signal.aborted){
      const chunk=await reader.read()
      if(signal.aborted)break
      if(chunk.done){
        if(expected&&size!==expected)throw Error('Truncated model response')
        return size===data.length?data.buffer:data.buffer.slice(0,size)
      }
      const n=size+chunk.value.length
      if(n>maxStudy||expected&&n>expected)throw Error('Oversized model response')
      if(n>data.length){
        const grown=new Uint8Array(Math.min(maxStudy,Math.max(data.length*2,n)))
        grown.set(data);data=grown
      }
      data.set(chunk.value,size)
      size=n;note?.(size,expected)
    }
    throw new DOMException('Cancelled study','AbortError')
  }catch(error){
    stop()
    throw error
  }finally{
    signal.removeEventListener('abort',stop)
    reader.releaseLock()
  }
}

/** A plain buffer, independent of Three. Start the request alongside the engine.
 * Keep one checked copy for each stage. Never cache an aborted or malformed reply. */
export type ModelSource={bytes:ArrayBuffer,n:number,offset:number,full:number,indices:Uint16Array}
const cache=new Map<Land,ModelSource>()
export async function loadModel(land:Land,signal:AbortSignal,note?:Transfer):Promise<ModelSource>{
  if(signal.aborted)throw new DOMException('Cancelled study','AbortError')
  const saved=cache.get(land)
  if(saved)return saved
  const response=await fetch(land==='river'?'./art/boat.bin':'./art/bay.bin',{signal})
  if(!response.ok){
    void response.body?.cancel().catch(()=>{})
    throw Error('Study model unavailable')
  }
  const bytes=await unpackStudy(await collect(response,signal,note),signal)
  if(bytes.byteLength<8)throw Error('Truncated model')
  const head=new DataView(bytes)
  const tag=head.getUint32(0,true),full=head.getUint32(4,true)
  // Legacy builds have a single range, tagged builds have two.
  const dual=tag>>>16===0x475a
  if(dual&&bytes.byteLength<12)throw Error('Truncated model header')
  const n=dual?tag&65535:tag,offset=dual?12:8,far=dual?head.getUint32(8,true):0
  if(!n||n>65535||!full||full%3||dual&&!far||far>full||far%3||
    offset+10*n+(full+far)*2!==bytes.byteLength)throw Error('Invalid model')
  const indices=new Uint16Array(bytes,offset+n*10,full+far)
  for(const idx of indices)if(idx>=n)throw Error('Index outside model')
  const source={bytes,n,indices,offset,full}
  if(!signal.aborted)cache.set(land,source)
  return source
}
