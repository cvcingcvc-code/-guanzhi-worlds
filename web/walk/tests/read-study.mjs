// Independent Node reader for the structural tests. Compare its output
// with both production browser decoders in packing.mjs.
import {readFile} from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
export async function readStudy(path){
  const packed=await readFile(path)
  if(packed.toString('ascii',0,4)!=='GWZ1')return packed
  const raw=inflateSync(packed.subarray(8),{maxOutputLength:2097152})
  assert.equal(raw.length,packed.readUInt32LE(4))
  const count=raw.readUInt16LE(0),next=12+10*count
  const b=Buffer.from(raw)
  for(let i=0;i<count;i++)for(let j=0;j<10;j++){
    const n=12+i*10+j
    b[n]=(i?b[n-10]:0)+raw[12+j*count+i]
  }
  for(let offset=next+2;offset<b.length;offset+=2){
    b.writeUInt16LE((b.readUInt16LE(offset-2)+raw.readUInt16LE(offset))&65535,offset)
  }
  return b
}
