import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/wind')
await mkdir(out,{recursive:true})
const root=fileURLToPath(new URL('../src/',import.meta.url))
const code=async contents=>(await build({stdin:{contents,resolveDir:root},bundle:true,format:'esm',write:false})).outputFiles[0].contents
const {Breeze}=await import('data:text/javascript;base64,'+Buffer.from(await code("export * from './breeze'")).toString('base64'))
const salt=new Breeze(),down=new Breeze(),west=new Breeze()
salt.scatter('salt');down.scatter('tuft');west.scatter('tuft',-1)
assert.deepEqual([salt.gust,salt.lift],[down.gust,down.lift],'both metaphors must start in the same gust')
assert.deepEqual([west.gust,west.lift],[-down.gust,down.lift])
const average=(trial,key)=>trial.grains.slice(214).reduce((n,p)=>n+p[key],0)/(trial.grains.length-214)
for(let i=0;i<120;i++){
  for(const sim of [salt,down,west]){
    sim.advance(1/120)
    assert(sim.grains.every(p=>p.y>=0&&Number.isFinite(p.x+p.y+p.z)))
  }
}
assert(average(salt,'y')<.42&&average(down,'y')>1)
assert(average(down,'x')>average(west,'x')+.8)
assert(west.angle<0&&down.angle>0)
console.log('Average heights at one second',average(salt,'y').toFixed(3),average(down,'y').toFixed(3))
if(process.env.PHYSICS)process.exit(0)
const source=`import {windstage} from './windstage'
import {Breeze} from './breeze'
const v=windstage(document.querySelector('canvas'))
let snow=new Breeze()
window.show=kind=>{
  if(kind==='reset')snow=new Breeze()
  if(kind==='salt'||kind==='tuft')snow.scatter(kind)
  if(kind==='wind')snow.blow(-4,1)
  if(kind!=='reset')snow.advance(kind==='salt'?.31:.48)
  v.paint(snow)
}`
const files=new Map([
  ['/sample.html','<!doctype html><html lang="zh"><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script type="module" src="./test.js"></script>'],
  ['/test.js',await code(source)]
])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:630,height:428}})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/sample.html')
  for(const [w,h] of [[630,428],[373,242],[468,610]]){
    await page.setViewportSize({width:w,height:h})
    for(const kind of ['reset','salt','tuft','wind']){
      await page.evaluate(k=>window.show(k),kind)
      await page.screenshot({path:out+'/'+w+'-'+kind+'.jpg',quality:94})
    }
  }
  assert.deepEqual(errors,[])
  console.log('Rendered three window sizes, four particle states')
}finally{await browser.close();server.close()}
