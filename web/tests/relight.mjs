/** Use the same player and mesh in both runs. Supply only the named real alternative light maps. */
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {local,launch,base,fixture,diagnostics,open} from './serve.mjs'

const [out,shot,maps,platform='cpu',quality='light',w='896',...layers]=process.argv.slice(2)
const width=Number(w)
// A different visibility list must be paired with its own program as well as the supplied maps.
const variant=process.env.GZ_COMPARE_BUNDLE
const js=variant?await readFile(variant):null
// Reuse only a previously checked program comparison without redirected texture layers.
const prior=process.env.GZ_PRIOR_RUN
const baseline=process.env.GZ_PRIOR_BUNDLE
const manifest=process.env.GZ_PRIOR_ASSETS
if(prior)assert(js&&baseline&&manifest&&!layers.length)
assert(out&&['arch','stern','tea'].includes(shot)&&maps&&['cpu','webgl'].includes(platform))
assert(['light','standard'].includes(quality)&&width%16===0&&width>=320)
assert((js||layers.length) && layers.every(v=>['front','back','detail','sky'].includes(v))&&new Set(layers).size===layers.length)
const digest=v=>createHash('sha256').update(v).digest('hex')
const alt=quality==='light'?'-light':''
const routes={}
const mesh=process.env.GZ_COMPARE_MESH
if(mesh){
  assert(js&&!prior&&layers.includes('front'),'Pair geometry, viewer and primary light bake')
  const name=shot+alt+'.glb'
  const old=await readFile(join(base,'assets/river',name))
  const candidate=await readFile(mesh)
  const read=b=>{
    assert.equal(b.readUInt32LE(0),0x46546c67)
    assert.equal(b.readUInt32LE(4),2)
    assert.equal(b.readUInt32LE(8),b.length)
    const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
    const meta=g.asset.extras
    assert.equal(meta.quality,quality==='light'?'light':'fine')
    const triangles=g.meshes.flatMap(m=>m.primitives).reduce((a,p)=>a+g.accessors[p.indices].count/3,0)
    assert(triangles>0&&Number.isInteger(triangles))
    return {...meta,triangles}
  }
  const a=read(old),b=read(candidate)
  assert.deepEqual(a.camera,b.camera,'Cameras must be identical')
  assert.notEqual(a.source,b.source)
  routes[name]={path:mesh,old:digest(old),candidate:digest(candidate),size:[old.length,candidate.length],
    originalMesh:a,candidateMesh:b}
}
for(const layer of layers){
  const opt=layer==='sky'?'':alt
  const name=shot+'-'+layer+opt+'.webp'
  const path=layer==='detail'?join(maps,'detail','back'+opt+'.webp'):join(maps,layer+opt+'.webp')
  const a=await readFile(join(base,'assets/river',name)).catch(e=>{
    if(js&&layer==='detail'&&e.code==='ENOENT')return null
    throw e
  })
  const b=await readFile(path)
  routes[name]={path,old:a?digest(a):null,candidate:digest(b),size:[a?.length??0,b.length]}
}
const host=await local({files:fixture()})
const browser=await launch()
try{
  const analysis={date:new Date(),browser:browser.version(),shot,platform,quality,width,
    bundle:digest(await readFile(join(base,'index.js'))),glb:digest(await readFile(join(base,'assets/river',shot+alt+'.glb'))),
    routes,...(js?{variant:digest(js)}:{}),passes:{}}
  if(!layers.length)analysis.assets=digest(await readFile(join(base,'manifest.json')))
  await mkdir(out,{recursive:true})
  for(const mode of ['old','candidate']){
    if(mode==='old'&&prior){
      const data=await readFile(join(prior,'relight.json'))
      const previous=JSON.parse(data)
      for(const k of ['shot','platform','quality','width','browser','glb'])assert.equal(previous[k],analysis[k],k)
      assert.deepEqual(previous.routes,{})
      const assets=digest(await readFile(join(base,'manifest.json')))
      assert.equal(assets,digest(await readFile(manifest)))
      if(previous.assets)assert.equal(previous.assets,assets)
      assert.equal(previous.variant,digest(await readFile(baseline)))
      analysis.bundle=previous.variant
      analysis.assets=assets
      analysis.previous={date:previous.date,report:digest(data)}
      analysis.passes.old={}
      for(const label of ['mid','left','right']){
        const entry=previous.passes.candidate[label]
        assert.equal(entry.file,'candidate-'+label+'.png')
        const pixels=await readFile(join(prior,entry.file))
        assert.equal(digest(pixels),entry.sha256)
        const file='old-'+label+'.png'
        await writeFile(join(out,file),pixels,{flag:'wx'})
        analysis.passes.old[label]={...entry,file}
      }
      continue
    }
    const page=await browser.newPage({viewport:{width,height:width*9/16+157}})
    const errors=diagnostics(page)
    const switched=[]
    let program=0
    if(js&&mode==='candidate')await page.route('**/index.js',r=>{
      program++
      return r.fulfill({body:js,contentType:'text/javascript'})
    })
    if(mode==='candidate')for(const [name,source] of Object.entries(routes)){
      await page.route('**/river/'+name,async r=>{
        switched.push(name)
        await r.fulfill({path:source.path,contentType:name.endsWith('.glb')?'model/gltf-binary':'image/webp'})
      })
    }
    const ready=await open(page,host.origin,{shot,quality,engine:platform,auto:false,paused:true})
    assert(ready.ok,JSON.stringify(ready.errors))
    assert.equal(program,js&&mode==='candidate'?1:0)
    assert.deepEqual(switched.sort(),mode==='old'?[]:Object.keys(routes).sort())
    const frames={}
    for(const [label,x,y,z] of [['mid',0,0,0],['left',-1,.62,.45],['right',1,-.81,-.86]]){
      const state=await page.evaluate(p=>{
        player.setPose(p)
        player.seek(0)
        return player.getState()
      },{x,y,z})
      const file=mode+'-'+label+'.png'
      const pixels=await page.locator('canvas').screenshot({path:join(out,file),timeout:180000})
      const {time,pose,weather,level,engine,triangles,width,height,raster}=state
      // With changed geometry report both draw counts explicitly. Only the
      // drawing workload may differ, never the camera, renderer or atmosphere.
      const packet={time,pose,weather,level,engine,...(mesh?{}:{triangles}),width,height}
      assert(Number.isInteger(triangles)&&triangles>0)
      if(mode==='candidate')assert.deepEqual(packet,analysis.passes.old[label].settings)
      frames[label]={file,sha256:digest(pixels),settings:packet,raster,...(mesh?{drawnTriangles:triangles}:{})}
    }
    await page.evaluate(()=>player.destroy())
    assert.deepEqual(errors,[])
    analysis.passes[mode]=frames
    await page.close()
  }
  await writeFile(join(out,'relight.json'),JSON.stringify(analysis,null,2)+'\n',{flag:'wx'})
  console.log('Matched',shot,quality,platform,layers)
}finally{await browser.close();host.close()}
