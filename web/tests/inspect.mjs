/** Exercise the distributed bundle and photograph actual canvas regions, including browser compositing. */
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {local,launch,diagnostics,fixture,open} from './serve.mjs'
import assert from 'node:assert/strict'
const [dest,shot='axis',quality='standard',w='1024',test='dolly',engine='webgl']=process.argv.slice(2)
const width=Number(w),height=Math.ceil(width*9/16)+165
const server=await local({files:fixture()}),browser=await launch()
try{
  const page=await browser.newPage({viewport:{width,height}})
  const errors=diagnostics(page)
  const info=await open(page,server.origin,{shot,quality,engine,paused:true,auto:false})
  console.log('Open',shot,quality,info.ok,info.bytes,info.elapsed,info.errors)
  assert.ok(info.ok)
  const report={browser:browser.version(),options:{width,shot,quality,test},info,frames:[]}
  await mkdir(dest,{recursive:true})
  const entries=test==='weather'?[['mid',0,0,0,0],['left',0,0,0,.48],['right',0,0,0,1]]:
    [['mid',0,0,0],['left',-1,.62,.45],['right',1,-.81,-.86]]
  for(const [name,x,y,z,amount] of entries){
    const frame=await page.evaluate(async({x,y,z,amount})=>{
      if(amount!==undefined)player.setWeather(amount)
      player.setPose({x,y,z})
      const gl=player.getState().engine==='cpu'?null:document.querySelector('canvas').getContext('webgl2')
      const dbg=gl?.getExtension('WEBGL_debug_renderer_info')
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      return {...player.getState(),glError:gl?.getError()??0,gpu:gl?dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):"CPU · Wasm"}
    },{x,y,z,amount})
    assert.equal(frame.glError,0)
    report.frames.push({name,...frame})
    if(name==='mid')await page.locator('.gz-viewer').screenshot({path:join(dest,'component.png')})
    await page.locator('canvas').screenshot({path:join(dest,name+'.png')})
  }
  report.destroy=await page.evaluate(()=>{player.destroy();return player.getState()})
  assert.deepEqual(errors,[])
  await writeFile(join(dest,'browser.json'),JSON.stringify({...report,requests:server.requests},null,2)+'\n')
  console.log('OK',info.calls,info.triangles)
}finally{await browser.close();server.close()}
