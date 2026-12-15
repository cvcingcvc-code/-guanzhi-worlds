/** Check actual paused, decoded chapter seeks with keyboard, pointer and touch, using the site on loopback. */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { local, launch, diagnostics } from './serve.mjs'
import assert from 'node:assert/strict'

const [folder,input='../study',...selection]=process.argv.slice(2)
const directory=input.startsWith('../')?fileURLToPath(new URL(input,import.meta.url)):resolve(input)
const sizes={desk:[1440,900],pocket:[390,844],small:[320,700],wide:[844,390]}
assert.ok(folder&&selection.every(key=>Object.hasOwn(sizes,key)))
const server=await local({directory,csp:"default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'"})
const browser=await launch()
await mkdir(folder,{recursive:true})
const digest=buf=>createHash('sha256').update(buf).digest('hex')
const result={browser:browser.version(),files:{},screens:{}}
for(const file of ['index.html','folio.js','folio.css','catalogue.js','films/process.mp4']){
  result.files[file]=digest(await readFile(join(directory,file)))
}
// Each chapter begins on its own I-frame. Compare browser output to independent FFmpeg thumbnails.
const reference=new Map()
for(const t of [0,4,8,12,16,20]){
  const frame=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-threads','1','-ss',String(t),
    '-i',join(directory,'films/process.mp4'),'-frames:v','1','-vf','scale=160:90:flags=area:in_color_matrix=bt709',
    '-threads','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'])
  assert.equal(frame.length,160*90*3)
  reference.set(t,frame)
}
result.ffmpeg=Object.fromEntries([...reference].map(([time,frame])=>[time,digest(frame)]))
function closest(data){
  return [...reference].map(([time,expected])=>{
    const mae=data.reduce((n,code,i)=>n+Math.abs(code-expected[i]),0)/data.length
    return {time,mae}
  }).sort((a,b)=>a.mae-b.mae)
}
async function run(name,width,height){
  const touch=name!=='desk', start=server.requests.length
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce',locale:'zh-CN'})
  const errors=diagnostics(page)
  const at=sel=>page.locator(sel)
  const hit=sel=>touch?at(sel).tap():at(sel).click()
  const snaps={}
  const shot=async tag=>{snaps[tag]=digest(await page.screenshot({path:join(folder,name+'-'+tag+'.png'),animations:'disabled'}))}
  try{
    await page.goto(server.origin+'/')
    await page.evaluate(async()=>{
      await document.fonts.ready
      document.querySelector('#making').scrollIntoView({block:'start',behavior:'instant'})
      await Promise.all(['#art','#clay'].map(s=>document.querySelector(s).decode()))
    })
    await at('#process').scrollIntoViewIfNeeded()
    const actions=await at('.view-actions').evaluate(el=>[...el.querySelectorAll('button')].map(b=>b.getBoundingClientRect().toJSON()))
    assert.equal(actions.length,2)
    assert.ok(actions.every(a=>a.left>=0&&a.right<=width&&a.height>=44))
    assert.ok(actions[0].right+10<=actions[1].left||actions[1].top>=actions[0].bottom)
    await shot('entry')
    assert.ok(!server.requests.slice(start).some(x=>x.path.endsWith('.mp4')))
    if(touch)await hit('#process')
    else {await at('#process').focus();await page.keyboard.press('Enter')}
    await page.waitForFunction(()=>{const v=document.querySelector('video');return v&&(v.currentTime>.05||v.error)})
    const info=await at('video').evaluate(v=>{
      v.pause()
      return [v.videoWidth,v.videoHeight,v.duration,v.error?.code??0,v.muted]
    })
    assert.deepEqual(info,[1280,720,24,0,true])
    const track=[]
    for(const t of [20,0,12,4,16,8]){
      const sel='[data-seek="'+t+'"]'
      if(touch||t===20)await hit(sel)
      else {await at(sel).focus();await page.keyboard.press('Enter')}
      await page.waitForFunction(t=>{
        const v=document.querySelector('video')
        return v.paused&&!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-t)<.001&&
              Number(document.querySelector('.film-index [aria-current]')?.dataset.seek)===t
      },t)
      const row=await at('video').evaluate(async v=>{
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
        const canvas=document.createElement('canvas')
        canvas.width=160
        canvas.height=90
        const ctx=canvas.getContext('2d')
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(v,0,0,160,90)
        const color=ctx.getImageData(0,0,160,90).data
        return {second:v.currentTime,paused:v.paused,rgb:Array.from(color.filter((_,i)=>i%4!==3)),
                active:document.querySelector('.film-index [aria-current]').textContent}
      })
      const data=Buffer.from(row.rgb)
      row.thumb=digest(data)
      const [nearest,other]=closest(data)
      assert.equal(nearest.time,t,JSON.stringify({nearest,other}))
      assert.ok(nearest.mae<12,JSON.stringify(nearest))
      row.ffmpegMatch={nearest,other}
      row.mean=data.reduce((a,b)=>a+b,0)/data.length
      assert(row.mean>15&&row.mean<250)
      delete row.rgb
      track.push(row)
      if(t===4)await shot('chapter')
    }
    assert.equal(new Set(track.map(t=>t.thumb)).size,6)
    const layout=await at('.reader').evaluate(el=>{
      const v=el.querySelector('video'),last=el.querySelector('.film-index button:last-child')
      return {width:el.clientWidth,scrollWidth:el.scrollWidth,height:el.clientHeight,
              scrollHeight:el.scrollHeight,video:v.getBoundingClientRect().toJSON(),last:last.getBoundingClientRect().toJSON()}
    })
    assert.ok(layout.scrollWidth<=layout.width+1)
    assert.ok(layout.scrollHeight<=layout.height+1)
    const timeline=at('.screen-controls input')
    const exercise={frames:[]}
    await timeline.focus()
    for(const [key,frame] of [['ArrowRight',193],['ArrowLeft',192],['End',575],['Home',0]]){
      await page.keyboard.press(key)
      await page.waitForFunction(f=>{
        const v=document.querySelector('video')
        return v.paused&&!v.seeking&&Math.floor(v.currentTime*24)===f
      },frame)
      assert.equal(await timeline.inputValue(),String(frame))
      assert.ok((await timeline.getAttribute('aria-valuetext')).includes('第 '+(frame+1)+' 帧'))
      exercise.frames.push(frame)
    }
    const size='.screen-controls button:last-child'
    await hit(size)
    await page.waitForFunction(()=>document.fullscreenElement===document.querySelector('.screening'))
    await shot('full')
    await hit(size)
    await page.waitForFunction(()=>!document.fullscreenElement)
    exercise.fullscreen=true
    const toggle='.screen-controls button:first-child'
    await hit(toggle)
    await page.waitForFunction(()=>document.querySelector('video').currentTime>.05)
    await hit(toggle)
    await page.waitForFunction(()=>document.querySelector('video').paused)
    exercise.toggle=await at('video').evaluate(v=>[v.paused,v.currentTime])
    if(touch)await hit('#exit')
    else await page.keyboard.press('Escape')
    await at('#content video').waitFor({state:'detached'})
    if(!touch)assert.equal(await page.evaluate(()=>document.activeElement.id),'process')
    assert.deepEqual(errors,[])
    result.screens[name]={width,height,touch,track,info,layout,snaps,exercise,actions,
      movies:server.requests.slice(start).filter(x=>x.path.endsWith('.mp4'))}
    console.log(name,layout.height,layout.scrollHeight,layout.video.height)
  }catch(error){
    await shot('error')
    console.error(name,errors)
    throw error
  }finally{await page.close()}
}
try{
  for(const name of (selection.length?selection:Object.keys(sizes)))await run(name,...sizes[name])
  await writeFile(join(folder,'check.json'),JSON.stringify(result,null,2)+'\n')
}finally{
  await browser.close()
  server.close()
}
