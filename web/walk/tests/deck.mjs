import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/deck')
await mkdir(out,{recursive:true})
const source=`import {createView} from './renderer'
import {loadModel} from './assets'
import {Skiff} from './boat'
import {Passage,headway} from './landing'
import {Walker} from './navigation'
const v=new Skiff('boat'),w=new Walker('river')
const signal=new AbortController().signal
const stage=await createView(document.querySelector('canvas'),'river',await loadModel('river',signal),signal)
window.shot=(steps,opts)=>{
 const s=new Skiff(opts.port||'boat')
 if(!opts.port)s.sail('canal')
 if(opts.port){
   s.passage=new Passage(opts.port,!opts.leave,opts.leave?-.244:opts.port==='boat'?1.2:-1.83)
   s.passage.advance(headway*opts.part)
 }
 for(let i=0;i<steps;i++)s.update(.04,0,0)
 Object.assign(s,opts)
 stage.dolly(0);if(opts.zoom)stage.dolly(opts.zoom)
 stage.draw(w,.042,false,s)
 return {x:s.x,z:s.z}
}
window.ready=true`
const js=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([
  ['/probe.html','<!doctype html><html lang=zh><link rel=icon href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script type=module src="./deck.js"></script></html>'],
  ['/deck.js',js.outputFiles[0].contents]
])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:process.env.PORTRAIT?{width:390,height:844}:{width:950,height:560},reducedMotion:'reduce'}),errors=diagnostics(page)
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,680))})
  await page.goto(server.origin+'/probe.html')
  await page.waitForFunction(()=>window.ready)
  for(const [name,n,p] of process.env.GANGWAY?['boat','canal'].flatMap(port=>
    [false,true].flatMap(leave=>(leave?[.22,.73]:[0,.26,.48,.71,.81,.95,1]).map(part=>
      [port+'-'+(leave?'out-':'in-')+Math.round(part*100),0,{port,leave,part}])))
    :process.env.LIMBS?[
      ['portal',91,{x:-.283,z:.009,yaw:1.571,pitch:.213}],['shoulder',133,{x:.35,z:-5.6,yaw:-1.702,pitch:.64}],
      ['inside',58,{x:.162,z:6.308,yaw:1.44,pitch:.213}],['cross',71,{x:.44,z:4.323,yaw:1.833,pitch:.213}],
      ['shoot',57,{x:.116,z:5.62,yaw:1.571,pitch:.64}],['lean',89,{x:1.596,z:.032,yaw:-1.571,pitch:.213}],
      ['hull',60,{x:-2.268,z:5.63,yaw:1.571,pitch:.213}],['low',50,{x:-2.268,z:4.82,yaw:1.833,pitch:-.043}],
      ['bend',48,{x:-2.147,z:6.84,yaw:1.177,pitch:.64}],['endtree',217,{x:2.83,z:-16.23,yaw:-.524,pitch:.64}]
    ]:process.env.SEATS?[
      ['forward',48,{eyes:true,yaw:0,pitch:.095}],
      ['toward',0,{eyes:true,yaw:3.12,pitch:-.105,zoom:1.74}],
      ['turn',0,{eyes:true,yaw:Math.PI,pitch:.095}],
      ['side',0,{eyes:true,yaw:-2.19,pitch:.095}],
      ['arch-inside',119,{eyes:true,yaw:Math.PI,pitch:.095}],
      ['reverse',180,{way:-1,eyes:true,yaw:Math.PI,pitch:.095}],
      ['oarsman',210,{way:-1,eyes:true,yaw:.12,pitch:.095}],
      ['arch-back',119,{way:-1,eyes:true,yaw:0,pitch:.095}],
      ['stern',108,{way:-1,eyes:true,yaw:-.33,pitch:.023}],
      ['cabin',51,{eyes:true,yaw:Math.PI,pitch:.531}]
    ]:process.env.SKYLINE?[
      ['approach',190,{yaw:-.03,pitch:.04,eyes:true,zoom:1.75}],
      ['tower',214,{yaw:-.39,pitch:-.294,eyes:true}],['far',221,{yaw:-.19,pitch:-.184}],
      ['return',0,{yaw:3.12,pitch:-.105,eyes:true,zoom:1.74}]
    ]:process.env.WAVES?[
      ['still',60,{yaw:.49,pitch:.365,power:0,phase:0}],['drive',60,{yaw:.49,pitch:.365,power:.93,phase:0}],
      ['dip',60,{yaw:.49,pitch:.365,power:.93,phase:1.34}],['dock',0,{yaw:1.2,pitch:.421,power:0}],
      ['rear',50,{yaw:3.1415,pitch:.088,power:0}],['away',25,{yaw:2.5,pitch:.24,power:0}],
      ['front',55,{yaw:0,eyes:true,pitch:.21,power:0}],['turn',120,{yaw:1.3,pitch:.235,power:0}],
      ['pier',77,{yaw:-.091,pitch:.241,power:0}],['bell',89,{yaw:0,pitch:.223,power:0}]
    ]:process.env.SCULL?[
    ['bridge',86,{}],['river',55,{}],['helm',53,{yaw:.41,pitch:.24,zoom:1.48}],
    ...[0,1,2,3,4].map(i=>['stroke'+i,71,{yaw:1.51,pitch:.068,phase:i*Math.PI/2,power:1,zoom:2.25}]),
    ['hand',64,{yaw:2.21,pitch:.026,zoom:2.25}],['landing',241,{yaw:2.84,pitch:.217}]
  ]:process.env.ANGLES?[
    ['reverse-bow',140,{way:-1,eyes:true,yaw:Math.PI,pitch:.095}],['stern',123,{eyes:true,yaw:Math.PI,pitch:.095}],
    ['across',123,{yaw:Math.PI/2,pitch:.4}],['trees',47,{yaw:Math.PI/2,pitch:.05}],
    ['quay',0,{yaw:1.13,pitch:.39}],['side-arch',143,{yaw:1.32,pitch:.21}],
    ['stern2',81,{yaw:-2.77,pitch:.61}],['far',197,{yaw:-1.7,pitch:.093}]
  ]:[
    ['pier',0,{}],['river',59,{}],['prow',65,{eyes:true,pitch:.096}],['bridge',86,{}],
    ['arch',122,{}],['through',157,{}],['end',249,{}],['return',172,{way:-1,yaw:Math.PI}],
    ['side',66,{yaw:.8,pitch:.291}]
  ]){
    const xy=await page.evaluate(([steps,opts])=>window.shot(steps,opts),[n,p])
    await page.screenshot({path:out+'/'+name+'.jpg',quality:93})
    console.log(name,Math.round(xy.x*10)/10,Math.round(xy.z*10)/10)
  }
  assert.deepEqual(errors,[])
}finally{server.close();await browser.close()}
