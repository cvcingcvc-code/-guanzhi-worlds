// The exhibition has three carefully framed views per world. For free movement, use
// the two complete study models instead. Preserve their mesh transforms and baked AO.
import {readFile,writeFile} from 'node:fs/promises'
import {deflateSync} from 'node:zlib'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import {Color, Vector3} from 'three'
// GWZ1 wraps the same dual-range model. Delta-code each of its ten
// vertex byte planes and then the index stream. The nearest and distant
// draws still share all vertices. The wire representation is reversible.
export function packStudy(source){
  const n=source.readUInt16LE(0),start=12+10*n
  const delta=Buffer.alloc(source.length)
  source.copy(delta,0,0,12)
  for(let j=0;j<10;j++){
    let last=0
    for(let i=0;i<n;i++){
      const value=source[12+i*10+j]
      delta[12+j*n+i]=value-last
      last=value
    }
  }
  let last=0
  for(let i=start;i<source.length;i+=2){
    const index=source.readUInt16LE(i)
    delta.writeUInt16LE((index-last)&65535,i)
    last=index
  }
  const prefix=Buffer.alloc(8)
  prefix.write('GWZ1')
  prefix.writeUInt32LE(source.length,4)
  return Buffer.concat([prefix,deflateSync(delta,{level:9})])
}

// Each chamfer of the octagonal window has two narrow, outward-sloping
// faces meeting on a ridge. Project these to a single strip between their
// feet. Adjacent rods may meet at a welded apex. Use the ridge direction,
// not connectivity alone, to recover each pair of corners.
function chamfers(xyz,faces){
  const rims=new Map(),axes=new Map(),far=[]
  const depth=i=>xyz[3*i+2]
  for(let i=0;i<faces.length;i+=3){
    const tri=faces.slice(i,i+3),peak=Math.max(...tri.map(depth))
    const top=tri.filter(v=>depth(v)===peak)
    if(top.length===3)continue
    if(top.length===2)axes.set(top.sort((a,b)=>a-b).join('/'),top)
    for(const v of top){
      if(!rims.has(v))rims.set(v,new Set())
      for(const k of tri)if(depth(k)<peak)rims.get(v).add(k)
    }
  }
  for(const [a,b] of axes.values()){
    const dx=xyz[b*3]-xyz[a*3],dy=xyz[b*3+1]-xyz[a*3+1]
    const edge=v=>{
      const x=i=>xyz[i*3]-xyz[v*3],y=i=>xyz[i*3+1]-xyz[v*3+1]
      const across=i=>x(i)*dy-y(i)*dx
      const side=[...rims.get(v)].filter(i=>Math.abs(x(i)*dx+y(i)*dy)<.00006)
      if(side.length!==2)throw Error('Incomplete octagonal window')
      return side.sort((i,j)=>across(i)-across(j))
    }
    const [l,r]=edge(a),[u,v]=edge(b)
    far.push(l,r,u,u,r,v)
  }
  if(!far.length)throw Error('Window chamfers not found')
  return far
}

// The eave is a field of disconnected tiles. Their individual cost is
// below a general decimator's pruning threshold. Sample a continuous curved
// backing from existing pan vertices and keep the actual glazed end tiles.
// A rear seam or the centre of a pan may contribute the closest sample.
function tileField(vertices,samples,coarse){
  if(!samples.length)throw Error('Missing glazed pans')
  const values=axis=>samples.map(i=>vertices[4*i+axis])
  const xs=values(0),zs=values(2),left=Math.min(...xs),right=Math.max(...xs)
  const back=Math.min(...zs),front=Math.max(...zs)
  const pick=(x,z)=>{
    let best=Infinity,index
    for(const i of samples){
      const d=(x-vertices[4*i])**2+(z-vertices[4*i+2])**2
      if(d<best){best=d;index=i}
    }
    if(best>.11)throw Error('Gap in roof grid')
    return index
  }
  // Twenty runs. Sample the lip and trough separately. At some edges
  // the nearest surviving vertex serves both. Omit collapsed triangles.
  const columns=40,tiers=3
  let last
  for(let j=0;j<=tiers;j++){
    const row=Array.from({length:columns+1},(_,i)=>pick(left+(right-left)*i/columns,back+(front-back)*j/tiers))
    if(last)for(let i=0;i<columns;i++){
      if(last[i]!==last[i+1])coarse.push(last[i],row[i],last[i+1])
      if(row[i]!==row[i+1])coarse.push(last[i+1],row[i],row[i+1])
    }
    last=row
  }
}

