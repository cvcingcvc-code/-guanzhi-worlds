/** Re-run the 32-page portrait spacing check across eight dimensions. */
import assert from 'node:assert/strict'
import {launch,diagnostics,local} from './serve.mjs'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const b=await launch()
const [idir,odir]=process.argv.slice(2)
const server=await local({directory:resolve(idir)})
await mkdir(odir,{recursive:true})
const sizes={small:[320,700],pocket:[390,844],low:[412,605],narrow:[320,581],near:[480,620],
             pad:[720,900],large:[1024,1280],tablet:[768,1024]}
const result={}
try{
 const page=await b.newPage({viewport:{width:320,height:700},isMobile:true,hasTouch:true,locale:'zh-CN'})
 const errors=diagnostics(page)
 await page.goto(server.origin+'/screen/index.html#defense/13')
 await page.evaluate(()=>document.fonts.ready)
 for(const [key,[width,height]] of Object.entries(sizes)){
  await page.setViewportSize({width,height})
  const state=await page.evaluate(async()=>{
   const captures=[]
   for(const route of ['defense','portfolio']){
    for(const [i,row] of routes[route].pages.entries()){
     seek(route,i)
     const box=page.getBoundingClientRect()
     const turn=at('#turn').getBoundingClientRect()
     const texts=[...document.querySelectorAll('#adjacent button:not([hidden]) span')].map(e=>e.scrollWidth-e.clientWidth)
     captures.push([route,i+1,...[box.y,box.width,box.height,Math.max(...texts),
       turn.bottom,at('#reading').getBoundingClientRect().bottom-at('footer').getBoundingClientRect().top].map(Math.round)])
    }
   }
   seek('defense',12)
   return captures
  })
  await page.evaluate(()=>Promise.all([page.decode(),...[...at('#reading').querySelectorAll('img')].map(el=>el.decode())]))
  await page.screenshot({path:odir+'/'+key+'-launch.png'})
  result[key]={width,height,state}
  const max=k=>Math.max(...state.map(row=>row[k]))
  console.log(key,Math.min(...state.map(row=>row[2])),max(3),max(4),max(5),max(6),max(7))
 }
 result.errors=errors
 await writeFile(odir+'/measure.json',JSON.stringify(result)+'\n')
 await page.close()
 assert.deepEqual(errors,[])
 for(const [size,out] of Object.entries(result)){
  if(size==='errors')continue
  assert.equal(out.state.length,32)
  for(const [deck,id,top,w,h,spill,turn,gap] of out.state){
   const key=size+' '+deck+' '+id
   assert(top>=0&&turn<=out.height&&gap<=-5,key+' margins')
   assert(spill<=0,key+' title')
   assert(w===out.width&&Math.abs(h-w*9/16)<=1,key+' aspect ratio')
  }
 }
}finally{await b.close();server.close()}
