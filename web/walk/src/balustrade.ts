import {Kit,type V,stone,snow,seeded,tint} from './kit'
import {court,stoneHeight,terraceWalls,parapets,firstPost,lastPost} from './places'
import {frost} from './craft'

// Sections are translated up the stair, rather than tilted. Posts stay
// plumb. A sloped coping meets each tread and never shares a cap with
// the level terrace behind it.
const pale=0xb9b6ae,base=0x888982,cream=0xd3cbbd
function pier(k:Kit,x:number,y:number,z:number){
  k.box(x,y+.456,z,.192,.916,.192,0xa4a29c,stone,cream)
  k.box(x,y+.184,z,.25,.134,.25,base,stone,pale)
  k.box(x,y+.829,z,.232,.072,.232,pale,stone,cream)
  k.detail(1,()=>{
    // A rim of snow rests only on the crown, above the neck.
    k.lathe(x,y+.862,z,[[0,.12],[.031,.098],[.072,.097],[.128,.137],[.201,.113],[.221,.076],[.239,0]],cream,stone,8)
    k.lathe(x,y+1.014,z,[[0,.149],[.055,.119],[.086,.079],[.099,0]],frost,snow,8)
  })
  k.detail(2,()=>{
    k.box(x,y+.763,z,.208,.031,.208,base)
    k.box(x,y+.282,z,.217,.049,.217,cream)
  })
}
function parapet(k:Kit,a:V,b:V,n:number,width=.128){
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz)
  const place=(t:number,h:number,r=0):V=>[a[0]+t*dx-r*dz/length,a[1]+(b[1]-a[1])*t+h,a[2]+t*dz+r*dx/length]
  const slope=b[1]!==a[1]
  function beam(t:number,u:number,h:number,y:number,w:number,col:number,top:number,material=stone){
    const p=(s:number,f:number,offset:number)=>place(s,f,w*offset)
    k.quad(p(t,h,1),p(u,h,1),p(u,y,1),p(t,y,1),col,material,top)
    k.quad(p(u,h,-1),p(t,h,-1),p(t,y,-1),p(u,y,-1),col,material,top)
    k.quad(p(u,y,1),p(u,y,-1),p(t,y,-1),p(t,y,1),top,material)
    k.quad(p(t,h,-1),p(u,h,-1),p(u,h,1),p(t,h,1),col,material)
    for(const s of [t,u])k.quad(p(s,h,-1),p(s,h,1),p(s,y,1),p(s,y,-1),col,material,top)
  }
  beam(slope?-.03:0,slope?1.03:1,slope?-.169:-.018,.141,width,base,pale)
  beam(0,1,.639,.733,.08,base,cream)
  k.detail(1,()=>{
    beam(0,1,.129,.175,width+.011,0xa4a19b,cream)
    beam(0,1,.727,.757,.075,0xd6dde1,frost,snow)
  })
  for(let i=0;i<=n;i++){
    pier(k,...place(i/n,0))
    if(i===n)break
    const s=i/n+.092/length,t=(i+1)/n-.092/length
    beam(s,t,.127,.482,.043,base,pale)
    k.detail(1,()=>{
      beam(s,t,.454,.504,.066,pale,cream)
      for(const offset of [.243,.757]){
        const mid=s+(t-s)*offset
        beam(mid-.027/length,mid+.027/length,.49,.65,.05,pale,cream)
      }
    })
    k.detail(2,()=>{
      const mid=(s+t)/2
      // The bevel is cut into each panel face. The inner field is a
      // shallow recess, so the shadow changes when walking past it.
      for(const side of [-1,1]){
        const corners=(inset:number,inlay:number)=>{
          const l=s+inset/length,r=t-inset/length
          const h=.172+inset*.72,u=.439-inset*.72
          return [[l,h],[r,h],[r,u],[l,u]].map(([x,y])=>place(x,y,inlay*side))
        }
        const edge=corners(.038,.054),inner=corners(.068,.045)
        for(let j=0;j<4;j++){
          const next=(j+1)%4
          k.quad(edge[j],edge[next],inner[next],inner[j],pale,stone,base)
        }
        k.quad(inner[0],inner[1],inner[2],inner[3],0xa8a8a3,stone,0x888b87)
        const medallion=(p:number,h:number):V=>place(mid+p/length,.306+h,.057*side)
        for(const end of [-1,1]){
          k.tri(medallion(0,.078),medallion(.149*end,0),medallion(0,0),cream)
          k.tri(medallion(0,0),medallion(.149*end,0),medallion(0,-.078),pale)
        }
      }
    })
  }
}
function retaining(k:Kit,side:number,left:number,right:number){
  const x=side*(left+right)/2,w=right-left,front=-7.966
  const random=seeded(Math.round(114*left))
  k.box(x,1.064,-10.379,w,1.65,4.814,0x716e63)
  const h=.379
  for(let i=0;i<4;i++){
    const bottom=court+.041+i*h,upper=bottom+h-.012
    const joints=(i%2?[0,.131,.375,.627,.867,1]:[0,.258,.492,.728,1])
    for(let j=1;j<joints.length;j++){
      const l=x+w*(joints[j-1]-.5)+.005,r=x+w*(joints[j]-.5)-.005
      const face=tint(0xada696,.86+.179*random())
      k.quad([l,bottom,front],[r,bottom,front],[r,upper,front],[l,upper,front],tint(face,.847),stone,face)
    }
    for(const edge of [-1,1]){
      const end=x+(w/2+.003)*edge
      for(let j=0;j<4;j++){
        const f=front-1.2*j,b=f-1.186
        const face=tint(0xa79f8f,.84+.14*random())
        k.quad([end,bottom,f],[end,bottom,b],[end,upper,b],[end,upper,f],tint(face,.87),stone,face)
      }
    }
  }
  k.box(x,.338,-10.365,w+.046,.188,4.879,base)
  k.box(x,1.822,-10.367,w+.012,.107,4.845,base)
  k.box(x,1.923,-10.367,w+.068,.127,4.927,pale,stone,cream)
  k.box(x,2.002,-10.367,w+.061,.046,4.915,0xcbd2d4,snow,frost)
  parapet(k,[side*(left+.17),2.02,-8.185],[side*(right-.17),2.02,-8.185],3)
}
export function terraceSide(k:Kit,side:number){
  for(const [left,right] of terraceWalls)retaining(k,side,left,right)
  k.finish()
  for(const x of parapets){
    parapet(k,[x*side,stoneHeight(firstPost),firstPost],[x*side,stoneHeight(lastPost),lastPost],4,.179)
  }
  k.finish()
}
