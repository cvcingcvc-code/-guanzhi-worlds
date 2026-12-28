/** Local-only stage measurement or still review. A synchronous pixel read delimits GPU work. */
import {basename,dirname,join,resolve} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {arch,cpus,platform,release} from 'node:os'
import {MeshoptDecoder} from 'meshoptimizer'
import {local, launch, diagnostics} from '../tests/serve.mjs'

const [source,dest,mode='timing',...wanted]=process.argv.slice(2)
assert.ok(source && dest && ['timing','survey','edges','study'].includes(mode))
const site=resolve(source), prefix='/'+basename(site)+'/'
const manifest=await readFile(join(site,'manifest.json'))
const files=JSON.parse(manifest)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const models={}
const checks={}

// The pose is in world metres. Check projected vertices from the compressed file
// against the actual matrix the browser used, including the extreme camera angles.
async function figure(doc,bytes) {
  const shapes=[]
  await MeshoptDecoder.ready
  const base=28+bytes.readUInt32LE(12)
  for (const mesh of doc.meshes) {
    const ribbon=mesh.name.startsWith('披帛 · ')
    if (!ribbon && !/^持莲 · (初华|双环髻|花钿与耳坠|眉眼与唇|脸)$/.test(mesh.name)) continue
    for (const part of mesh.primitives) {
      const accessor=doc.accessors[part.attributes.POSITION]
      const ext=doc.bufferViews[accessor.bufferView].extensions.KHR_meshopt_compression
      assert.equal(ext.byteStride,12)
      const out=new Uint8Array(ext.count*ext.byteStride)
      const input=bytes.subarray(base+ext.byteOffset,base+ext.byteOffset+ext.byteLength)
      MeshoptDecoder.decodeGltfBuffer(out,ext.count,ext.byteStride,input,ext.mode)
      shapes.push({ribbon,xyz:new Float32Array(out.buffer)})
    }
  }
  assert.ok(shapes.length>=8)
  return state=>{
    const m=state.camera.clip, close=state.pose.zoom>0
    let left=1,top=1,right=0,bottom=0
    for (const {ribbon,xyz} of shapes) {
      if (close && ribbon) continue
      for (let i=0;i<xyz.length;i+=3) {
        const x=xyz[i],y=xyz[i+1],z=xyz[i+2]
        const w=m[3]*x+m[7]*y+m[11]*z+m[15]
        const px=.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12])/w
        const py=.5-.5*(m[1]*x+m[5]*y+m[9]*z+m[13])/w
        left=Math.min(left,px)
        right=Math.max(right,px)
        top=Math.min(top,py)
        bottom=Math.max(bottom,py)
      }
    }
    const margin=Math.min(left,top,1-right,1-bottom)
    assert.ok(margin>.015,JSON.stringify({pose:state.pose,margin}))
    return {close,left,top,right,bottom,margin}
  }
}
for (const [name,info] of Object.entries(files)) {
  const bytes=await readFile(join(site,name))
  assert.ok(bytes.length===info.bytes && sha(bytes)===info.sha256,name)
  if (name.endsWith('.glb')) {
    const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
    if (doc.scenes[0].extras.mural) continue
    const {counts,frame,study,layers,face}=doc.scenes[0].extras
    if(face && mode==='edges') checks[basename(name,'.glb')]=await figure(doc,bytes)
    models[basename(name,'.glb')]={name,bytes:bytes.length,frame,layers,study,face,stored:counts.triangles,
      expanded:counts.triangles+(counts.vegetation??0)-(counts.prototypes??0)}
  }
}
const keys=wanted.length?wanted:Object.keys(models)
assert.ok(keys.every(k=>Object.hasOwn(models,k)))
await mkdir(dest)
const server=await local({directory:dirname(site)})
const browser=await launch()
const report={mode, prefix, started:new Date().toISOString(),manifest:sha(manifest),models,
  browser:browser.version(),node:process.version,system:[platform(),release(),arch()],cpu:cpus()[0]?.model,
  method:'New browser contexts in one Chromium process, local HTTP. Ready after WebGL readPixels(1 × 1) at the first draw. No screenshot time included.',
  runs:[]}
const origin=server.origin+prefix
const round=v=>Math.round(v*10)/10
const desktop={viewport:{width:1440,height:900}}
const mobile={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}
const compact={viewport:{width:1120,height:768}}
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]

