/** Render the original layer translations from a compressed GLB in a real WebGL2 canvas. */
import {launch,diagnostics,local} from './serve.mjs'
import {resolve,join} from 'node:path'
import {build} from 'esbuild'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [folder,dest,...names]=process.argv.slice(2)
const sha=b=>createHash('sha256').update(b).digest('hex')
const target=resolve(folder),out=resolve(dest)
await mkdir(out,{recursive:true})
const file=process.env.GZ_STAGE??'web/parts/stage.js'
const source=await readFile(file,'utf8')
const code=(await build({stdin:{contents:source,resolveDir:resolve('web/parts'),loader:'js'},format:'esm',target:'es2022',
  bundle:true,loader:{'.wasm':'base64'},minify:true,write:false})).outputFiles[0].contents
const test=new Map([['/test.html','<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>body{margin:0;background:#f2efe6}canvas{display:block}</style><canvas></canvas>'],['/stage.js',code]])
const server=await local({directory:target,files:test})
const browser=await launch()
const ratio=Number(process.env.GZ_DENSITY??1)
const report={ratio,browser:browser.version(),stage:sha(source),images:{},entries:{}}
try{
 const p=await browser.newPage({viewport:{width:900,height:940}})
 const errors=diagnostics(p)
 await p.goto(server.origin+'/test.html')
 await p.evaluate(async()=>{
   window.lib=await import('./stage.js')
   window.canvas=document.querySelector('canvas')
   window.st=new lib.Stage(canvas)
 })
 for(const name of (names.length?names:['bay','boat'])){
   report.entries[name]=await p.evaluate(async name=>{
     const rig=await lib.fetchStudy('./'+name+'.glb')
     st.install(rig)
     const poses=[]
     for(let frame=1;frame<=48;frame++){
       lib.moveLayers(rig,frame)
       poses.push(rig.layers.map(node=>node.position.toArray().map((v,j)=>v-node.userData.low[j])))
     }
     return {labels:rig.layers.map(o=>o.userData.label),poses}
   },name)
   const expected=JSON.parse(await readFile(join(process.env.GZ_RAW??'build/G01-raw',name,'motion.json')))
   const study=report.entries[name]
   assert.deepEqual(study.labels,expected.groups.map(g=>g.name))
   let max=0
   for(const [f,pose] of study.poses.entries())for(const [i,p] of pose.entries()){
     const original=expected.groups[i].translation[f]
     for(let j=0;j<3;j++)max=Math.max(max,Math.abs(p[j]-original[j]))
   }
   assert(max<.000003,'Motion disagrees with Blender')
   study.max_axis_motion_error_m=max
   const plan=name==='bay'?[['whole',7,null],['open',42,null],['tiles',7,7],['brackets',24,4],['door',42,2],['back',7,2]]:
           [['whole',7,null],['open',42,null],['ribs',7,4],['roof',24,5],['lantern',42,3]]
   for(const [key,frame,layer] of plan){
      const label=name+'-'+key
      const detail=await p.evaluate(({frame,layer,name,ratio,key})=>{
        const width=name==='bay'&&layer==null?560:744
        const height=layer==null?768:480
        canvas.style.width=width+'px'
        canvas.style.height=height+'px'
        st.resize(width*ratio,height*ratio)
        if(key==='back'){st.yaw=Math.PI;st.pitch=.1}
        st.draw(frame,layer)
        const stats=st.renderer.info.render
        return {width,height,triangles:stats.triangles,calls:stats.calls,err:st.renderer.getContext().getError()}
      },{frame,layer,name,ratio,key})
      assert.equal(detail.err,0)
      assert(detail.triangles>0)
      const shot=await p.locator('canvas').screenshot({path:join(out,label+'.png')})
      report.images[label]={...detail,sha256:sha(shot),frame,layer}
      console.log(label,detail.triangles,detail.calls)
   }
   await p.evaluate(()=>lib.releaseStudy(st.rig))
   report.entries[name].sha256=sha(await readFile(join(target,name+'.glb')))
 }
 await p.evaluate(()=>st.dispose())
 assert.deepEqual(errors,[])
 await writeFile(join(out,'review.json'),JSON.stringify(report,null,1)+'\n')
}finally{await browser.close();server.close()}
