import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {MeshBasicMaterial} from 'three'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:"export * from './kit';export * from './river'",resolveDir:root},bundle:true,format:'esm',write:false})
const {Kit,riverStage}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
export const trees=new Kit(new MeshBasicMaterial())
riverStage(trees)
const near=trees.limbs
const unit=t=>Math.max(0,Math.min(1,t))
const p=(u,v,w)=>Math.sqrt(u*u+v*v+w*w)
let lens=10,sight=10,hull=10,close=0,rays=0,example,arm=50,best
// Distances from each camera segment to the cylinders that contain the
// trunk, large branches and primary forks. Check end caps separately.
let cover=9,hat=9
export function inspectEye({ex,ey,ez,x,y,z},vessel){
  const dx=ex-vessel.x,dz=ez-vessel.z
  const ca=Math.cos(vessel.course),sa=Math.sin(vessel.course)
  const bx=dx*ca+dz*sa,bz=dz*ca-dx*sa
  cover=Math.min(cover,Math.max(Math.abs(bx)-.99,Math.abs(bz+.938)-2.076,ey-1.769))
  hat=Math.min(hat,Math.max(Math.hypot(bx-.176,bz-1.167)-.54,ey-2.5))
  rays++
  const a=ex-x,b=ey-y,c=ez-z
  const den=a*a+b*b+c*c
  arm=Math.min(arm,Math.sqrt(den))
  for(const {a:start,axis:[u,v,w],len2,r} of near){
    if(start[0]>0?Math.max(ex,x)<start[0]-3:Math.min(ex,x)>start[0]+3)continue
    if(start[2]<Math.min(z,ez)-3||start[2]>Math.max(z,ez)+3||Math.max(ey,y)<start[1]-.4)continue
    const sx=start[0]-x,sy=start[1]-y,sz=start[2]-z
    const m=a*u+b*v+c*w,n=sx*u+sy*v+sz*w,k=sx*a+sy*b+sz*c
    const t=unit((k*len2-m*n)/Math.max(.00000001,den*len2-m*m))
    const s=unit((m*t-n)/len2)
    const d=unit((k+m*s)/den)
    const gap=p(a*d-sx-s*u,b*d-sy-s*v,c*d-sz-s*w)-r
    const h=unit((m-n)/len2)
    const clearance=p(a-sx-h*u,b-sy-h*v,c-sz-h*w)-r
    if(gap<0)close++
    if(gap<sight){sight=gap;example={eye:[ex,ey,ez],target:[x,y,z],start,d,axis:[u,v,w],r}}
    if(clearance<lens){lens=clearance;best={eye:[ex,ey,ez],target:[x,y,z],start,r}}
  }
}
export function inspectHull(x,y,z){
  if(Math.abs(x)<3.281||y<.48)return
  for(const {a:start,axis:[u,v,w],len2,r} of near){
    if(Math.abs(start[2]-z)>1.4||start[1]>y+.7||Math.abs(start[0]-x)>1.9)continue
    const sx=start[0]-x,sy=start[1]-y,sz=start[2]-z
    const t=unit(-(sx*u+sy*v+sz*w)/len2)
    hull=Math.min(hull,p(sx+t*u,sy+t*v,sz+t*w)-r)
  }
}
export function verifyCanopy(){
  console.log('Willows at water level',{rays,close,sight,lens,hull,arm,cover,hat})
  if(sight<.1||lens<.2)console.log({example,best})
  assert(hat>.12&&cover>.12)
  assert(rays>=152064&&close===0&&sight>.095&&lens>.138&&hull>.05)
}