// Outward face areas in assembled bay metres (twice the projected area).
// Keep large painted panels and downward faces visible from the courtyard.
function facade(m,xyz,body,simple){
  const take=(list,keep)=>{
    const out=[]
    for(let i=0;i<list.length;i+=3){
      const a=list[i]*3,b=list[i+1]*3,c=list[i+2]*3
      const x=xyz[b]-xyz[a],y=xyz[b+1]-xyz[a+1],z=xyz[b+2]-xyz[a+2]
      const h=xyz[c]-xyz[a],k=xyz[c+1]-xyz[a+1],l=xyz[c+2]-xyz[a+2]
      if(keep(y*l-z*k,z*h-x*l,x*k-y*h,a,b,c))out.push(list[i],list[i+1],list[i+2])
    }
    return out
  }
  if(m.name.startsWith('02_'))return body
  if(m.name.startsWith('05_'))return take(body,(x,y,z)=>z>.021||-y>.035||Math.abs(x)>.11)
  if(m.name.startsWith('06_'))return take(body,(x,y,z)=>z>0||-y>.0027||Math.abs(x)>.004)
  if(m.name.startsWith('08_'))return take(body,(_x,_y,_z,a,b,c)=>Math.max(xyz[a+2],xyz[b+2],xyz[c+2])>3.55)
  if(!m.name.startsWith('03_'))return simple
  if(['鎏金','gold','泥金','bronze'].includes(m.material.name)){
    const gilt=take(simple,(_x,y,z)=>z>.001||-y>.01)
    return gilt.length?gilt:simple
  }
  if(!['丹砂','朱髹'].includes(m.material.name))return simple
  const rails=take(simple,(x,y,z)=>z>0||Math.abs(x)>.006||Math.abs(y)>.006)
  const known=new Set(),include=(a,b,c)=>{
    const key=[a,b,c].sort((p,q)=>p-q).join('/')
    if(known.has(key))return false
    known.add(key)
    return true
  }
  for(let i=0;i<rails.length;i+=3)include(rails[i]*3,rails[i+1]*3,rails[i+2]*3)
  return rails.concat(take(body,(_x,_y,z,a,b,c)=>z>.008&&include(a,b,c)))
}

