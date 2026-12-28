/** Project a named moving part through the actual narrow view and the centred reference. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {Poses,Trail,start} from './trail.ts'

const [asset,catalogue,output,name,begin,finish,minHeight]=process.argv.slice(2)
const bytes=await readFile(asset)
const catalog=JSON.parse(await readFile(catalogue))
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
  bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const mural=gltf.scene.userData.mural
const trail=new Trail(mural)
const {subjects,key,minimumWidth}=catalog.paintings.find(p=>p.key===basename(asset,'.glb'))
const first=Number(begin??trail.first),last=Number(finish??trail.last)
assert.ok(first>=trail.first && last<=trail.last && first<=last)
const match=name?.startsWith('~')?new RegExp(name.slice(1)):null
const subjectsFound=mural.motion.filter(p=>match?match.test(p.name):p.name===name)
assert.ok(subjectsFound.length || !name,'Check the exact animated node name')
const camera=gltf.cameras[0].clone(),reference=camera.clone()
const mixer=new Poses(gltf)
const meshes=[]
for (const subject of subjectsFound) {
  gltf.scene.traverse(node=>{if(node.isMesh && gltf.parser.associations.get(node).nodes===subject.node) meshes.push(node)})
}
assert.equal(meshes.length,subjectsFound.length)
const proof={key,source:createHash('sha256').update(bytes).digest('hex'),frames:[trail.first,trail.last],
  projected:[first,last],subjects,minimumWidth,subject:name,meshes:subjectsFound.map(p=>p.name),views:{},samples:[]}
const screens=[[320,844],[390,844],[768,1024],[1440,900],[1920,1080]]
const crossed=new Map(),held=new Map()
const earlier=new Map()
for(const [w,h] of screens) {
  proof.views[w]={screen:[w,h],maxShift:0,maxLockDrift:0,tracked:{cropped:0,centresOutside:0},
    centred:{cropped:0,centresOutside:0}}
}
const round=n=>Number(n.toFixed(6))
const vector=new Vector3()
// Some mesh names include the supporting stem. An explicit optional world
// height in the first pose lets us inspect the bloom without its submerged tip.
const parts=new Map()
gltf.scene.updateMatrixWorld()
for (const mesh of meshes) {
  const ids=[]
  for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
    if(minHeight!==undefined && mesh.getVertexPosition(i,vector).applyMatrix4(mesh.matrixWorld).y<Number(minHeight)) continue
    ids.push(i)
  }
  assert.ok(ids.length)
  parts.set(mesh,ids)
}
if(minHeight!==undefined)
  proof.selected={minHeightM:Number(minHeight),points:[...parts.values()].map(ids=>ids.length)}
function measure(geometry,clip,frame,reading) {
  const a=(geometry.left-clip.left)/clip.span,b=(geometry.right-clip.left)/clip.span
  const y=(geometry.top-clip.top)/clip.height,z=(geometry.bottom-clip.top)/clip.height
  const margin=Math.min(a,1-b,y,1-z)
  reading.cropped+=Number(margin<0)
  const centre=(a+b)/2
  if(centre<0 || centre>1) reading.centresOutside++
  if(!reading.worst || margin<reading.worst.margin)
    reading.worst={frame,margin:round(margin),left:round(a),right:round(b),top:round(y),bottom:round(z)}
}
for(let frame=trail.first;frame<=trail.last;frame++) {
  const p={...start(),at:(frame-trail.first)/(trail.last-trail.first)}
  trail.set(reference,p,16/9)
  const anchor=trail.subject(p,subjects)
  const sample={frame,anchor:round(anchor)}
  let geometry
  if(meshes.length && frame>=first && frame<=last) {
    mixer.setTime((frame-trail.first)/mural.fps)
    gltf.scene.updateMatrixWorld()
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
    for(const [mesh,indices] of parts) for(const i of indices) {
      mesh.getVertexPosition(i,vector).applyMatrix4(mesh.matrixWorld).project(reference)
      const x=(1+vector.x)*.5,y=(1-vector.y)*.5
      left=Math.min(left,x)
      right=Math.max(right,x)
      top=Math.min(top,y)
      bottom=Math.max(bottom,y)
    }
    geometry={left,right,top,bottom}
    sample.landmark=[round(left),round(right),round(top),round(bottom)]
  }
  for(const [w,h] of screens) {
    const view=proof.views[w]
    const crop=options=>{
      trail.set(camera,options,w/h,subjects,minimumWidth)
      return {left:camera.view.offsetX/camera.view.fullWidth,span:camera.view.width/camera.view.fullWidth,
        top:camera.view.offsetY/camera.view.fullHeight,height:camera.view.height/camera.view.fullHeight}
    }
    const clip=crop(p)
    assert.ok(clip.left>=-1e-10 && clip.left+clip.span<=1+1e-10)
    if(w===1920) {
      assert.ok(reference.projectionMatrix.equals(camera.projectionMatrix))
      assert.ok(reference.matrixWorld.equals(camera.matrixWorld))
    }
    if(w===390) sample.viewport=[round(clip.left),round(clip.left+clip.span)]
    if(geometry) {
      measure(geometry,clip,frame,view.tracked)
      const span=Math.min(1,w/h*9/16)
      measure(geometry,{left:(1-span)/2,span,top:0,height:1},frame,view.centred)
    }
    if(earlier.has(w)) view.maxShift=Math.max(view.maxShift,Math.abs(earlier.get(w)-clip.left))
    earlier.set(w,clip.left)
    const a=crop({...p,pan:-1}),b=crop({...p,pan:1})
    assert.ok(Math.abs(a.left)<1e-10 && Math.abs(b.left+b.span-1)<1e-10)
    // Seize the same frame manually and check that neither continued travel nor
    // the automatic hint can move this chosen slice to a different subject.
    if(frame===first) {
      assert.equal(crop({...p,anchor}).left,clip.left)
      crossed.set(w,anchor)
    }
    if(crossed.has(w)) {
      const locked=crop({...p,anchor:crossed.get(w),pan:.29}).left
      if(!held.has(w)) held.set(w,locked)
      view.maxLockDrift=Math.max(view.maxLockDrift,Math.abs(held.get(w)-locked))
      assert.ok(view.maxLockDrift<1e-9)
    }
  }
  if(geometry || (frame-first)%6===0 || frame===last || subjects?.some(([n])=>n===frame)) proof.samples.push(sample)
}
await writeFile(output,JSON.stringify(proof,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(proof.views[390],null,2))
