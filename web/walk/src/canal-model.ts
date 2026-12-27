// Two small carved studies. Neither is a reconstruction or a survey map.
// The two groups share a single disposable surface and a movable camera.
import {Group,Mesh,Raycaster,Vector2} from 'three'
import {part} from './diorama'
import {type Kit,type V,seeded,tint} from './kit'
import {propView} from './prop-view'
import {TAU,clamp} from './places'
import type {Bench,Timber} from './canal-study'

const gilt=0xeabb68,red=0xa63122,rim=0x853728,brown=0x673722,walnut=0x3c2018,ebony=0x231b19,
  reed=0x777d46,pearl=0xf1dfad,pine=0x184639,slate=0x244c49
const q=(x:number,y:number,z:number):V=>[x,y,z]
function tray(k:Kit,top:number){
  // Chamfered lacquer tray with a narrow brass string just inside the rim.
  const ring=(x:number,z:number,y:number,r:number)=>[
    q(-x+r,y,z),q(x-r,y,z),q(x,y,z-r),q(x,y,r-z),q(x-r,y,-z),q(r-x,y,-z),q(-x,y,r-z),q(-x,y,z-r)
  ]
  const sections=[
    [-.76,4.51,2.34,walnut],[-.68,4.67,2.44,brown],[-.61,4.69,2.46,gilt],[-.57,4.72,2.5,rim],
    [-.38,4.81,2.59,ebony],[-.35,4.83,2.61,gilt],[-.27,4.82,2.6,walnut],
    [-.21,4.76,2.54,brown],[-.21,4.66,2.44,gilt],[-.21,4.62,2.4,walnut]
  ] as const
  for(const [j,[y,x,z,c]] of sections.entries()){
    const row=ring(x,z,y,.22)
    if(j===sections.length-1){
      for(let i=0;i<8;i++)k.tri(q(0,y,0),row[i],row[(i+1)%8],top)
    }else{
      const [h,w,d]=sections[j+1],next=ring(w,d,h,.22)
      for(let i=0;i<8;i++)k.quad(row[i],row[(i+1)%8],next[(i+1)%8],next[i],c)
    }
  }
  for(const sign of [-1,1])for(let i=0;i<23;i++){
    const x=(i-11)*.38
    k.box(x,-.204,sign*2.424,.016,.012,i%2?.047:.089,ebony)
  }
}
function pineTree(k:Kit,x:number,z:number,h:number){
  k.ball(x+.116*h,.021,z-.152*h,.315*h,.018,.236*h,0x6b653c,0,8,3)
  k.ball(x,.025,z,.148*h,.036,.131*h,0x403d25,0,7,3)
  k.pole(x,0,z,h*.88,.065*h,brown,0,6,.022*h)
  for(let i=0;i<4;i++){
    const y=(.48+i*.155)*h,r=(.32-.048*i)*h
    k.lathe(x,y,z,[[-r*.37,r*.79],[-r*.29,r],[r*.47,r*.4],[r*1.27,.008]],tint(pine,.84+.195*i),0,7,.9)
  }
}
function cottage(k:Kit,x:number,z:number,s:number){
  k.box(x+.107*s,.03,z-.097*s,1.21*s,.017,1.019*s,0x69603a)
  k.box(x,.21*s,z,s,.42*s,.72*s,0xc3a678)
  k.box(x+.13*s,.17*s,z+.362*s,.16*s,.34*s,.06,brown)
  for(let i=0;i<4;i++)k.box(x+(.25-.067*i)*s,.306*s,z+.393*s,.031*s,.145*s,.016,walnut)
  for(const f of [-1,1]){
    k.quad(q(x-.619*s,.396*s,z+f*.48*s),q(x+.619*s,.396*s,z+f*.48*s),
      q(x+.55*s,.723*s,z),q(x-.55*s,.723*s,z),f===1?pine:0x2d5758)
    for(let n=0;n<9;n++){
      const a=x+(n-4)*.125*s
      k.bar(q(a,.723*s,z),q(a,.4*s,z+f*.48*s),.019*s,0x3c6059,0,5)
    }
  }
  k.box(x,.739*s,z,1.19*s,.065*s,.084*s,0x968654)
  for(const f of [-1,1])k.tri(q(x+f*s*.497,.4*s,z-.4*s),q(x+f*s*.497,.4*s,z+.4*s),q(x+f*s*.497,.702*s,z),0xb49972)
}

const line=(u:number)=>.81*Math.cos(2.64*Math.PI*u+.45)-.101+.188*Math.sin(u*TAU)
const xAt=(u:number)=>(u-.5)*9.19
const widthAt=(u:number)=>.435+.219*Math.pow(Math.abs(2*u-1),4)
const curve=(u:number,d:number,y:number):V=>q(xAt(u),y,line(u)+d*widthAt(u))
const bands=96

