import {
  BufferAttribute,BufferGeometry,DynamicDrawUsage,Group,Mesh,MeshBasicMaterial,Sphere,Vector3,type Material
} from 'three'
import {Kit,type V} from './kit'
import {type Land,floor,TAU} from './places'
import type {Foot} from './gait'

// One dynamic indexed buffer per costume. Keep editable joints, but submit
// the entire figure (including props) in one draw with the stage material.
// Only rigid translations/rotations are allowed inside the armature.
export function puppet(material:Material){
  const rig=new Group()
  const parts:{joint:Group;g:BufferGeometry;first:number}[]=[]
  let points=0,indices=0
  function joint(parent:Group,origin:V,build?:(k:Kit)=>void){
    const bone=new Group()
    bone.position.set(...origin)
    parent.add(bone)
    if(build){
      const k=new Kit(material)
      build(k);k.finish()
      for(const o of k.group.children){
        const g=(o as Mesh).geometry
        parts.push({joint:bone,g,first:points})
        points+=g.attributes.position.count;indices+=g.index!.count
      }
    }
    return bone
  }
  // A boat can rock as a whole without the planks moving inside
  // its rig. Only parts explicitly fastened to the root are static.
  // Their vertices occupy a single prefix, before the moving joints.
  let fixed=0
  function mount(origin:V,build:(k:Kit)=>void){
    if(points!==fixed)throw Error('Mount fixed pieces before posing a joint')
    joint(rig,origin,build)
    fixed=points
  }
  function bind(){
    const g=new BufferGeometry(),pos=new Float32Array(points*3),norm=new Float32Array(points*3)
    const ink=new Uint8Array(points*4)
    const order=points>65535?new Uint32Array(indices):new Uint16Array(indices)
    let cursor=0
    for(const {g:rest,first} of parts){
      ink.set(rest.attributes.ink.array,first*4)
      const ids=rest.index!.array
      for(let i=0;i<ids.length;i++)order[cursor++]=first+ids[i]
    }
    const stream=(x:Float32Array)=>new BufferAttribute(x,3).setUsage(DynamicDrawUsage)
    const coordinates=stream(pos),normals=stream(norm)
    g.setAttribute('position',coordinates)
    g.setAttribute('normal',normals)
    g.setAttribute('ink',new BufferAttribute(ink,4,true))
    g.setIndex(new BufferAttribute(order,1))
    g.boundingSphere=new Sphere(new Vector3(0,1.22,0),1.93)
    const mesh=new Mesh(g,material)
    let built=false
    function commit(a:BufferAttribute){
      // A culled mesh may be posed several times before being drawn.
      // One suffix is sufficient, even if Three hasn't consumed it yet.
      if(fixed&&built&&!a.updateRanges.length)a.addUpdateRange(fixed*3,(points-fixed)*3)
      a.needsUpdate=true
    }
    function sync(){
      rig.updateMatrixWorld()
      for(const {g:rest,joint,first} of parts){
        if(built&&first<fixed)continue
        const p=rest.attributes.position.array,n=rest.attributes.normal.array,m=joint.matrixWorld.elements
        for(let i=0,j=first*3;i<p.length;i+=3,j+=3){
          const x=p[i],y=p[i+1],z=p[i+2]
          const a=n[i],b=n[i+1],c=n[i+2]
          pos[j]=m[0]*x+m[4]*y+m[8]*z+m[12]
          pos[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13]
          pos[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
          norm[j]=m[0]*a+m[4]*b+m[8]*c
          norm[j+1]=m[1]*a+m[5]*b+m[9]*c
          norm[j+2]=m[2]*a+m[6]*b+m[10]*c
        }
      }
      commit(coordinates);commit(normals)
      built=true
    }
    return {mesh,sync}
  }
  return {rig,joint,mount,bind}
}

// Feathered contact at the sole, not a second per-frame shadow map. Sample
// the actual bridge at every vertex, including when the feet straddle a slope.
export function footShade(){
  const g=new BufferGeometry(),n=18,points=(2*n+1)*3
  const colors=new Float32Array(points*4),positions=new Float32Array(points*3)
  const order:number[]=[]
  for(let mark=0;mark<3;mark++){
    const j=mark*(2*n+1)
    for(let i=0;i<n;i++){
      const a=j+1+i,b=j+1+(i+1)%n
      order.push(j,a,b,a,a+n,b+n,a,b+n,b)
    }
  }
  g.setAttribute('position',new BufferAttribute(positions,3).setUsage(DynamicDrawUsage))
  g.setAttribute('color',new BufferAttribute(colors,4).setUsage(DynamicDrawUsage))
  g.setIndex(order)
  g.boundingSphere=new Sphere(new Vector3(),1.23)
  const mesh=new Mesh(g,new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  function place(land:Land,x:number,z:number,face:number,left:Foot,right:Foot){
    const b=floor(land,x,z),cos=Math.cos(face),sin=Math.sin(face)
    mesh.position.set(x,b,z)
    let v=0
    function shade(dx:number,dz:number,rx:number,rz:number,opacity:number){
      for(let i=-1;i<2*n;i++){
        const r=i<0?0:i<n?.48:1
        const theta=TAU*i/n
        const u=dx+rx*Math.sin(theta)*r,w=dz+rz*Math.cos(theta)*r
        const px=u*cos-w*sin,pz=w*cos+u*sin
        positions[v*3]=px;positions[v*3+1]=floor(land,x+px,z+pz)+.014-b;positions[v*3+2]=pz
        colors[v*4+3]=opacity*(r===1?0:r?.5:1)
        v++
      }
    }
    shade(0,0,.5,.52,.418)
    for(const p of [left,right])shade(p.x,p.z-.047,.172,.242,.73*(1-6*p.lift))
    g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
  }
  return {mesh,place}
}
