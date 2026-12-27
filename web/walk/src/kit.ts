import {BufferGeometry,BufferAttribute,Frustum,Matrix4,type PerspectiveCamera,Mesh,Group,Material,Vector3} from 'three'
import {ReflectedBanks} from './reflected-banks'
import {frameMesh} from './mesh-frame'
import {TAU,clamp} from './places'
import type {ModelSource} from './assets'
export type V=[number,number,number]
export const stone=0,wood=1,fire=2,snow=3,leaf=4,robe=5,plaster=6,roof=7,copper=8,wet=9,petal=11
export const shadePaper=12,glaze=13,inkPaper=14,willow=15
// Values >=248 are reserved for vertex-shader treatments, never sway.
export const complexion=255
export const tint=(c:number,v:number)=>{
  const k=(n:number)=>clamp(Math.round(n*v),0,255)
  return (k((c>>16)&255)<<16)+(k((c>>8)&255)<<8)+k(c&255)
}
export const mix=(a:V,b:V,f:number):V=>a.map((x,i)=>x+(b[i]-x)*f) as V
export function seeded(seed:number){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
}
export type Sign={position:V;angle:number;width:number;height:number;words:string;paper:boolean;onDesk?:boolean}
export type Glow={position:V;scale:number;color:number}
export class Kit {
  private pos:number[]=[]
  private ink:number[]=[]
  private layers:number[][]=[[],[],[]]
  private tier=0
  private outer:number[][]=[[],[],[]]
  private closed=false
  private get idx(){return (this.closed?this.outer:this.layers)[this.tier]}
  private batches:{mesh:Mesh;offsets:number[];far:number;mid:number;all:number;level:number}[]=[]
  private banks=new ReflectedBanks()
  private frustum=new Frustum()
  private vp=new Matrix4()
  // Keep structural surfaces in the first segment of one index buffer.
  // More distant batches omit only explicitly authored trim, never walls.
  detail(level:1|2,body:()=>void){
    const old=this.tier
    this.tier=Math.max(level,old)
    body();this.tier=old
  }
  focus(camera:PerspectiveCamera,detail:number,mirror=false){
    const frustum=this.frustum.setFromProjectionMatrix(this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const crop=mirror&&this.banks.set(camera)
    const k=detail*camera.zoom*(mirror?.46:1)
    for(const batch of this.batches){
      const {mesh,offsets,far,mid,all}=batch,g=mesh.geometry
      const box=g.boundingBox!
      mesh.visible=frustum.intersectsBox(box)&&!(crop&&this.banks.excludes(box))
      if(!mesh.visible)continue
      const meters=box.distanceToPoint(camera.position)
      // Hysteresis prevents small motions on a threshold from flickering.
      const last=batch.level,level=meters<(last===2?11:9.6)*k?2:meters<(last>=1?23:20)*k?1:0
      if(!mirror)batch.level=level
      g.setDrawRange(offsets[level],level===2?all:level===1?mid:far)
    }
  }
  shadows(){
    for(const {mesh,offsets,mid} of this.batches){
      mesh.visible=true
      mesh.geometry.setDrawRange(offsets[1],mid)
    }
  }
  private suspension?:number
  hanging(pivot:number,body:()=>void){
    this.suspension=pivot
    body()
    this.suspension=undefined
  }
  private limbs:{a:V;axis:V;len2:number;r:number}[]=[]
  limb(a:V,b:V,r:number,c:number,n:number,r2:number){
    this.trackLimb(a,b,r)
    this.bar(a,b,r,c,wood,n,r2)
  }
  trackLimb(a:V,b:V,r:number){
    const start=this.world(...a),end=this.world(...b)
    const axis=end.map((v,i)=>v-start[i]) as V
    this.limbs.push({a:start,axis,len2:axis.reduce((t,v)=>t+v*v,0),r})
  }
  // A slow orbit can pass nearly parallel to a long limb. Bound the full
  // curve by overlapping stations, so an end cap entering the view cannot
  // abruptly replace a more distant closest point. Created only on water.
  private towpath?:number[]
  waterReach(o:{x:number;y:number;z:number},dx:number,dy:number,dz:number,length:number){
    if(!this.towpath){
      const stations:number[]=[]
      for(const {a,axis,len2,r} of this.limbs){
        const n=Math.ceil(Math.sqrt(len2)/.291)
        for(let j=0;j<=n;j++){
          const f=j/n
          stations.push(a[0]+axis[0]*f,a[1]+axis[1]*f,a[2]+axis[2]*f,r)
        }
      }
      this.towpath=stations
    }
    const s=this.towpath
    let reach=length
    for(let i=0;i<s.length;i+=4){
      const x=s[i]-o.x,y=s[i+1]-o.y,z=s[i+2]-o.z
      const at=x*dx+y*dy+z*dz
      if(at<=0||at>=reach+.88)continue
      const r=s[i+3],d2=x*x+y*y+z*z-at*at
      if(d2>(r+2.192)**2)continue
      const e=clamp((Math.sqrt(Math.max(0,d2))-r-.592)/1.6,0,1)
      const near=Math.min(at/1.382,1)
      const weight=near*near*(3-2*near)*(1-e*e*(3-2*e))
      reach=Math.min(reach,length-weight*(length-Math.max(.31,at-.88)))
    }
    return reach
  }
  // The point on each large branch closest to the boom in 3D. Ease the camera
  // in before contact, including branches at an angle to the trunk.
  safeReach(o:Vector3,dx:number,dy:number,dz:number,length:number){
    let reach=length
    for(const {a,axis,len2,r} of this.limbs){
      const x=a[0]-o.x,y=a[1]-o.y,z=a[2]-o.z
      if(Math.abs(x)>length+4||Math.abs(z)>length+4)continue
      const u=axis[0],v=axis[1],w=axis[2]
      const start=x*dx+y*dy+z*dz,along=u*dx+v*dy+w*dz
      if(Math.max(start,start+along)<.54||Math.min(start,start+along)>length+1.18)continue
      const f=clamp((start*along-x*u-y*v-z*w)/Math.max(.00001,len2-along*along),0,1)
      const at=start+along*f
      if(at<.35||at>=reach+.71)continue
      const d2=(x+u*f)**2+(y+v*f)**2+(z+w*f)**2-at*at
      if(d2>(1.14+r)**2)continue
      const edge=clamp((Math.sqrt(Math.max(0,d2))-r-.494)/.646,0,1)
      const offset=Math.max(.21,at-.757)
      reach=Math.min(reach,offset+(length-offset)*edge*edge*(3-2*edge))
    }
    return reach
  }
  private origin:V=[0,0,0]
  private ca=1
  private sa=0
  group=new Group()
  glows:Glow[]=[]
  signs:Sign[]=[]
  blossoms:V[]=[]
  constructor(private material:Material,public seed=12,private faces?:Material){}
  random=()=>((this.seed=Math.imul(1664525,this.seed)+1013904223|0)>>>0)/4294967296
  world(x:number,y:number,z:number):V {
    const [a,b,c]=this.origin
    return [a+this.ca*x+this.sa*z,b+y,c-this.sa*x+this.ca*z]
  }
  /** Set a local frame, with positive local z pointing out of a facade. */
  at(x:number,y:number,z:number,angle:number,body:()=>void){
    const [c,s,p]=[this.ca,this.sa,this.origin]
    this.origin=this.world(x,y,z)
    const a=angle+Math.atan2(s,c)
    this.ca=Math.cos(a);this.sa=Math.sin(a)
    body()
    this.ca=c;this.sa=s;this.origin=p
  }
  glow(x:number,y:number,z:number,scale:number,color=0xff8738){
    this.glows.push({position:this.world(x,y,z),scale,color})
  }
  sign(x:number,y:number,z:number,width:number,height:number,words:string,paper=false,onDesk=false){
    this.signs.push({position:this.world(x,y,z),angle:Math.atan2(this.sa,this.ca),width,height,words,paper,onDesk})
  }
  private vertex(p:V,c:number,k:number){
    const [x,y,z]=p
    this.pos.push(this.origin[0]+this.ca*x+this.sa*z,this.origin[1]+y,this.origin[2]-this.sa*x+this.ca*z)
    // The low four bits name the material. A suspended piece also carries
    // its distance below the beam, with no additional vertex buffer.
    const sway=this.suspension===undefined?0:clamp(Math.round((this.suspension-y)*9),0,15)
    this.ink.push(c>>16,(c>>8)&255,c&255,k+16*sway)
  }
  // Adjacent rings share vertices, including across the seam. A small
  // continuous surface can keep smooth normals in the existing batch.
  rings(count:number,levels:number,kind:number,point:(level:number,i:number)=>[V,number]){
    const base=this.pos.length/3
    for(let j=0;j<levels;j++)for(let i=0;i<count;i++){
      const [v,c]=point(j,i)
      this.vertex(v,c,kind)
      if(!j)continue
      const row=base+(j-1)*count,a=row+i,b=row+(i+1)%count
      this.idx.push(a,a+count,b+count,a,b+count,b)
    }
  }
  tri(a:V,b:V,c:V,col:number,k=0){
    const i=this.pos.length/3
    this.vertex(a,col,k);this.vertex(b,col,k);this.vertex(c,col,k)
    this.idx.push(i,i+1,i+2)
  }
  quad(a:V,b:V,c:V,d:V,col:number,k=0,upper=col){
    const i=this.pos.length/3
    this.vertex(a,col,k);this.vertex(b,col,k);this.vertex(c,upper,k);this.vertex(d,upper,k)
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  slab(x:number,y:number,z:number,w:number,d:number,c:number,k=0){
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2
    this.quad([l,y,f],[r,y,f],[r,y,b],[l,y,b],c,k)
  }
  private sealable(k:number){
    return !!this.faces&&this.suspension===undefined&&k!==leaf&&k!==willow&&k>=0&&k<16
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,k=0,top=c){
    this.closed=this.sealable(k)&&w>0&&d>0&&h>0
    this.casework(x,y,z,w,h,d,c,k,top,false)
    this.closed=false
  }
  /** Only use on relief backed by a solid wall or sash. Keep the face,
   * add the full depth in local views and for the baked shadow pass. */
  relief(x:number,y:number,z:number,w:number,h:number,d:number,c:number,k=wood){
    this.casework(x,y,z,w,h,d,c,k,c,true)
  }
  private casework(x:number,y:number,z:number,w:number,h:number,d:number,c:number,k:number,top:number,shallow:boolean){
    const l=x-w/2,r=x+w/2,u=y+h/2,b=y-h/2,f=z+d/2,t=z-d/2
    const a:V=[l,b,f],e:V=[l,u,f],g:V=[r,u,f],q:V=[r,b,f]
    const aa:V=[l,b,t],ee:V=[l,u,t],gg:V=[r,u,t],qq:V=[r,b,t]
    this.quad(a,q,g,e,c,k,top)
    const old=this.tier
    if(shallow&&old===0)this.tier=1
    this.quad(q,qq,gg,g,c,k,top);this.quad(qq,aa,ee,gg,c,k,top)
    this.quad(aa,a,e,ee,c,k,top);this.quad(e,g,gg,ee,top,k);this.quad(aa,qq,q,a,c,k)
    this.tier=old
  }
  // Continuous turned shoulders share vertices across the meridian.
  // Keep rims and feet in separate runs to preserve their sharp seams.
  turned(profile:readonly (readonly [number,number])[],c:number,k:number,n:number){
    const start=this.pos.length/3
    for(const [height,radius] of profile)for(let i=0;i<n;i++){
      const a=i*TAU/n
      this.vertex([Math.sin(a)*radius,height,Math.cos(a)*radius],c,k)
    }
    for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
      const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n
      this.idx.push(a,b,b+n,a,b+n,a+n)
    }
  }
  /** Rotational profile in [height,radius], in ascending order. */
  lathe(x:number,y:number,z:number,profile:number[][],c:number,k=0,n=10,squash=1){
    const last=profile.at(-1)!
    this.closed=this.sealable(k)&&squash>0&&profile[0][1]===0&&last[1]===0&&profile[0][0]<last[0]
      &&profile.every(([h,r],i)=>r>=0&&(!i||h>=profile[i-1][0]))
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=a+TAU/n
      const p=(j:number,t:number):V=>[x+Math.sin(t)*profile[j][1],y+profile[j][0],z+Math.cos(t)*profile[j][1]*squash]
      for(let j=1;j<profile.length;j++){
        if(!profile[j-1][1])this.tri(p(j-1,a),p(j,b),p(j,a),c,k)
        else if(!profile[j][1])this.tri(p(j-1,a),p(j-1,b),p(j,a),c,k)
        else this.quad(p(j-1,a),p(j-1,b),p(j,b),p(j,a),c,k)
      }
    }
    this.closed=false
  }
  pole(x:number,y:number,z:number,height:number,r:number,c:number,k=1,n=8,r2=r){
    this.lathe(x,y,z,[[0,0],[0,r],[height,r2],[height,0]],c,k,n)
  }
  ball(x:number,y:number,z:number,rx:number,ry:number,rz:number,c:number,k=0,n=8,levels=5){
    const profile:number[][]=[]
    for(let i=0;i<=levels;i++){
      const a=i*Math.PI/levels
      profile.push([-ry*Math.cos(a),i===levels?0:rx*Math.sin(a)])
    }
    this.lathe(x,y,z,profile,c,k,n,rz/rx)
  }
  bar(a:V,b:V,r:number,c:number,k=1,n=6,r2=r){
    const dir=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    const left=new Vector3(Math.abs(dir.x)>.9?0:1,Math.abs(dir.x)>.9?1:0,0).cross(dir).normalize()
    const up=dir.clone().cross(left)
    const p=(v:V,t:number,rad:number):V=>[v[0]+rad*(left.x*Math.cos(t)+up.x*Math.sin(t)),
      v[1]+rad*(left.y*Math.cos(t)+up.y*Math.sin(t)),v[2]+rad*(left.z*Math.cos(t)+up.z*Math.sin(t))]
    for(let i=0;i<n;i++){
      const j=i*TAU/n,l=j+TAU/n
      this.quad(p(a,j,r),p(a,l,r),p(b,l,r2),p(b,j,r2),c,k)
    }
  }
  finish(){
    const [solid,trim,fine]=this.layers
    const [a,b,c]=this.outer,outer=a.length+b.length+c.length
    const open=solid.length+trim.length+fine.length,all=open+outer
    const far=solid.length+a.length,mid=far+trim.length+b.length
    if(!all)return
    const g=new BufferGeometry()
    const vertices=new Float32Array(this.pos)
    g.setAttribute('position',new BufferAttribute(vertices,3))
    g.setAttribute('ink',new BufferAttribute(new Uint8Array(this.ink),4,true))
    const index=this.pos.length/3>=65535?new Uint32Array(all):new Uint16Array(all)
    // Open and sealed surfaces meet at the centre. Expanding the index
    // interval adds the matching detail layer to both material groups.
    let offsets=[0,0,0]
    if(!outer){index.set(solid);index.set(trim,far);index.set(fine,mid)}
    else{
      offsets=[fine.length+trim.length,fine.length,0]
      index.set(fine);index.set(trim,fine.length);index.set(solid,offsets[0])
      index.set(a,open);index.set(b,open+a.length);index.set(c,open+a.length+b.length)
      if(open){g.addGroup(0,open,0);g.addGroup(open,outer,1)}
    }
    g.setIndex(new BufferAttribute(index,1))
    frameMesh(g,vertices,index)
    const material=!outer?this.material:open?[this.material,this.faces!]:this.faces!
    const mesh=new Mesh(g,material)
    this.group.add(mesh);this.batches.push({mesh,offsets,far,mid,all,level:2})
    this.outer=[[],[],[]]
    this.pos=[];this.layers=[[],[],[]];this.ink=[]
  }
}

export function studyModel({bytes,n,indices,offset,full}:ModelSource,material:Material){
  const dv=new DataView(bytes)
  const xyz=new Float32Array(n*3),ink=new Uint8Array(n*4)
  for(let i=0;i<n;i++){
    const p=i*10+offset
    for(let j=0;j<3;j++)xyz[i*3+j]=dv.getInt16(p+j*2,true)/2000
    for(let j=0;j<4;j++)ink[i*4+j]=dv.getUint8(p+6+j)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(xyz,3))
  g.setAttribute('ink',new BufferAttribute(ink,4,true))
  frameMesh(g,xyz,indices.subarray(0,full))
  g.setIndex(new BufferAttribute(indices,1))
  g.setDrawRange(0,full)
  return new Mesh(g,material)
}
