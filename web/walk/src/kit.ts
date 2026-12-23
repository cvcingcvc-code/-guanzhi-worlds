import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,Mesh,Group,Material,Vector3} from 'three'
import {TAU,clamp} from './places'
export type V=[number,number,number]
export const stone=0,wood=1,fire=2,snow=3,leaf=4,robe=5,plaster=6,roof=7,copper=8,wet=9,petal=11
export const tint=(c:number,v:number)=>{
  const k=(n:number)=>clamp(Math.round(n*v),0,255)
  return (k((c>>16)&255)<<16)+(k((c>>8)&255)<<8)+k(c&255)
}
export const mix=(a:V,b:V,f:number):V=>a.map((x,i)=>x+(b[i]-x)*f) as V
export function seeded(seed:number){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
}
export type Sign={position:V;angle:number;width:number;height:number;words:string;paper:boolean}
export type Glow={position:V;scale:number;color:number}
export class Kit {
  private pos:number[]=[]
  private ink:number[]=[]
  private idx:number[]=[]
  private origin:V=[0,0,0]
  private ca=1
  private sa=0
  group=new Group()
  glows:Glow[]=[]
  signs:Sign[]=[]
  constructor(private material:Material,public seed=12){}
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
  sign(x:number,y:number,z:number,width:number,height:number,words:string,paper=false){
    this.signs.push({position:this.world(x,y,z),angle:Math.atan2(this.sa,this.ca),width,height,words,paper})
  }
  private vertex(p:V,c:number,k:number){
    const [x,y,z]=p
    this.pos.push(this.origin[0]+this.ca*x+this.sa*z,this.origin[1]+y,this.origin[2]-this.sa*x+this.ca*z)
    this.ink.push(c>>16,(c>>8)&255,c&255,k)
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
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,k=0,top=c){
    const l=x-w/2,r=x+w/2,u=y+h/2,b=y-h/2,f=z+d/2,t=z-d/2
    const a:V=[l,b,f],e:V=[l,u,f],g:V=[r,u,f],q:V=[r,b,f]
    const aa:V=[l,b,t],ee:V=[l,u,t],gg:V=[r,u,t],qq:V=[r,b,t]
    this.quad(a,q,g,e,c,k,top);this.quad(q,qq,gg,g,c,k,top)
    this.quad(qq,aa,ee,gg,c,k,top);this.quad(aa,a,e,ee,c,k,top)
    this.quad(e,g,gg,ee,top,k);this.quad(aa,qq,q,a,c,k)
  }
  /** Rotational profile in [height,radius], in ascending order. */
  lathe(x:number,y:number,z:number,profile:number[][],c:number,k=0,n=10,squash=1){
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=a+TAU/n
      const p=(j:number,t:number):V=>[x+Math.sin(t)*profile[j][1],y+profile[j][0],z+Math.cos(t)*profile[j][1]*squash]
      for(let j=1;j<profile.length;j++){
        if(!profile[j-1][1])this.tri(p(j-1,a),p(j,b),p(j,a),c,k)
        else if(!profile[j][1])this.tri(p(j-1,a),p(j-1,b),p(j,a),c,k)
        else this.quad(p(j-1,a),p(j-1,b),p(j,b),p(j,a),c,k)
      }
    }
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
    if(!this.idx.length)return
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.pos,3))
    g.setAttribute('ink',new Uint8BufferAttribute(this.ink,4,true))
    g.setIndex(this.idx)
    g.computeVertexNormals();g.computeBoundingSphere()
    this.group.add(new Mesh(g,this.material))
    this.pos=[];this.idx=[];this.ink=[]
  }
}

export async function studyModel(name:'boat'|'bay',material:Material,signal:AbortSignal){
  const r=await fetch('./art/'+name+'.bin',{signal})
  if(!r.ok)throw Error('Study model unavailable')
  const data=await r.arrayBuffer()
  const dv=new DataView(data)
  const n=dv.getUint32(0,true),len=dv.getUint32(4,true)
  if(n>65535||!n||len%3||8+10*n+len*2!==data.byteLength)throw Error('Invalid model')
  const xyz=new Float32Array(n*3),ink=new Uint8Array(n*4)
  for(let i=0;i<n;i++){
    const p=i*10+8
    for(let j=0;j<3;j++)xyz[i*3+j]=dv.getInt16(p+j*2,true)/2000
    for(let j=0;j<4;j++)ink[i*4+j]=dv.getUint8(p+6+j)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('ink',new Uint8BufferAttribute(ink,4,true))
  g.setIndex(Array.from(new Uint16Array(data,8+n*10,len)))
  g.computeVertexNormals()
  return new Mesh(g,material)
}
