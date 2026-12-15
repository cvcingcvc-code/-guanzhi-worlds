/** Move the camera near the right travel limit, keeping the clock fixed. Record true canvas fragments. */
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {local,launch,base,fixture,diagnostics,open} from './serve.mjs'

const [out,program,engine='webgl',camera='stern']=process.argv.slice(2)
assert.ok(out&&program&&['webgl','cpu'].includes(engine)&&['stern','arch'].includes(camera))
const js=await readFile(program)
const digest=b=>createHash('sha256').update(b).digest('hex')
const host=await local({files:fixture()})
const browser=await launch()
try{
  await mkdir(out,{recursive:false})
  const width=704,height=396
  const [x,y,w,h]=camera==='stern'?[353,121,168,154]:[90,106,228,174]
  const config={shot:camera,quality:'light',engine,auto:false,paused:true}
  const record={browser:browser.version(),config,canvas:[width,height],xywh:[x,y,w,h],
    assets:digest(await readFile(join(base,'manifest.json'))),old:digest(await readFile(join(base,'index.js'))),
    trial:digest(js),passes:{}}
  for(const label of ['old','trial']){
    const page=await browser.newPage({viewport:{width,height:height+178}})
    const errors=diagnostics(page)
    let count=0
    if(label==='trial')await page.route('**/index.js',async r=>{
      count++
      await r.fulfill({body:js,contentType:'text/javascript'})
    })
    const ready=await open(page,host.origin,config)
    assert(ready.ok,JSON.stringify(ready.errors))
    assert.equal(count,label==='trial'?1:0)
    const frames=[]
    for(let i=0;i<=13;i++){
      const pos=i===13?0:i
      const input={x:.70+.025*pos,y:-.81,z:-.86}
      const packet=await page.evaluate(({input,x,y,w,h})=>{
        const cv=document.querySelector('canvas')
        player.setPose(input)
        player.seek(0)
        const {time,weather,engine,pose,level,triangles,width,height}=player.getState()
        const piece=document.createElement('canvas')
        piece.width=w
        piece.height=h
        piece.getContext('2d').drawImage(cv,x,y,w,h,0,0,w,h)
        return {pose,time,weather,engine,level,triangles,width,height,bytes:piece.toDataURL('image/png').split(',')[1]}
      },{input,x,y,w,h})
      const {bytes,...parameters}=packet
      assert.deepEqual([packet.width,packet.height,packet.engine,packet.pose,packet.time],[width,height,engine,input,0])
      if(label==='trial')assert.deepEqual(parameters,record.passes.old[pos].parameters)
      const file=label+'-'+String(pos).padStart(2,'0')+'.png'
      const png=Buffer.from(bytes,'base64')
      const hash=digest(png)
      if(i===13)assert.equal(hash,frames[0].hash)
      else{
        await writeFile(join(out,file),png,{flag:'wx'})
        frames.push({file,hash,parameters})
      }
    }
    assert.ok(new Set(frames.map(q=>q.hash)).size===13)
    await page.evaluate(()=>player.destroy())
    assert.deepEqual(errors,[])
    record.passes[label]=frames
    await page.close()
  }
  record.rewind='Frame 0 and frame 13 are identical in each pass'
  await writeFile(join(out,'bank.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'})
  console.log('Verified 13 views and rewind',engine,camera)
}finally{await browser.close();host.close()}