async function run(options,iteration) {
  const page=await browser.newPage(options)
  const errors=diagnostics(page), outside=[]
  page.setDefaultTimeout(180000)
  page.on('request',req=>{if (!req.url().startsWith(origin) && !/^(blob:|data:)/.test(req.url())) outside.push(req.url())})
  const first=server.requests.length
  const row={options,iteration,views:[]}
  const save=async name=>sha(await page.screenshot({path:join(dest,name+'.png'),fullPage:true,animations:'disabled'}))
  try {
    // dh:ready is dispatched synchronously, while the frame buffer still contains
    // the submitted frame. Waiting for a single pixel also waits for outstanding draws.
    await page.addInitScript(()=>{
      window.readings=[]
      window.begin=0
      window.addEventListener('dh:fallback',e=>{window.failed=e.detail})
      window.addEventListener('dh:ready',e=>{
        const submitted=performance.now()
        const canvas=document.querySelector('canvas')
        const gl=canvas.getContext('webgl2')
        const px=new Uint8Array(4)
        gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
        const now=performance.now()
        // The centre of a lattice may be a genuine opening. Check neighbouring
        // scan lines after timing, so an empty frame still fails the readback.
        let hit=px[3]>0
        for (const y of [.25,.5,.75]) {
          if (hit) break
          const line=new Uint8Array(canvas.width*4)
          gl.readPixels(0,Math.floor(canvas.height*y),canvas.width,1,gl.RGBA,gl.UNSIGNED_BYTE,line)
          hit=line.some((v,i)=>i%4===3 && v>0)
        }
        const ext=gl.getExtension('WEBGL_debug_renderer_info')
        window.readings.push({key:e.detail,submitMs:submitted-window.begin,readyMs:now-window.begin,
          gpuWaitMs:now-submitted,rgba:[...px],hit,glError:gl.getError(),driver:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)})
      })
    })
    const query=wanted.length?'?shot='+keys[0]:''
    await page.goto(origin+(files['outside.html']?'outside.html':'')+query)
    await page.evaluate(async()=>{window.viewer=await import('./folio.js');await document.fonts.ready})
    const visit=async key=>{
      const index=row.views.length
      if (index) {
        await page.evaluate(({key,study})=>{
          window.begin=performance.now()
          const trigger=study?document.getElementById('study'):document.querySelector('#shots [data-key="'+key+'"]')
          trigger.click()
        },{key,study:models[key].study})
      }
      await page.waitForFunction(i=>window.failed || window.readings.length>i,index)
      const data=await page.evaluate(i=>({failed:window.failed,frame:window.readings[i],stats:window.viewer.inspect()}),index)
      assert.ok(!data.failed,JSON.stringify({data,errors}))
      const name=data.frame.key
      if (key) assert.equal(name,key)
      assert.equal(data.stats.triangles,models[name].expanded)
      assert.equal(data.stats.bytes,models[name].bytes)
      assert.ok(data.stats.geometries>0 && data.frame.hit && data.frame.glError===0)
      if (!index) {
        const requests=server.requests.slice(first)
        assert.equal(requests.filter(r=>r.path.endsWith('.glb')).length,1)
        row.initial={key:name,uncompressed:requests.reduce((sum,r)=>sum+r.size,0),requests,
          transfer:await page.evaluate(()=>[...performance.getEntriesByType('resource'),...performance.getEntriesByType('navigation')]
            .reduce((sum,item)=>sum+item.transferSize,0))}
      }
      if(mode==='survey' || (mode==='timing' && iteration===1 && !index)) {
        data.screenshot=await save(name+'-'+options.viewport.width)
        if (models[name].face && mode==='survey') {
          data.close=await page.evaluate(async()=>{
            for (let i=0;i<8;i++)
              document.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'=',bubbles:true}))
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
            return window.viewer.inspect()
          })
          assert.equal(data.close.pose.zoom,1)
          data.close.screenshot=await save(name+'-close-'+options.viewport.width)
        }
      } else if (mode==='study' && models[name].study) {
        data.details=[]
        const underside = async (label,layer,keys)=>{
          const state=await page.evaluate(async ({layer,keys})=>{
            const press=key=>document.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
            press('Home')
            if (layer>=0) document.querySelector('#layers [data-layer="'+layer+'"]').click()
            keys.forEach(press)
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
            return window.viewer.inspect()
          },{layer,keys})
          assert.equal(state.pose.layer,layer)
          data.details.push({state,screenshot:await save(label)})
        }
        const right=Array(2).fill('ArrowRight')
        const down=n=>Array(n).fill('ArrowDown')
        await underside('tiles-below',6,[...right,...down(6)])
        await underside('tiles-edge',6,[...right,...down(2)])
        await underside('tiles-front',6,[...down(3)])
        await underside('support',-1,[...right,...down(2)])
        await underside('bracket',4,[...right,...down(2)])
      } else if (mode==='edges' && !models[name].study) {
        data.screenshot=await save(name+'-'+options.viewport.width)
        data.edges=[]
        const camera=[]
        for(const horizontal of ['ArrowLeft','ArrowRight'])
        for(const vertical of ['ArrowDown','ArrowUp'])
        for(const zoom of ['-','=']) {
          const state=await page.evaluate(async controls=>{
            const press=key=>document.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
            press('Home')
            for(let i=0;i<8;i++) controls.forEach(press)
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
            return window.viewer.inspect()
          },[horizontal,vertical,zoom])
          assert.ok(['x','y','zoom'].every(k=>Math.abs(state.pose[k])===1))
          const path=join(dest,name+'-'+horizontal+'-'+vertical+'-'+(zoom==='='?'in':'out')+'.png')
          const screenshot=sha(await page.locator('canvas').screenshot({path}))
          data.edges.push({pose:state.pose,eye:state.eye,camera:state.camera,framing:checks[name]?.(state),screenshot})
          camera.push([...state.camera.local,state.camera.yaw,state.camera.pitch])
        }
        data.range=Object.fromEntries(['rightM','upM','backM','yawDeg','pitchDeg'].map((k,i)=>{
          const samples=camera.map(a=>a[i])
          return [k,[Math.min(...samples),Math.max(...samples)]]
        }))
      }
      row.views.push(data)
      console.log(options.viewport.width,iteration,name,round(data.frame.readyMs),'ms,',data.stats.triangles,'tris')
      return name
    }
    const home=await visit(wanted.length?keys[0]:undefined)
    if (iteration===1 && options!==mobile) {
      for (const key of keys) if (key!==home) await visit(key)
      if (mode==='timing') {
        const active=await page.evaluate(()=>window.viewer.inspect())
        if (active.layers.length>1) {
          row.split=await page.evaluate(async()=>{
            const begin=performance.now()
            document.getElementById('spread').click()
            let count=0
            do {
              await new Promise(resolve=>requestAnimationFrame(resolve))
              count++
            } while (window.viewer.inspect().moving && count<240)
            const gl=document.querySelector('canvas').getContext('webgl2')
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
            return {ms:performance.now()-begin,callbacks:count,state:window.viewer.inspect()}
          })
          assert.equal(row.split.state.pose.split,1)
        }
      }
    }
    row.end=await page.evaluate(()=>{window.viewer.destroy();return window.viewer.inspect()})
    assert.ok(!row.end.geometries && !row.end.textures && !row.end.triangles && !row.end.bytes)
    assert.deepEqual(errors,[])
    assert.deepEqual(outside,[])
    report.runs.push(row)
    await writeFile(join(dest,'measure.json'),JSON.stringify(report,null,2)+'\n')
  } catch(error) {
    console.error(errors, outside)
    throw error
  } finally {await page.close()}
}

try {
  if(mode==='timing') {
    for(let i=1;i<=3;i++) {
      await run(desktop,i)
      await run(mobile,i)
    }
    report.summary={}
    for (const {viewport} of [desktop,mobile]) {
      const rows=report.runs.filter(r=>r.options.viewport.width===viewport.width)
      report.summary[viewport.width]={coldMedianMs:round(median(rows.map(r=>r.views[0].frame.readyMs))),
        payloadBytes:rows[0].initial.uncompressed, transferBytes:rows[0].initial.transfer}
    }
  } else await run(compact,1)
  report.ended=new Date().toISOString()
  await writeFile(join(dest,'measure.json'),JSON.stringify(report,null,2)+'\n')
  console.log('OK',mode,report.summary??'')
} finally {await browser.close();server.close()}