function banks(k:Kit){
  const random=seeded(605)
  tray(k,0x926c43)
  const b=(u:number,s:number)=>curve(u,s*1.18,.014)
  for(let i=0;i<bands;i++){
    const a=i/bands,e=(i+1)/bands
    for(const s of [-1,1]){
      const outer=(u:number)=>q(xAt(u),.014,2.349*s)
      const palette=([0x91713d,0x9b844d,0xa59457,0x948341,0x9b8242])[Math.floor(i/12)%5]
      k.quad(outer(a),outer(e),b(e,s),b(a,s),tint(palette,1+.022*random()))
      k.quad(b(a,s),b(e,s),curve(e,s,-.194),curve(a,s,-.194),0x795237,0,0x4a3524)
      k.quad(q(xAt(a),-.21,s*2.349),q(xAt(e),-.21,s*2.349),outer(e),outer(a),0x704329,0,0xa47747)
      // tiny strips of farmland, reeds and stone along either bank
      const gap=Math.abs(outer(a)[2]-b(a,s)[2])
      for(let j=0;j<2;j++){
        const [x,y,z]=b(a+.003*j,s)
        k.slab(x+.025,y+.005+j*.001,z+s*gap*(.15+random()*.81),.042,.08+.27*random(),random()>.39?0xb9a266:reed)
      }
      if(i%3===0){
        const [x,,z]=b(a,s)
        k.ball(x,.032,z+.06*s,.13,.06+random()*.035,.125,random()>.54?reed:0xbca673,0,6,3)
      }
      if(!i||i===bands-1){
        const u=i===0?0:1,f=b(u,s)
        k.quad(outer(u),f,q(f[0],-.2,f[2]),q(f[0],-.2,outer(u)[2]),0x856237)
      }
    }
    k.quad(curve(a,1,-.192),curve(e,1,-.192),curve(e,-1,-.192),curve(a,-1,-.192),0x674122)
    if(i%6<4)k.bar(curve(a,0,-.18),curve(e,0,-.18),.021,0xeec26d,0)
  }
  for(const [x,z,h] of [[-4.12,-1.4,.91],[-3.7,-1.85,.76],[-3.21,-1.31,1.02],
    [-2.13,1.24,.68],[-1.63,1.69,.89],[-.19,-1.37,1.1],[.31,-1.92,1.32],
    [.69,-1.27,.72],[2.56,1.8,.59],[3.59,1.53,1.2],[3.86,1.96,.64],[4.18,1.42,.93]])pineTree(k,x,z,h)
  cottage(k,-.68,1.6,.79);cottage(k,1.48,-1.63,.93);cottage(k,2.38,-1.75,.69)
  // Traces of cultivation. Their scale and layout belong to the model.
  for(const [x,z,w,d] of [[-2.968,1.824,1.29,.651],[-2.794,1.082,.895,.526],[.553,1.855,1.212,.577],[1.847,1.899,1.004,.602],[-1.352,-2.054,1.399,.395]]){
    k.box(x,.032,z,w,.034,d,0x6a5530,0,0xc29843)
    for(let i=0;i<10;i++){
      const u=x+w*(i-4.5)*.094
      k.box(u,.06,z,w*.052,.028,d*.93,i%3?0x61682f:0x8c8132,0,i%3?0x919236:0xccc16b)
    }
  }
  for(const side of [-1,1]){
    const x=side*4.18,z=side===1?-1.46:1.69
    k.pole(x,.012,z,1.382,.034,walnut,0)
    k.ball(x,1.41,z,.075,.084,.075,gilt)
    k.box(x-.225*side,1.024,z,.443,.575,.05,red)
    k.box(x-.225*side,1.29,z,.46,.033,.084,gilt)
    k.box(x-.225*side,.767,z,.46,.03,.084,gilt)
    k.ball(x-.225*side,1.02,z,.104,.104,.036,gilt,0,8)
  }
}