// The six central door leaves have thin strips in front of a solid backing.
// A single error budget for the entire facade removes even the long rails.
// Split out their outward shells, preserving the original cuts and baked
// colours. The sides project in front of the screen at oblique angles.
// Bounds below are in the assembled bay's local metres (v3/joinery.py).
function tracery(mesh,xyz,input){
  const corners=mesh.material.name==='wood'
  const rest=[],close=[],far=[]
  const inSash=i=>{
    const y=xyz[i+1],z=xyz[i+2]
    return z> -2.32&&z< -2.248&&Math.abs(xyz[i])<2.84&&
      ((y>2.49&&y<5.58)||(y>6.26&&y<7.05))
  }
  for(let i=0;i<input.length;i+=3){
    const ia=input[i],ib=input[i+1],ic=input[i+2]
    const a=ia*3,b=ib*3,c=ic*3
    if(!inSash(a)||!inSash(b)||!inSash(c)){rest.push(ia,ib,ic);continue}
    const nx=xyz[b]-xyz[a],ny=xyz[b+1]-xyz[a+1],nz=xyz[b+2]-xyz[a+2]
    const mx=xyz[c]-xyz[a],my=xyz[c+1]-xyz[a+1],mz=xyz[c+2]-xyz[a+2]
    const outward=nx*my-ny*mx
    const area=Math.hypot(outward,ny*mz-nz*my,nz*mx-nx*mz)
    if(area===0)continue
    if(outward>area*(corners?.65:-.01))close.push(ia,ib,ic)
    // Alternating rods show either a flat face or the two slopes.
    // From the courtyard the lower and side faces of a long rail remain visible.
    const flat=corners&&outward>area*.9
    const rail=!corners&&outward>area*-.01&&Math.hypot(nx,ny,mx,my)>.24&&nz*mx-nx*mz<area*.5
    if(flat||rail)far.push(ia,ib,ic)
  }
  if(!close.length)throw Error('Missing central door lattice')
  return {rest:new Uint32Array(rest),close,far:corners?chamfers(xyz,close).concat(far):far}
}
export async function cook(name,out){
  const raw=await readFile(new URL('../../parts/assets/'+name+'.glb',import.meta.url))
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
  await MeshoptSimplifier.ready
  scene.updateMatrixWorld(true)
  const vertices=[],indices=[],coarse=[],pans=[]
  scene.traverse(m=>{
    if(!m.isMesh)return
    const {position,color}=m.geometry.attributes
    const xyz=new Float32Array(position.count*3)
    // Source positions are normalized ushort. Work in floats before baking world space.
    const p=new Vector3()
    for(let i=0;i<position.count;i++)p.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld).toArray(xyz,i*3)
    const input=new Uint32Array(m.geometry.index.array)
    const lit=m.material.emissive.getHex()!==0
    const moving=name==='boat'&&m.name.startsWith('07_')&&!m.name.endsWith('_6')
    const stone=name==='bay'&&['stone','ashlar'].includes(m.material.name)
    const metal=name==='bay'&&['bronze','gold'].includes(m.material.name)
    const surface=moving?10:lit?2:stone?0:metal?8:1
    const fraction=lit?.8:name==='boat'?.18:stone?.43:.123
    const sash=name==='bay'&&m.name.startsWith('03_')&&['wood','绛木'].includes(m.material.name)
      ?tracery(m,xyz,input):null
    const rest=sash?.rest??input
    // The three thin metal hoops share a column axis with the wood.
    // A looser error budget than their relief buries them in the post.
    // Keep the source rings only for the near draw. At a distance the
    // unbroken underlying lacquer remains visible instead of fragments.
    const hoops=metal&&m.name.startsWith('02_')
    const square=stone&&m.material.name==='ashlar'
    const body=hoops||square?rest:MeshoptSimplifier.simplify(rest,xyz,3,
      Math.floor(rest.length*fraction/3)*3,stone?.0038:.021,['Prune','Permissive'])[0]
    const ib=sash?[...body,...sash.close]:body
    const lookup=new Map()
    for(const id of ib){
      if(!lookup.has(id)){
        const c=new Color().fromBufferAttribute(color,id).multiply(m.material.color).multiplyScalar(name==='boat'?1.65:1.22)
        if(lit)c.setHex(0xffd287)
        c.convertLinearToSRGB()
        lookup.set(id,vertices.length/4)
        vertices.push(...xyz.subarray(id*3,id*3+3),
          Math.min(255,Math.round(c.r*255)) | Math.min(255,Math.round(c.g*255))<<8 |
          Math.min(255,Math.round(c.b*255))<<16 | (surface<<24))
      }
      indices.push(lookup.get(id))
    }
    // A second index range shares all positions, paint and baked illumination.
    // Simplify parts individually so a dark rail cannot collapse into a lantern.
    if(hoops)return
    if(name==='bay'&&m.name.startsWith('07_')){pans.push(...lookup.values());return}
    const target=Math.max(12,Math.floor(body.length*(moving?.42:.16)/3)*3)
    const distant=lit||square||body.length<=target?body:MeshoptSimplifier.simplify(body,xyz,3,target,.073,['Prune','Permissive'])[0]
    const basic=distant.length?distant:body
    const base=name==='bay'?facade(m,xyz,body,basic):basic
    for(const id of sash?[...base,...sash.far]:base){
      const index=lookup.get(id)
      if(index===undefined)throw Error('LOD references unknown vertex')
      coarse.push(index)
    }
  })
  if(name==='bay')tileField(vertices,pans,coarse)
  const n=vertices.length/4
  if(n>=65536)throw Error('Model requires rebatching')
  const b=Buffer.alloc(12+10*n+2*(indices.length+coarse.length))
  b.writeUInt32LE(0x475a0000+n);b.writeUInt32LE(indices.length,4);b.writeUInt32LE(coarse.length,8)
  for(let i=0;i<n;i++){
    const at=12+i*10
    for(let j=0;j<3;j++)b.writeInt16LE(Math.round(vertices[i*4+j]*2000),at+2*j)
    b.writeUInt32LE(vertices[4*i+3],at+6)
  }
  indices.concat(coarse).forEach((id,i)=>b.writeUInt16LE(id,12+10*n+i*2))
  const packed=packStudy(b)
  await writeFile(out,packed)
  console.log(name,n,'vertices',indices.length/3,'triangles,',coarse.length/3,'distant,',b.length,'bytes packed to',packed.length)
  return b
}
