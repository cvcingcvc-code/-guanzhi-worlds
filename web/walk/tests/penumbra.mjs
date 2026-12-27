// Measure a cast shadow using exactly the production sunlight, material,
// depth target, projection and comparison. Subtract a matching unshadowed
// readback, so that grain and the simulated skylight do not set the edge.
import assert from 'node:assert/strict'
import {local,launch,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {build} from 'esbuild'
const out=resolve(process.env.OUT||'.artifacts/walk/penumbra')
await mkdir(out,{recursive:true})
const script=`import {Scene,OrthographicCamera,WebGLRenderer} from 'three'
import {Kit,stone} from './kit'
import {lighting} from './light'
const canvas=document.querySelector('canvas')
const renderer=new WebGLRenderer({canvas,antialias:false})
const width=512,height=160,span=1.85
renderer.setSize(width,height)
const gl=renderer.getContext()
window.scan=(small,hour,winter)=>{
  const sun=lighting(winter?'snow':'river',small)
  sun.hour(hour)
  sun.uniforms.hero.value.set(7,7,7)
  const s=sun.uniforms.sun.value
  const world=new Scene(),floor=new Kit(sun.surface),overhang=new Kit(sun.surface)
  floor.slab(0,.68,0,28,28,0xab9989,stone);floor.finish()
  overhang.box(0,1.984,0,1,.048,1,0x382d22);overhang.finish()
  world.add(floor.group,overhang.group)
  const cx=-s.x*1.304/s.y,cz=-s.z*1.304/s.y
  const zoom=new OrthographicCamera(-span/2,span/2,span*height/width/2,-span*height/width/2,.05,18)
  zoom.position.set(cx,7,cz);zoom.up.set(0,0,-1);zoom.lookAt(cx,0,cz)
  function draw(){
    renderer.render(world,zoom)
    const px=new Uint8Array(width*height*4)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,px)
    if(gl.getError())throw Error('Shadow readback failed')
    return px
  }
  overhang.group.visible=false
  sun.bake(renderer,world)
  sun.uniforms.shadowOn.value=0
  const full=draw()
  sun.uniforms.shadowOn.value=1
  const bare=draw()
  overhang.group.visible=true
  sun.bake(renderer,world)
  overhang.group.visible=false
  const covered=draw()
  const profile=[],edge=[]
  let loss=0,dark=0
  for(let y=12;y<height-12;y++){
    let lo=0,hi=0
    const values=[]
    for(let x=0;x<width;x++){
      const idx=(y*width+x)*4
      const light=full[idx]+full[idx+1]+full[idx+2]
      const stop=covered[idx]+covered[idx+1]+covered[idx+2]
      const empty=bare[idx]+bare[idx+1]+bare[idx+2]
      loss=Math.max(loss,(light-empty)/Math.max(1,light))
      const shadow=(empty-stop)/Math.max(1,empty)
      values.push(shadow)
      if(x>218&&x<=294)hi+=shadow/76
      if(x<=32)lo+=shadow/33
    }
    dark+=hi/(height-24)
    const norm=values.map(v=>(v-lo)/Math.max(.005,hi-lo))
    const settle=t=>norm.findIndex((v,i)=>i>35&&v>=t)
    const soft=settle(.9)-settle(.1)
    const widthMm=soft*span*1000/width
    let step=0
    for(let j=51;j<189;j++)step=Math.max(step,Math.abs(norm[j]-norm[j-1]))
    edge.push({step,widthMm})
    if(y===height/2)profile.push(...norm.slice(62,166).map(v=>Math.round(v*100)))
  }
  floor.group.children[0].geometry.dispose()
  overhang.group.children[0].geometry.dispose()
  sun.surface.dispose();sun.vault.geometry.dispose();sun.vault.material.dispose();sun.dispose()
  const q=(name,f)=>edge.map(v=>v[name]).sort((a,b)=>a-b)[Math.floor(f*edge.length)]
  return {loss,dark,jump:q('step',.95),widthMm:q('widthMm',.5),profile}
}`
const code=await build({stdin:{contents:script,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const server=await local({files:new Map([['/pilot.html','<!doctype html><meta charset=utf-8><link rel=icon href=data:,><style>*{margin:0}</style><canvas></canvas><script type=module src="./pilot.js"></script>'],['/pilot.js',code.outputFiles[0].contents]])})
const browser=await launch(),report=[]
try{
  const page=await browser.newPage({viewport:{width:512,height:160}})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/pilot.html')
  await page.waitForFunction(()=>!!window.scan)
  for(const small of [true,false])for(const [hour,snow] of [['scene',false],['scene',true],['dawn',false],['dusk',false],['night',false]]){
    const id=(small?'small':'large')+'-'+(snow?'winter':hour)
    const sample=await page.evaluate(args=>window.scan(...args),[small,hour,snow])
    await page.screenshot({path:out+'/'+id+'.png'})
    const {loss,dark,jump,widthMm}=sample
    console.log(id,'self',loss.toFixed(3),'shadow',dark.toFixed(3),'jump',jump.toFixed(3),'width',Math.round(widthMm))
    report.push({id,...sample})
  }
  assert.deepEqual(errors,[])
  for(const {id,loss,dark,jump,widthMm} of report){
    assert(loss<.04,id+' false shadow on plane')
    assert(dark>.01,id+' no cast shadow')
    assert(widthMm>10&&widthMm<195,id+' soft edge width')
    assert(jump<.27,id+' staircase at edge')
  }
}finally{
  await writeFile(out+'/rays.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