function cut(root:Group){
  const basin=part(root,banks)
  const water=part(root,k=>{
    // A constant number of indices per section, revealed by a range change.
    for(let i=0;i<bands;i++){
      const a=i/bands,b=(i+1)/bands
      const p=(t:number,d:number)=>curve(t,d,-.064)
      k.quad(p(a,1.13),p(b,1.13),p(b,-1.13),p(a,-1.13),i%8===0?0x227372:0x227e80)
      for(const s of [-1,1]){
        const d=s*(.899+.117*Math.cos(i*.287))
        k.quad(p(a,d),p(b,d),curve(b,d-s*.156,-.06),curve(a,d-s*.156,-.06),0x49a490)
      }
      const d=.53*Math.sin(1.119*i)
      k.quad(curve(a,d,-.052),curve(b,d,-.052),curve(b,d+.059,-.052),curve(a,d+.059,-.052),i%4?0x43999e:0xa6dfc4)
    }
  })
  const wave=water.group.children[0] as Mesh
  const knob=part(root,k=>{
    k.lathe(0,0,0,[[0,.165],[.062,.241],[.132,.24],[.196,.135],[.22,.01]],red,0,20)
    k.pole(0,.103,0,.052,.248,gilt,0,20)
    k.ball(0,.222,0,.109,.028,.113,pearl)
  })
  const bandSize=wave.geometry.index!.count/bands
  return (value:number)=>{
    wave.geometry.setDrawRange(0,Math.round(value*bands)*bandSize)
    const stop=clamp(value,.024,.976)
    knob.group.position.set(xAt(stop),-.059,line(stop))
    basin.matt.emissive.setRGB(.016,.008,.002)
  }
}

const stem=(u:number)=>Math.pow(Math.abs(u*2-1),2.46)
const keel=(u:number,row:number,s:number):V=>{
  const h=stem(u),side=.97*Math.pow(1-Math.pow(2*u-1,4),.71)
  return [(u-.5)*(6.98+row*.635),.043+h*(.38+.22*row)+row*.923,
    (side+.077)*(.577+.49*row)*s]
}
const shift=([x,y,z]:V,d:number,h=0):V=>[x,y+h,z+d]
const segments=32
function cradle(k:Kit){
  tray(k,0x27413b)
  // A marked rule and coils of cord on the shipwright's bench.
  for(const [x,z,sign] of [[-3.09,1.67,1],[3.05,-1.79,-1]]){
    const at=(i:number,a:number):V=>q(x+(.32+i*.052)*Math.cos(a),-.132,z+(.212+i*.046)*Math.sin(a))
    for(let j=0;j<4;j++)for(let i=0;i<23;i++)k.bar(at(j,i*TAU/23),at(j,(i+1)*TAU/23),.032,j%2?0xb38246:0xd29a55,0,5)
    k.bar(q(x,-.11,z+sign*.188),q(x,-.09,z+sign*.366),.053,red,0,5)
    k.bar(q(x+.511,-.13,z),q(x+1.002,-.14,z-.238),.031,0xd29a55,0,5)
  }
  k.box(1.976,-.146,1.838,2.795,.12,.278,0x814328,0,0xba7d41)
  for(let i=0;i<23;i++)k.box(.727+i*.112,-.081,1.917,.025,.013,i%2?.095:.157,ebony)
  // Two cradles hold the keel clear of the table.
  for(const s of [-1,1]){
    k.box(s*1.77,-.099,0,.378,.213,2.58,walnut,0,brown)
    for(const z of [-1,1])k.box(s*1.77,.03,z*.594,.347,.159,.347,0x90502a,0,gilt)
  }
  for(let i=0;i<segments;i++){
    const u=i/segments,v=(i+1)/segments
    k.quad(keel(u,0,1),keel(v,0,1),keel(v,0,-1),keel(u,0,-1),0x8a4e28)
    k.bar(keel(u,0,0),keel(v,0,0),.118,walnut,0,8)
    for(const s of [-1,1]){
      k.bar(keel(u,0,s),keel(v,0,s),.066,brown,0,6)
      for(const n of [.32,.66])k.bar(keel(u,0,n*s),keel(v,0,n*s),.016,walnut,0,4)
    }
  }
  for(let i=1;i<16;i++){
    const u=i/16
    for(const s of [-1,1]){
      k.bar(keel(u,0,s),keel(u,.99,s),.068,0xbf793e,0,6,.055)
      k.bar(keel(u,0,s),keel(u,0,0),.07,0x9d6133,0,6)
    }
  }
  for(const v of [0,1]){
    k.bar(keel(v,0,0),keel(v,1.113,0),.155,red,0,8,.118)
    const [x,y]=keel(v,1.084,0)
    k.ball(x,y,0,.136,.065,.154,gilt)
  }
}
function skin(k:Kit,s:number){
  const point=(u:number,n:number)=>shift(keel(u,n,s),s*.062)
  const colors=[0x61412b,0x8b4c26,0x9a5c28,0xb97636,red,slate]
  for(let i=0;i<segments;i++){
    const u=i/segments,v=(i+1)/segments
    for(let j=0;j<6;j++){
      const lo=j/6,hi=(j+1)/6
      k.quad(point(u,lo),point(v,lo),point(v,hi),point(u,hi),tint(colors[j],1-.021*(i%3)))
      k.bar(point(u,hi),point(v,hi),j===5?.057:.018,j===5||j===3?gilt:walnut,0,5)
      if(j===5&&i%2===0){
        const [x,y,z]=point(u,.921)
        k.ball(x,y,z,.042,.042,.035,gilt,0,6,3)
      }
    }
    k.bar(point(u,0),point(v,0),.041,brown,0,6)
  }
}
function braces(k:Kit){
  for(let j=0;j<5;j++){
    const u=.5+(j-2)*.139
    const [x,y,z]=keel(u,.98,1)
    k.box(x,y,0,.283,.12,z*2+.028,0x9d5528,0,0xd7964d)
    for(const s of [-1,1])k.box(x,y+.063,s*(z-.162),.111,.018,.118,walnut,0,gilt)
  }
}
function blade(k:Kit){
  const a=q(-2.32,1.291,-.571),b=q(2.026,1.303,.476)
  k.bar(a,b,.057,0x9e5430,0,8)
  k.bar(a,q(-2.61,1.291,-.641),.076,gilt,0,8,.079)
  k.ball(-2.61,1.291,-.641,.082,.079,.085,brown)
  k.at(b[0],b[1],b[2],-.236,()=>{
    const blade=(u:number,s:number)=>q(u*.99,0,s*(.074+.14*Math.sin(Math.pow(u,.75)*2.28)))
    for(let i=0;i<8;i++){
      const u=i/8,v=(i+1)/8
      k.quad(blade(u,1),blade(v,1),blade(v,-1),blade(u,-1),i===5?gilt:i<5?0xbe7436:red)
      for(const s of [-1,1])k.bar(blade(u,s),blade(v,s),.02,walnut,0,6)
    }
    k.bar(blade(1,-1),blade(1,1),.02,walnut)
  })
}
function vessel(root:Group,bench:Bench){
  const base=part(root,cradle)
  const units=[
    {part:part(root,k=>skin(k,1)),key:'board',dz:1.31,dy:.09},
    {part:part(root,k=>skin(k,-1)),key:'board',dz:-1.31,dy:.09},
    {part:part(root,braces),key:'beam',dz:0,dy:1.27},
    {part:part(root,blade),key:'oar',dz:0,dy:1.848}
  ] as const
  const move=[0,0,0,0]
  const targets=[...units.map(item=>item.part.group),base.group]
  return {
    pick(ray:Raycaster){
      // A timber behind the keel cannot be selected through the planking.
      const matches=ray.intersectObjects(targets,true)
      const chosen=matches[0]?.object.parent
      return units.find(item=>item.part.group===chosen)?.key
    },
    update(dt:number){
      let active=false
      for(const [i,item] of units.entries()){
        const wanted=bench.fixed.has(item.key)?1:0
        move[i]+=dt?clamp(wanted-move[i],-dt*2.48,dt*2.48):wanted-move[i]
        const u=move[i]*move[i]*(3-2*move[i])
        item.part.group.position.set(0,item.dy*(1-u),item.dz*(1-u))
        item.part.matt.color.setScalar(.92+.26*(1-u))
        if(move[i]!==wanted)active=true
      }
      return active
    }
  }
}

