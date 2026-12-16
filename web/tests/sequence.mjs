/** Deterministic visual inspection of the running renderer. Never use these step times as a throughput test. */
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {local,fixture,base,launch,diagnostics,open} from './serve.mjs'

const [out,shot='stern',engine='cpu',quality='light',w='704',weather='1',track='fixed',
       times='0,.125,.25,.375,.5,.625,.75,.875,1']=process.argv.slice(2)
const width=Number(w)
const browser=await launch(),server=await local({files:fixture()})
const hash=data=>createHash('sha256').update(data).digest('hex')
try{
  const page=await browser.newPage({viewport:{width,height:Math.ceil(width*9/16)+172}})
  const errors=diagnostics(page)
  const config={shot,engine,quality,weather:Number(weather),auto:track==='auto',paused:true}
  const first=await open(page,server.origin,config)
  assert.ok(first.ok)
  await mkdir(out,{recursive:true})
  const report={browser:browser.version(),config,width,first,frames:[],
    bundle:hash(await readFile(join(base,'index.js'))),assets:hash(await readFile(join(base,'manifest.json')))}
  const sequence=times.split(',').map(Number)
  const origin=sequence[0]
  for(const [i,t] of [...sequence,origin].entries()){
    const {src,state}=await page.evaluate(time=>{
      player.seek(time)
      const canvas=document.querySelector('canvas')
      return {src:canvas.toDataURL('image/png'),state:player.getState()}
    },t)
    const file=String(i).padStart(3,'0')+'.png'
    const bytes=Buffer.from(src.split(',')[1],'base64')
    assert.ok(state.phase==='ready'&&state.time===t&&state.paused)
    assert.equal(state.auto,config.auto)
    const sha256=hash(bytes)
    if(i===sequence.length){
      assert.equal(sha256,report.frames[0].sha256,'Failed to return to the initial pixels')
      assert.deepEqual(state.pose,report.frames[0].pose)
      report.repeated={t,sha256}
    }else{
      await writeFile(join(out,file),bytes)
      report.frames.push({t,file,sha256,pose:state.pose,triangles:state.triangles,calls:state.calls,raster:state.raster})
    }
  }
  assert.deepEqual(errors,[])
  assert.equal(new Set(report.frames.map(f=>f.sha256)).size,sequence.length)
  await page.evaluate(()=>player.destroy())
  await writeFile(join(out,'sequence.json'),JSON.stringify(report,null,2)+'\n')
  console.log('Verified',shot,engine,quality,width,'at',sequence.length,'times and again at',origin)
}finally{await browser.close();server.close()}
