// Render this build's original game effects for the edited demonstration.
// Standalone local harness. No live site, media permission or user audio.
import {local,launch,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const directory=resolve(process.env.OUT||'.artifacts/walk/foley')
const input=fileURLToPath(new URL('../src/sound.ts',import.meta.url))
const bytes=await readFile(input)
const digest=b=>createHash('sha256').update(b).digest('hex')
const bundle=await build({entryPoints:[input],bundle:true,write:false,format:'esm'})
const files=new Map([
  ['/sound.js',bundle.outputFiles[0].text],
  ['/index.html','<!doctype html><html lang="zh"><meta charset=utf-8><link rel=icon href=data:,><title>游戏声音分轨</title><body>钟 · 缶 · 桨</body></html>']
])
const server=await local({directory,files}),browser=await launch()
const page=await browser.newPage(),errors=diagnostics(page)
const meta={module:'web/walk/src/sound.ts',source_sha256:digest(bytes),sampleRate:48000,channels:2,clips:[]}
function wav(name,samples){
  const length=samples.length*4,header=Buffer.alloc(44)
  header.write('RIFF');header.writeUInt32LE(length+36,4);header.write('WAVEfmt ',8)
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22)
  header.writeUInt32LE(48000,24);header.writeUInt32LE(192000,28)
  header.writeUInt16LE(4,32);header.writeUInt16LE(16,34)
  header.write('data',36);header.writeUInt32LE(length,40)
  const body=Buffer.alloc(length)
  let peak=0,energy=0
  for(let i=0;i<samples.length;i++)for(let ch=0;ch<2;ch++){
    const v=samples[ch?'r':'l'][i]
    assert(Number.isFinite(v)&&Math.abs(v)<1,'clipping in '+name)
    peak=Math.max(peak,Math.abs(v));energy+=v*v
    body.writeInt16LE(Math.round(v*32767),i*4+ch*2)
  }
  const encoded=Buffer.concat([header,body])
  const row={name,seconds:samples.length/48000,peak,rms:Math.sqrt(energy/(2*samples.length)),hash:digest(encoded)}
  console.log(name,row.seconds,row.peak.toFixed(4),row.rms.toFixed(5))
  assert(peak>.001&&row.rms>.00001,'empty clip')
  meta.clips.push(row)
  return encoded
}
try{
  await mkdir(directory,{recursive:true})
  await page.goto(server.origin+'/index.html')
  for(const [name,duration] of Object.entries({far:6.2,crossing:6.2,bow:6.2,drum:1.1,knock:1.8,oar:1.1,step:.38,stamp:2.42,river:16,snow:16})){
    const result=await page.evaluate(async({name,duration})=>{
      const {CourtyardSound}=await import('./sound.js')
      const length=Math.round(duration*48000)
      let context
      // Let the existing class create its graph with an offline destination.
      // Only replace the context factory in this disposable harness.
      const Original=window.AudioContext
      class Track extends OfflineAudioContext{
        constructor(){super(2,length,48000);context=this}
        get state(){return super.state==='suspended'?'running':super.state}
        async resume(){ /* offline, rendered once below */ }
      }
      window.AudioContext=Track
      const sound=new CourtyardSound()
      try{
        if(['far','bow','crossing'].includes(name))await sound.listenAt(name,({far:-.22,bow:-.294,crossing:.348})[name])
        else if(name==='drum')await sound.listen('drum')
        else{
          // Initialise without set(true)'s opening chime. The TypeScript
          // private method is accessible on this unminified studio build.
          await sound.unlock();sound.active=true
          if(name==='knock')sound.knock()
          else if(name==='stamp')sound.chime('stamp')
          else if(name==='oar')sound.update(0,{phase:0,power:1})
          else if(name==='step')sound.update(1)
          else{
            sound.land=name
            sound.air.gain.value=.298
            sound.bed.frequency.value=name==='river'?831:446
          }
        }
        const track=await context.startRendering()
        // Browser timing is intentionally absent. Keep transferable chunks small.
        const encode=data=>{
          const bytes=new Uint8Array(data.buffer)
          let s=''
          for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
          return btoa(s)
        }
        return {length,l:encode(track.getChannelData(0)),r:encode(track.getChannelData(1))}
      }finally{window.AudioContext=Original;clearTimeout(sound.silentTimer)}
    },{name,duration})
    for(const k of ['l','r']){
      const b=Buffer.from(result[k],'base64')
      assert.equal(b.length,result.length*4)
      result[k]=new Float32Array(b.buffer,b.byteOffset,result.length)
    }
    await writeFile(resolve(directory,name+'.wav'),wav(name,result))
  }
  assert.deepEqual(server.requests.map(r=>r.path).sort(),['/index.html','/sound.js'])
  assert.deepEqual(errors,[])
  await writeFile(resolve(directory,'signals.json'),JSON.stringify(meta,null,2)+'\n')
}finally{await browser.close();server.close()}
