import type {Land} from './places'
import {unpackStudy} from './unpack'

/** A plain buffer, independent of Three. Start the request alongside the engine.
 * Keep one checked copy for each stage. Never cache an aborted or malformed reply. */
export type ModelSource={bytes:ArrayBuffer,n:number,offset:number,full:number,indices:Uint16Array}
const cache=new Map<Land,ModelSource>()
export async function loadModel(land:Land,signal:AbortSignal):Promise<ModelSource>{
  const saved=cache.get(land)
  if(saved)return saved
  const response=await fetch(land==='river'?'./art/boat.bin':'./art/bay.bin',{signal})
  if(!response.ok)throw Error('Study model unavailable')
  const bytes=await unpackStudy(await response.arrayBuffer(),signal)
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
