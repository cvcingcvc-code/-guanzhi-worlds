/** Fixed mid-axis: geometric birds leave and re-enter, snow toggles. Compare with the unheld build. */
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {local,launch,fixture,diagnostics,base,open} from './serve.mjs'
const [out,legacy]=process.argv.slice(2)
assert(out&&legacy)
const sha=data=>createHash('sha256').update(data).digest('hex')
const http=await local({files:fixture()}),browser=await launch()
const timeline=[0,.32,2,4,6,7.999,8,8.1,12,19,20,21,21.01,23,26,28,29,31,33,39,58]
await mkdir(out,{recursive:true})
try{
  async function sample(id,path){
    const bundle=await readFile(path)
    const page=await browser.newPage({viewport:{width:816,height:639}})
    const errors=diagnostics(page)
    await page.route('**/index.js',r=>r.fulfill({body:bundle,contentType:'text/javascript'}))
    const info=await open(page,http.origin,{engine:'cpu',quality:'light',shot:'axis',auto:false,paused:true})
    assert(info.ok)
    const records=[]
    for(const weather of [0,.62]){
      await page.evaluate(v=>player.setWeather(v),weather)
      for(const t of timeline){
        const [uri,p]=await page.evaluate(sec=>{
          player.seek(sec)
          const s=player.getState()
          return [document.querySelector('canvas').toDataURL().split(',')[1],
             {t:sec,time:s.time,weather:s.weather,pose:s.pose,raster:s.raster,width:s.width,height:s.height}]
        },t)
        const png=Buffer.from(uri,'base64')
        p.png=sha(png)
        assert.equal(p.time,t)
        assert.equal(p.weather,weather)
        if(id==='held'){
          assert.equal(p.raster.reused,true)
          const phase=((t+9)%29+29)%29-9
          assert.equal(p.raster.triangles,Math.abs(phase)<8?9160:0)
        }
        if(weather===0&&[0,2,8,12,21,26,29].includes(t))
          await writeFile(join(out,id+'-'+t+'.png'),png)
        records.push(p)
      }
    }
    const still=t=>records.find(row=>!row.weather&&row.t===t).png
    assert.notEqual(still(0),still(2))
    assert.notEqual(still(0),still(8))
    assert.equal(still(0),still(29))
    assert.equal(still(0),still(58))
    assert.equal(still(8),still(19))
    assert.equal(still(8),still(21))
    assert.deepEqual(errors,[])
    await page.close()
    return {bundle:sha(bundle),records}
  }
  const first=await sample('old',legacy)
  const held=await sample('held',join(base,'index.js'))
  const errors=[]
  for(let i=0;i<held.records.length;i++){
    const p=held.records[i],q=first.records[i]
    for(const key of ['pose','width','height','time','weather'])assert.deepEqual(p[key],q[key])
    if(p.png!==q.png||p.raster.weatherPixels!==q.raster.weatherPixels)errors.push(i)
  }
  const record={date:new Date(),browser:browser.version(),manifest:sha(await readFile(join(base,'manifest.json'))),
                first,held,errors}
  await writeFile(join(out,'flight.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'})
  assert.deepEqual(errors,[])
  console.log(held.records.length,'matched frames at both weather levels across bird exit, re-entry and two loops')
}finally{await browser.close();http.close()}