export function canalModel(canvas:HTMLCanvasElement,signal:AbortSignal,lost:()=>void,bench:Bench){
  let pick:(x:number,y:number)=>Timber|undefined=()=>undefined
  let hit:(ray:Raycaster)=>Timber|undefined=()=>undefined
  const ray=new Raycaster(),spot=new Vector2()
  const viewer=propView(canvas,signal,lost,{
    yaw:-.147,pitch:.691,low:.328,high:1.184,turn:.734,width:19.5,height:10.4,
    speed:1.85,max:1,followBounds:true,
    pose(root){
      const land=new Group(),dock=new Group()
      root.add(land,dock)
      const fill=cut(land),hull=vessel(dock,bench)
      hit=hull.pick
      return (position,dt)=>{
        const water=bench.site==='cut'
        land.visible=water;dock.visible=!water
        if(water){fill(position);return false}
        return hull.update(dt)
      }
    },
    register(root,camera){
      pick=(x,y)=>{
        const a=canvas.getBoundingClientRect()
        if(!a.width||!a.height||bench.site!=='ship'||!root.visible)return
        // One centre ray first. The oar shaft may only span three CSS
        // pixels. Sample the immediate contact patch only on a miss.
        const probe=(dx:number,dy:number)=>{
          ray.setFromCamera(spot.set(2*(x+dx-a.x)/a.width-1,1-2*(y+dy-a.y)/a.height),camera)
          return hit(ray)
        }
        return probe(0,0)??probe(0,-7)??probe(0,7)??probe(-7,0)??probe(7,0)
      }
    }
  })
  return {...viewer,hit:(x:number,y:number)=>pick(x,y)}
}
