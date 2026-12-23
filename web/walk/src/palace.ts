import {Kit, type V, stone,wood,copper,snow,wet,tint} from './kit'
import {props,court,stoneHeight,findPin} from './places'
import {brass,red,jade,frost,marble,tiles,lattice,standingLamp,teaTable,lantern} from './craft'
import {flags,steps} from './masonry'
import {bracket,plumMoon} from './joinery'
import {tree,distantPines} from './trees'

function baluster(k:Kit,x:number,y:number,z:number){
  k.box(x,y+.428,z,.196,.926,.196,marble)
  k.box(x,y+.781,z,.234,.097,.234,0xdecdb4)
  k.detail(1,()=>{
    k.ball(x,y+.979,z,.133,.189,.133,0xd5cbb5,stone,8,5)
    k.ball(x,y+1.064,z,.143,.096,.143,frost,snow,7,4)
  })
}
function rail(k:Kit,from:V,to:V,count:number){
  const p=(t:number,y:number):V=>[from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t+y,from[2]+(to[2]-from[2])*t]
  for(const h of [.12,.63,.722])k.bar(p(0,h),p(1,h),h<.7?.081:.071,h<.7?marble:frost,h<.7?stone:snow)
  for(let i=0;i<=count;i++){
    baluster(k,...p(i/count,0))
    if(i!==count)for(const a of [.23,.47,.71]){
      const spindle=()=>k.pole(...p((i+a)/count,.1),.52,.045,marble,stone,6)
      if(a===.47)spindle();else k.detail(1,spindle)
    }
  }
}
function column(k:Kit,x:number,z:number,h:number,r:number){
  k.box(x,.129,z,r*2.83,.25,r*2.83,marble)
  k.pole(x,.21,z,.195,r*1.31,0xd7ccb3,stone,12)
  k.pole(x,.35,z,h-.35,r,red,wood,14,r*.918)
  for(const a of [.39,.47,h-.6,h-.48,h-.294])k.detail(1,()=>k.pole(x,a,z,.069,r*1.044,a===.39||a===h-.48?jade:brass,copper,12))
  for(let t=0;t<3;t++)k.box(x,h-.2+t*.195,z+.151*t,r*(2.4+t*1.72),.181,r*(2.32+t*1.62),t===1?jade:0x2a4651,wood)
}
function wing(k:Kit,w:number,h:number,segments:number,lit:boolean,main=false,plum=false){
  k.box(0,h*.5,-2,w,h,2.85,red,wood)
  k.box(0,h-.064,-.5,w,.342,.19,jade,wood)
  const step=w/segments
  for(let i=0;i<segments;i++){
    const x=(i+.5)*step-w/2
    column(k,x-step*.5,.036,h,main?.37:.24)
    k.detail(1,()=>bracket(k,x-step*.5,h+.173,.232,true,main?1.09:.87))
    if(plum&&i===0)plumMoon(k,x+.112)
    else for(const side of [-1,1]){
      lattice(k,x+side*.225*step,h*.538,-.371,.397*step,h*.548,lit&&i%3!==0,true,!main)
      const mid=x+side*.225*step
      k.box(mid,.61,-.32,.399*step,.85,.093,0x71251d,wood)
      k.detail(1,()=>{
        k.box(mid,.614,-.256,.343*step,.658,.067,0x8b3022,wood)
        for(const d of [-1,1]){
          k.box(mid,.619+.361*d,-.208,.371*step,.058,.056,0x59221a,wood)
          k.box(mid+.187*step*d,.617,-.216,.059,.773,.055,0x59221a,wood)
        }
        k.box(mid,1.16,-.217,.395*step,.085,.076,0x922e1f,wood)
      })
    }
    k.box(x,h+.09,.354,step*.63,.31,.064,0x165552)
    k.ball(x,h+.115,.405,.113,.121,.051,brass,copper,6,3)
    if(i%2===0||main)lantern(k,x+(plum&&i===0?-2.18:0),h-.723,.89,main?.332:.258,true)
  }
  column(k,w/2,.036,h,main?.37:.24)
  k.detail(1,()=>bracket(k,w/2,h+.173,.232,true,main?1.09:.87))
  k.detail(2,()=>{
    for(let i=0;i<segments;i++){
      if(plum&&i===0)continue
      const x=(i+.5)*step-w/2
      for(const a of [-1,1]){
        const grip=x+a*.071*step
        k.box(grip,1.092,-.174,.182,.221,.058,0x9c6635,copper)
        for(const d of [-1,1])k.ball(grip,1.09+.086*d,-.138,.019,.019,.021,brass,copper,6,3)
        k.ball(grip,1.06,-.115,.057,.046,.052,brass,copper)
        for(let m=0;m<10;m++){
          const hand=(j:number):V=>[grip+.076*Math.sin(j*Math.PI*.2),.993+.076*Math.cos(j*Math.PI*.2),-.084]
          k.bar(hand(m),hand(m+1),.013,0xb59751,copper,5)
        }
      }
    }
  })
  k.box(0,h+.285,0,w+.69,.51,1.43,0x194448,wood)
  for(const a of [0,.44,.53])k.box(0,h+a,.735,w+.83,.065,.064,brass,copper)
  k.at(0,0,-1.671,0,()=>tiles(k,h+.58,w+3.1,7.15,main?2.83:1.765,true,1))
}
function courtStone(k:Kit){
  k.slab(0,.19,0,46,46,0x82888a,wet)
  for(let j=-8;j<20;j++){
    for(let i=-12;i<=12;i++){
      const x=i*1.441,z=j+.5
      const path=Math.abs(i)<2
      const covered=!path&&(Math.abs(x)>8.9&&Math.abs(z-5.4)>1.43&&Math.abs(z+5.12)>1.34)
      const tone=tint(covered?frost:path?0xbcb7ab:0x909496,.92+k.random()*.136)
      if(!path)k.slab(x,court,z,1.423,.984,tone,covered?snow:wet)
      if(covered&&k.random()>.73)k.ball(x,court+.027,z,.82,.083,.56,frost,snow,6,3)
    }
    if(j%8===0)k.finish()
  }
  flags(k)
  k.finish()
  const top=stoneHeight(-14)
  k.box(0,top/2-.03,-16.88,35,top,8.21,0x827e76,stone)
  for(let j=0;j<7;j++)for(let i=-9;i<=9;i++)k.slab(i*1.79,top,-13.26-j,1.767,.982,tint(0xb8b3aa,.91+.143*k.random()),wet)
  for(const side of [-1,1]){
    for(const [x,w] of [[7,5.6],[15.264,4.074]]){
      k.box(side*x,1.07,-10.37,w,1.69,4.857,0x9d9686,stone)
      k.box(side*x,1.93,-10.37,w+.07,.19,4.931,marble)
      k.slab(side*x,2.032,-10.37,w+.08,4.928,frost,snow)
      rail(k,[side*(x-w*.5),2.02,-8.22],[side*(x+w*.5),2.02,-8.22],4)
    }
    for(const x of [4.221,9.567,13.31])rail(k,[side*x,court,-7.85],[side*x,top,-12.79],4)
  }
  for(const a of [-11.4,0,11.4])steps(k,a)
  k.finish()
}
function bronze(k:Kit){
  k.box(0,.24,0,1.39,.47,1.26,marble)
  k.box(0,.551,0,1.47,.169,1.32,0x93836d,stone)
  const patina=0x45635d
  k.lathe(0,.64,0,[[0,.42],[.09,.47],[.14,.33],[.26,.36],[.47,.53],[.66,.56],[.77,.41],[.79,.55],[.94,.58],[1,.52],[1.07,.17],[1.2,.12],[1.27,0]],patina,copper,16)
  for(const h of [.69,1.351,1.527])k.pole(0,h,0,.041,h===.69?.45:.572,brass,copper,16)
  for(const a of [-1,1])k.ball(.525*a,1.294,0,.13,.166,.1,brass,copper,8,4)
  k.ball(0,1.61,0,.581,.188,.581,frost,snow,12,5)
}
export function palaceStage(k:Kit){
  courtStone(k)
  k.finish()
  const top=stoneHeight(-14)
  for(const a of [-1,1]){
    for(const z of [-10.55,8.82]){
      k.at(a*16,0.25,z,-a*Math.PI/2,()=>wing(k,19.36,4.561,3,true,false,a===-1&&z>0))
      k.finish()
    }
    k.at(a*10.4,top,-18.545,0,()=>wing(k,14.42,5.6,3,true,true))
    k.finish()
    for(let i=0;i<14;i++)distantPines(k,a*(21+k.random()*8),0,-24+i*4.19,6+k.random()*8.6,true)
    k.finish()
  }
  k.at(0,top,-19.48,0,()=>{
    k.box(0,3.2,-3.44,7.42,6.51,1.47,0x591917,wood)
    k.box(0,5.39,1.56,3.12,1.05,.17,brass,copper)
    k.sign(0,5.39,1.656,3.033,.975,'承霁殿')
    for(const s of [-1,1])lantern(k,s*1.56,4.57,1.07,.379,true)
    k.box(0,7.88,-1.87,31.96,1.451,5.36,0x5c261a,wood)
    k.box(0,7.84,-.232,32.3,.48,5.41,jade,wood)
    k.box(0,7.76,2.501,32.4,.13,.3,brass,copper)
    k.at(0,0,-2.66,0,()=>{
      tiles(k,8.21,34.91,11.271,3.58,true,1)
      k.box(0,11.21,0,25.4,2.21,5.1,red,wood)
      k.box(0,11.78,2.41,25.93,.73,1.31,jade,wood)
      for(let i=-6;i<=6;i++){
        const x=i*1.86
        k.box(x,11.055,2.593,1.58,.982,.185,0x4f1c19,wood)
        k.box(x,11.07,2.694,1.43,.731,.04,0x58392b,wood)
        for(let j=-3;j<=3;j++)k.box(x+.19*j,11.073,2.733,.058,.736,.045,0xa55b31,wood)
        for(const d of [-1,1]){
          k.box(x,11.076+.245*d,2.756,1.468,.044,.037,brass,copper)
          k.box(x,11.8+.281*d,3.086,1.91,.048,.049,brass,copper)
        }
        k.box(x+.929,11.34,2.74,.21,1.683,.45,0xa2311c,wood)
        k.box(x,11.783,3.085,1.29,.407,.096,0x17343e,wood)
        k.ball(x,11.791,3.126,.174,.163,.101,brass,copper,8,4)
      }
      tiles(k,12.13,30.87,9.66,3.11,true,1)
    })
  })
  k.finish()
  k.at(0,court,20.72,Math.PI,()=>wing(k,36,5.19,7,true,true))
  k.finish()
  // Group pairs by their distance down the avenue. A single large
  // bounding box would keep even the rear lights at reading distance.
  const lamps=props.snow.filter(o=>o.kind==='lamp')
  for(const z of new Set(lamps.map(o=>o.z))){
    for(const o of lamps)if(o.z===z)k.at(o.x,stoneHeight(z),z,0,()=>standingLamp(k,0,0,0,true))
    k.finish()
  }
  for(const o of props.snow){
    if(o.kind==='lamp')continue
    k.at(o.x,stoneHeight(o.z),o.z,-Math.sign(o.x)*Math.PI*.5,()=>{
      if(o.kind==='plum')tree(k,true,1.03,o.x===findPin('catkin')!.marker.x)
      if(o.kind==='table')teaTable(k,'scroll')
      if(o.kind==='vessel')teaTable(k,'drum')
      if(o.kind==='lion')bronze(k)
      if(o.kind==='rock'){
        k.ball(0,.51,0,.747,.677,.581,0x505b5e,stone,7,4)
        k.ball(0,.952,0,.633,.323,.46,frost,snow,6,4)
      }
    })
    if(o.kind==='plum'||o.kind==='vessel'||o.kind==='table')k.finish()
  }
  k.finish()
}
