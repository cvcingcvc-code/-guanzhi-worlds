import type {Land} from './places'

/** A plain buffer, independent of Three. Start the request alongside the engine.
 * Keep one checked copy for each stage. Never cache an aborted or malformed reply. */
export type ModelSource={bytes:ArrayBuffer,n:number,indices:Uint16Array}
const cache=new Map<Land,ModelSource>()
export async function loadModel(land:Land,signal:AbortSignal):Promise<ModelSource>{
  const saved=cache.get(land)
  if(saved)return saved
  const response=await fetch(land==='river'?'./art/boat.bin':'./art/bay.bin',{signal})
  if(!response.ok)throw Error('Study model unavailable')
  const bytes=await response.arrayBuffer()
  if(bytes.byteLength<8)throw Error('Truncated model')
  const head=new DataView(bytes)
  const n=head.getUint32(0,true),length=head.getUint32(4,true)
  if(!n||n>65535||!length||length%3||8+10*n+length*2!==bytes.byteLength)throw Error('Invalid model')
  const indices=new Uint16Array(bytes,8+n*10,length)
  for(const idx of indices)if(idx>=n)throw Error('Index outside model')
  const source={bytes,n,indices}
  if(!signal.aborted)cache.set(land,source)
  return source
}
