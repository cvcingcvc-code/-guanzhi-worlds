// Orthographic checks on the two index ranges SHIPPED with the game.
// Deliberately independent of a browser or graphics driver. Compare occupancy
// under identical projections. These plates are not screenshots or FPS samples.
import assert from 'node:assert/strict'
import {crc32,deflateSync} from 'node:zlib'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {readStudy} from './read-study.mjs'

const root=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
const out=resolve(process.env.OUT||'.artifacts/walk/model-profile')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const disk=(name,bytes)=>writeFile(join(out,name),bytes)
await mkdir(out,{recursive:true})
const obj=async name=>{
 const file=join(root,'art',name+'.bin'),raw=await readFile(file)
 const unpack=await readStudy(file)
 const n=unpack.readUInt16LE(0),close=unpack.readUInt32LE(4),far=unpack.readUInt32LE(8)
 assert(n&&close&&far&&close%3===0&&far%3===0)
 assert.equal(unpack.length,12+n*10+2*(close+far))
 const index=new Uint16Array(close+far),points=new Float64Array(n*3),ink=new Uint8Array(n*4)
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(a=>-a)
 for(let i=0;i<n;i++){
  const off=12+i*10
  for(let k=0;k<3;k++){
   const v=unpack.readInt16LE(off+2*k)/2000
   lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)
   points[i*3+k]=v
  }
  for(let k=0;k<4;k++)ink[i*4+k]=unpack[off+6+k]
 }
 for(let i=0;i<index.length;i++){
  const j=unpack.readUInt16LE(12+10*n+2*i)
  assert(j<n); index[i]=j
 }
 const near=index.subarray(0,close),distant=index.subarray(close)
 const end=12+10*n+2*close
 if(process.env.OLD_MESH){
   const before=join(process.env.OLD_MESH,'art',name+'.bin')
   if(name==='boat')assert((await readFile(before)).equals(raw),'boat changed')
   const other=await readStudy(before)
   assert(other.subarray(0,8).equals(unpack.subarray(0,8))&&other.subarray(12,end).equals(unpack.subarray(12,end)),'near mesh changed')
 }
 const byMaterial=ix=>{
  const groups={}
  for(let i=0;i<ix.length;i+=3){
   const t=ink[ix[i]*4+3]
   assert(t===ink[ix[i+1]*4+3]&&t===ink[ix[i+2]*4+3])
   groups[t]=(groups[t]??0)+1
  }
  return groups
 }
 return {name,points,ink,n,near,distant,info:{lo,hi,n,faces:[near.length/3,distant.length/3],
  surface:[byMaterial(near),byMaterial(distant)],packed:raw.length,bytes:unpack.length,
  vertices:digest(unpack.subarray(12,12+10*n)),closeMesh:digest(unpack.subarray(12,end)),sha256:digest(raw),compared:!!process.env.OLD_MESH}}
}
const rad=Math.PI/180
function projection(model,yaw,elevation,size){
 const {points,n}=model,X=new Float64Array(n),Y=new Float64Array(n),Z=new Float64Array(n)
 const s=Math.sin(yaw*rad),c=Math.cos(yaw*rad),u=Math.sin(elevation*rad),v=Math.cos(elevation*rad)
 let left=Infinity,right=-left,top=left,bottom=-top
 for(let i=0;i<n;i++){
  const x=points[3*i],y=points[3*i+1],z=points[3*i+2],d=s*x+c*z
  X[i]=c*x-s*z;Y[i]=u*d-v*y;Z[i]=v*d+u*y
  left=Math.min(X[i],left);right=Math.max(X[i],right)
  top=Math.min(top,Y[i]);bottom=Math.max(bottom,Y[i])
 }
 const scale=size/Math.max(right-left,bottom-top)
 const w=Math.ceil((right-left)*scale)+8,h=Math.ceil((bottom-top)*scale)+8
 for(let i=0;i<n;i++){X[i]=4+scale*(X[i]-left);Y[i]=4+scale*(Y[i]-top)}
 return {X,Y,Z,w,h,scale}
}
function render(model,q,idx,detail=false){
 const {X,Y,Z,w,h,scale}=q,{ink}=model
 const depth=new Float64Array(w*h).fill(-1e10),visible=new Uint8Array(w*h),colors=new Uint8ClampedArray(w*h*3)
 const edge=detail?new Uint8ClampedArray(w*h):null
 for(let j=0;j<idx.length;j+=3){
  const a=idx[j],b=idx[j+1],c=idx[j+2]
  const ax=X[a],ay=Y[a],bx=X[b],by=Y[b],cx=X[c],cy=Y[c]
  const dx1=bx-ax,dy1=by-ay,dz1=(Z[b]-Z[a])*scale,dx2=cx-ax,dy2=cy-ay,dz2=(Z[c]-Z[a])*scale
  const det=dx1*dy2-dy1*dx2
  if(Math.abs(det)<1e-7)continue
  const L=Math.ceil(Math.min(ax,bx,cx)-.5),R=Math.floor(Math.max(ax,bx,cx)-.5)
  const T=Math.ceil(Math.min(ay,by,cy)-.5),B=Math.floor(Math.max(ay,by,cy)-.5)
  const nx=dy1*dz2-dy2*dz1,ny=dz1*dx2-dz2*dx1,nz=det
  const n=Math.sqrt(nx*nx+ny*ny+nz*nz)
  const lambert=Math.max(0,Math.sign(nz)*(-.41*nx-.78*ny+.47*nz)/n)
  const shade=ink[a*4+3]===2?1:.75+.42*lambert
  const one=detail?Math.abs(det)/Math.hypot(cx-bx,cy-by):0
  const two=detail?Math.abs(det)/Math.hypot(dx2,dy2):0
  const three=detail?Math.abs(det)/Math.hypot(dx1,dy1):0
  for(let y=T;y<=B;y++)for(let x=L;x<=R;x++){
    const l=((x+.5-ax)*dy2-(y+.5-ay)*dx2)/det
    const m=((y+.5-ay)*dx1-(x+.5-ax)*dy1)/det
    const r=1-l-m
    if(l< -1e-9||m< -1e-9||r< -1e-9)continue
    const key=y*w+x,z=r*Z[a]+l*Z[b]+m*Z[c]
    if(z<=depth[key])continue
    visible[key]=1;depth[key]=z
    for(let k=0;k<3;k++)colors[key*3+k]=shade*(r*ink[a*4+k]+l*ink[b*4+k]+m*ink[c*4+k])
    if(detail)edge[key]=255*Math.min(1,Math.max(0,1.05-Math.min(r*one,l*two,m*three)))
  }
 }
 return {colors,visible,edge}
}
function compare(q,high,low){
 const {w,h}=q
 let inside=0,lost=0,added=0,abs=0
 for(let i=0;i<w*h;i++){
  if(high.visible[i]&&low.visible[i]){
    inside++
    for(let k=3*i;k<3*i+3;k++)abs+=Math.abs(high.colors[k]-low.colors[k])
  }else if(high.visible[i])lost++
  else if(low.visible[i])added++
 }
 const union=inside+lost+added
 assert(union>0)
 return {near:inside+lost,far:inside+added,lost,added,disagreePct:Math.round((lost+added)*1e5/union)/1e3,
  commonMeanRGBError:Math.round(abs/inside/3*100)/100}
}
function png(q,pixel){
 const {w,h}=q,rgba=Buffer.alloc((w*4+1)*h)
 const header=Buffer.alloc(13)
 header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=6
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const at=y*(w*4+1)+1+4*x
  const v=pixel(y*w+x)
  if(!v)continue
  for(let k=0;k<3;k++)rgba[at+k]=Math.max(0,Math.min(255,Math.round(v[k])))
  rgba[at+3]=255
 }
 function chunk(t,data){
  const b=Buffer.alloc(data.length+12)
  b.writeUInt32BE(data.length);b.write(t,4);data.copy(b,8)
  b.writeUInt32BE(crc32(b.subarray(4,-4)),b.length-4)
  return b
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
  chunk('IDAT',deflateSync(rgba)),chunk('IEND',Buffer.alloc(0))])
}
async function images(key,q,high,low){
 const fill=(frame,wire)=>png(q,i=>{
   if(!frame.visible[i])return
   const at=3*i
   if(!wire)return frame.colors.subarray(at,at+3)
   const v=frame.edge[i]/255
   return [53+165*v,87+137*v,82+111*v]
 })
 await disk(key+'-near.png',fill(high,false))
 await disk(key+'-far.png',fill(low,false))
 await disk(key+'-dense.png',fill(high,true))
 await disk(key+'-sparse.png',fill(low,true))
 await disk(key+'-change.png',png(q,i=>high.visible[i]?(low.visible[i]?[68,96,89]:[185,55,28]):low.visible[i]?[222,153,31]:null))
}
const report={method:'Shared vertices. Matched orthographic image, both triangle sides, no game shader. Pixel centre, no antialiasing. Difference percent is XOR divided by union. Mean RGB error on overlap only, illustrative flat light. Not frame time.',models:[]}
for(const [name,yaw] of [['boat',35],['bay',-26]]){
 const model=await obj(name)
 const entry={name,...model.info,views:[]}
 for(const size of [96,256,512])for(const pitch of [5,25])for(let a=0;a<360;a+=30){
  const q=projection(model,a,pitch,size)
  const h=render(model,q,model.near),l=render(model,q,model.distant)
  entry.views.push({size,pitch,yaw:a,...compare(q,h,l)})
 }
 const worst=[...entry.views].sort((a,b)=>b.disagreePct-a.disagreePct)[0]
 console.log(name,entry.faces,worst)
 for(const [tag,angle,tilt,span] of [['plates',yaw,17,1350],['worst',worst.yaw,worst.pitch,625]]){
   const q=projection(model,angle,tilt,span)
   await images(name+'-'+tag,q,render(model,q,model.near,true),render(model,q,model.distant,true))
 }
 report.models.push(entry)
}
await disk('profiles.json',JSON.stringify(report,null,2)+'\n')
for(const entry of report.models){
 const bay=entry.name==='bay'
 assert(entry.views.length===72)
 assert(entry.faces[1]<entry.faces[0]/4,entry.name+' far triangle count')
 assert(entry.packed<=(bay?105000:181000),entry.name+' wire size')
 assert(Math.max(...entry.views.map(v=>v.disagreePct))<=(bay?6.5:6),entry.name+' silhouette loss')
}
