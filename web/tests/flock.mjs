/** Verify actual posed vertex positions against Blender's separate evaluated meshes. */
import { build } from 'esbuild'
import { readFile,writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve,join } from 'node:path'
import * as T from 'three'

const [src,bin,out]=process.argv.slice(2)
if(!out)throw new Error('Usage: node web/tests/flock.mjs build/geo/S85 build/birds/flock.bin build/flight-check.json')
const module=resolve(out+'.mjs')
await build({entryPoints:['web/src/flock.ts'],format:'esm',platform:'node',bundle:true,outfile:module})
const {flight}=await import(pathToFileURL(module))
const data=await readFile(bin)
const pose=flight(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
const scene=JSON.parse(await readFile(join(src,'scene.json')))
const raw=await readFile(join(src,'positions.f32'))
const xyz=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
const meshes=scene.meshes.filter(m=>m.group.startsWith('36'))
const bird=pose.flock
const g=bird.geometry
const info=JSON.parse(await readFile(bin.replace('.bin','.json')))
if(info.source!==scene.sha256||scene.frame!==84||meshes.length!==15||bird.count!==5)throw new Error('Wrong source')
pose.position(0)
bird.updateMatrixWorld(true)
const probe=new T.Mesh(g,bird.material)
const part=new T.Matrix4()
const p=new T.Vector3(),q=new T.Vector3()
const report={test:'positions at frame 84, metres',project:scene.sha256,mesh:info.sha256,max:0,vertices:0,objects:[]}
for(let i=0;i<5;i++) {
  const rig=info.rigs[i]
  bird.getMatrixAt(i,part)
  bird.getMorphAt(i,probe)
  let index=0
  for(const name of [rig.body,...rig.wings]){
    const item=meshes.find(m=>m.name===name)
    let drift=0
    for(let j=0;j<item.n;j++){
      probe.getVertexPosition(index++,p)
      p.applyMatrix4(part).applyMatrix4(bird.matrixWorld)
      q.fromArray(xyz,3*(item.v+j))
      drift=Math.max(drift,p.distanceTo(q))
    }
    report.vertices+=item.n
    report.objects.push({name,drift})
    report.max=Math.max(report.max,drift)
  }
}
if(report.max>.00015||report.vertices!==info.vertices*5)throw new Error('World-space error '+JSON.stringify(report))
const path=new Set(),shape=new Set()
for(let i=1;i<=168;i++){
  pose.position((i-84)/24)
  if(!bird.visible)throw new Error('Flock invisible at '+i)
  for(let j=0;j<5;j++){
    bird.getMorphAt(j,probe)
    const weights=probe.morphTargetInfluences
    if(Math.abs(weights.reduce((a,b)=>a+b,0)-1)>1e-6||weights.some(v=>v<0||v>1))throw new Error('Wing detached')
    bird.getMatrixAt(j,part)
    if(!part.elements.every(Number.isFinite))throw new Error('Invalid pose')
    path.add(String(part.elements));shape.add(String(weights))
  }
}
report.uniquePositions=path.size
report.uniqueBeats=shape.size
if(path.size!==840||shape.size<800)throw new Error('Unmoving pose')
pose.dispose()
await writeFile(out,JSON.stringify(report,null,2)+'\n')
console.log('rig',report.max,report.vertices,path.size,shape.size)
