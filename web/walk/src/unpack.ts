// A study model is well below 1 MiB uncompressed. Bound both the
// declared length and the actual stream before constructing a geometry.
export const maxStudy=2*1024*1024

function check(signal:AbortSignal){
  if(signal.aborted)throw new DOMException('Cancelled study','AbortError')
}
async function expand(data:Uint8Array<ArrayBuffer>,size:number,signal:AbortSignal){
  if(typeof DecompressionStream!=='function'){
    // Older WebKit: load this small decoder only when the native API is
    // absent. Preallocate an extra byte so overlong replies cannot pass.
    const {unzlibSync}=await import('./legacy-inflate')
    check(signal)
    const plain=unzlibSync(data,{out:new Uint8Array(size+1)})
    if(plain.length!==size)throw Error('Invalid expanded length')
    // Native deflate checks the Adler trailer. fflate does not.
    let a=1,b=0
    for(const value of plain){a=(a+value)%65521;b=(b+a)%65521}
    const end=new DataView(data.buffer,data.byteOffset,data.byteLength)
    if(end.getUint32(data.byteLength-4)!==a+b*65536)throw Error('Corrupt study')
    return plain
  }
  const input=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))
  const reader=input.getReader(),plain=new Uint8Array(size)
  let cursor=0
  try{
    for(;;){
      check(signal)
      const {done,value}=await reader.read()
      if(done)break
      if(cursor+value.byteLength>size)throw Error('Oversize study')
      plain.set(value,cursor)
      cursor+=value.byteLength
    }
    if(cursor!==size)throw Error('Truncated study')
    return plain
  }catch(error){
    await reader.cancel().catch(()=>{})
    throw error
  }finally{reader.releaseLock()}
}

export async function unpackStudy(input:ArrayBuffer,signal:AbortSignal):Promise<ArrayBuffer>{
  check(signal)
  const file=new DataView(input)
  if(input.byteLength<4||file.getUint32(0)!==0x47575a31)return input // original single or dual draw
  if(input.byteLength<18||input.byteLength>maxStudy)throw Error('Invalid study envelope')
  const size=file.getUint32(4,true)
  if(size<28||size>maxStudy||size%2)throw Error('Invalid packed study size')
  const plain=await expand(new Uint8Array(input,8),size,signal)
  check(signal)
  const src=new DataView(plain.buffer,plain.byteOffset,plain.byteLength)
  const n=src.getUint16(0,true),start=12+10*n
  if(!n||src.getUint16(2,true)!==0x475a||start>=size)throw Error('Invalid study header')
  const decoded=new Uint8Array(size)
  decoded.set(plain.subarray(0,12))
  for(let j=0;j<10;j++){
    let value=0
    for(let i=0;i<n;i++)decoded[12+i*10+j]=value+=plain[12+j*n+i]
  }
  const indices=new Uint16Array(decoded.buffer,start)
  let last=0
  for(let i=0;i<indices.length;i++)indices[i]=last=(last+src.getUint16(start+2*i,true))&65535
  return decoded.buffer
}
