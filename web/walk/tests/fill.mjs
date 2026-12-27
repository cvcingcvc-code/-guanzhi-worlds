// Count overlapping samples from the real game's ink meshes. Diagnostic
// RGBA8 targets, one sample per pixel. These are not shader invocation
// counts, timings, or screenshots of a replacement game renderer.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/fill')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
await mkdir(out,{recursive:true})
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
import {Color,CustomBlending,DoubleSide,NoBlending,OneFactor,ShaderMaterial,WebGLRenderTarget} from 'three'
const signal=new AbortController().signal
const canvas=document.querySelector('#vista'),device=createDevice(canvas)
const {renderer,context:gl}=device
const direct=renderer.renderBufferDirect.bind(renderer),render=renderer.render.bind(renderer)
const materials=new Map()
let stage,scene,eye,phase=''
renderer.render=(s,c)=>{
  if(c.isPerspectiveCamera&&!renderer.getRenderTarget()){scene=s;eye=c}
  render(s,c)
}
renderer.renderBufferDirect=(c,s,g,m,o,group)=>{
  if(!phase)return direct(c,s,g,m,o,group)
  if(!g.attributes.ink||!m.uniforms?.reflectionPass)return
  const open=m.side===DoubleSide
  if(phase==='structure'&&open)return
  const key=phase+'-'+m.id
  if(!materials.has(key)){
    const depth=phase==='structure'||phase==='depth',last=phase==='last'
    const cut=open?'if(leaf&&dist<4.1&&fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y))>smoothstep(1.2,4.1,dist))discard;':''
    const rgb=open?'(leaf?vec3(0.,0.,1.):vec3(0.,1.,0.))':'vec3(1.,0.,0.)'
    const frag='varying vec3 wp;varying float surface;void main(){float dist=length(cameraPosition-wp);bool leaf=floor(surface+.5)==4.;'+cut+'gl_FragColor=vec4('+rgb+'/255.,1.);}'
    materials.set(key,new ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:frag,uniforms:m.uniforms,side:m.side,
      colorWrite:!depth,depthTest:phase!=='all',depthWrite:phase!=='all',
      blending:depth||last?NoBlending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor}))
  }
  return direct(c,s,g,materials.get(key),o,group)
}
function clear(){materials.forEach(m=>m.dispose());materials.clear();stage?.dispose()}
window.setup=async land=>{
  clear()
  stage=await createView(canvas,land,await loadModel(land,signal),signal,'auto','scene',device)
  window.pose=(name,hour,view,move,heat)=>{
    const images={}
    stage.setHour(hour)
    const w=new Walker(land)
    if(view){
      const [x,z,yaw,pitch]=view
      Object.assign(w,{x,z,yaw,pitch,eyes:true,face:yaw})
    }
    let boat
    if(name==='bridge'){
      boat=new Skiff('boat');boat.sail('canal')
      for(let i=0;i<84;i++)boat.update(.04,0,0)
    }
    stage.setQuality('auto')
    stage.draw(w,0,true,boat)
    if(move)for(let i=0;i<5;i++)stage.draw(w,.16,false,boat,'boat',true)
    const w0=canvas.width,h0=canvas.height
    if(heat)images.game=canvas.toDataURL('image/png')
    const target=new WebGLRenderTarget(w0,h0),n=w0*h0
    const colour=renderer.getClearColor(new Color()),alpha=renderer.getClearAlpha(),bg=scene.background
    renderer.setRenderTarget(target)
    renderer.setClearColor(0,0)
    scene.background=null
    renderer.autoClear=false
    const raw=new Uint8Array(n*4)
    const run=(action,pre)=>{
      renderer.clear()
      let first=0
      if(pre){phase=pre;render(scene,eye);first=renderer.info.render.calls}
      phase=action
      render(scene,eye)
      const {triangles,calls}=renderer.info.render
      renderer.readRenderTargetPixels(target,0,0,w0,h0,raw)
      const bins=[0,0,0,0,0,0,0,0,0]
      let solid=0,open=0,leaves=0,peak=0
      for(let i=0;i<raw.length;i+=4){
        solid+=raw[i];open+=raw[i+1];leaves+=raw[i+2]
        const total=raw[i]+raw[i+1]+raw[i+2]
        peak=Math.max(peak,total);bins[Math.min(8,total)]++
      }
      if(heat&&!pre&&action!=='last'){
        const image=document.createElement('canvas')
        image.width=w0;image.height=h0
        const ctx=image.getContext('2d')
        const pixels=ctx.createImageData(w0,h0)
        const palette=[[23,34,45],[97,157,154],[234,215,171],[239,171,97],[214,98,65],[137,43,50]]
        for(let i=0;i<raw.length;i+=4){
          const count=raw[i]+raw[i+1]+raw[i+2]
          const rgb=palette[count<4?count:count<8?4:5]
          const j=((h0-1-Math.floor(i/4/w0))*w0)*4+i%(w0*4)
          pixels.data[j]=rgb[0];pixels.data[j+1]=rgb[1];pixels.data[j+2]=rgb[2];pixels.data[j+3]=255
        }
        ctx.putImageData(pixels,0,0)
        images[action]=image.toDataURL('image/png')
      }
      return {solid,open,leaves,total:solid+open+leaves,peak,bins,triangles,calls,pre:first}
    }
    try{
      const all=run('all'),current=run('count'),structure=run('count','structure'),depth=run('count','depth'),last=run('last')
      return {images,w:w0,h:h0,all,current,structure,depth,last,err:gl.getError()}
    }finally{
      phase=''
      scene.background=bg
      renderer.setRenderTarget(null)
      renderer.setClearColor(colour,alpha)
      renderer.autoClear=true
      target.dispose()
    }
  }
}
window.done=()=>{clear();device.close()}`
const built=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/demo.js',built.outputFiles[0].contents],['/demo.html','<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./demo.js"></script>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const report={width,height,engine:browser.version(),frames:[]}
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/demo.html')
  await page.waitForFunction(()=>!!window.setup)
  const poses={
    river:{dock:['scene'],bridge:['night'],tea:['dusk',[-11.08,3.31,-1.431,.19]],bank:['dawn',[6.092,-.527,-1.29,-.015]]},
    snow:{court:['scene'],plum:['night',[-10.246,9.622,-1.811,-.058]],roof:['dawn',[-.73,-13.99,.132,-.67]]}
  }
  for(const [land,views] of Object.entries(poses)){
    await page.evaluate(world=>window.setup(world),land)
    for(const [name,[hour,eye]] of Object.entries(views))for(const moving of [false,true]){
      const {images,...row}=await page.evaluate(args=>window.pose(...args),[name,hour,eye,moving,process.env.HEAT==='1'])
      for(const [key,image] of Object.entries(images)){
        assert(image.startsWith('data:image/png;base64,'))
        await writeFile(out+'/'+name+(moving?'-move-':'-rest-')+key+'.png',Buffer.from(image.split(',')[1],'base64'))
      }
      report.frames.push({land,name,moving,...row})
      const {all,current,structure,depth,last,w,h}=row
      const samples=[all,current,structure,depth,last]
      console.log(name,moving?'move':'rest',w,h,samples.map(r=>Math.round(100*r.total/last.total)/100),current.calls,structure.pre)
      assert.equal(row.err,0)
      assert(last.total>0&&last.peak===1)
      for(const [i,s] of samples.entries()){
        assert(s.peak<255)
        assert.equal(s.bins.reduce((a,b)=>a+b,0),w*h)
        assert.equal(s.bins[0],last.bins[0])
        assert.equal(s.calls,current.calls)
        assert.equal(s.triangles,current.triangles)
        if(i)assert(s.total<=samples[i-1].total)
      }
      assert(depth.pre===current.calls&&structure.pre<=depth.pre)
    }
  }
  await page.evaluate(()=>window.done())
  assert.deepEqual(errors,[])
}finally{
  await writeFile(out+'/fill.json',JSON.stringify(report))
  await browser.close();server.close()
}
