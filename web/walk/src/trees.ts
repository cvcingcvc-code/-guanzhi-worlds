import {Kit, type V, wood, leaf, snow, tint, mix,seeded,willow} from './kit'
import {TAU} from './places'
import {frost} from './craft'
import {willowStem,type Stem} from './willow-form'
import {blooming} from './plum'

// One continuous knotted trunk. The drifting ridges join across bends,
// so a person looking up from the roots never sees open cylinder ends.
function grove(k:Kit,stem:Stem[],seed:number,bark:number){
  const n=14,rand=seeded(924+Math.round(seed*87))
  const flutes=Array.from({length:n},(_,j)=>.925+rand()*.147+(j%3?.014:.071))
  const rows=stem.map(({at:[x,y,z],r},i)=>flutes.map((f,j):V=>{
    const phi=TAU*j/n+.26*Math.sin(y*1.39+seed)+.031*i
    const spread=f*r*(.964+.079*rand())
    return [x+spread*Math.sin(phi),y,z+spread*Math.cos(phi)]
  }))
  for(let i=1;i<rows.length;i++)k.trackLimb(stem[i-1].at,stem[i].at,stem[i-1].r*1.083)
  for(let j=0;j<n;j++){
    const l=(j+1)%n
    const tinting=.87+rand()*.247
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1][j],b=rows[i-1][l],c=rows[i][l],d=rows[i][j]
      const base=tint(bark,(.859+rand()*.182)*tinting)
      k.quad(a,b,c,d,i===1?0x39382a:base,wood,i===1?base:tint(base,1.095))
      if(i===rows.length-1)k.tri(c,d,stem[i].at,bark,wood)
      k.detail(2,()=>{
        const v=.383+.145*Math.sin(j+i*.4)
        const p=mix(a,b,v),q=mix(d,c,v)
        const s=mix(a,b,v+.054+.122*rand()),t=mix(d,c,v+.054+.122*rand())
        for(const u of [p,s,q,t]){
          const [x,,z]=u===p||u===s?stem[i-1].at:stem[i].at
          u[0]+=(u[0]-x)*.032;u[2]+=(u[2]-z)*.032
        }
        const high=tint(0x7d7847,.834+.222*rand())
        if(rand()>.4)k.tri(p,s,mix(p,q,.872),tint(base,.655),wood)
        if(rand()>.45)k.tri(t,q,mix(t,s,.253+rand()*.727),i<4?high:tint(base,1.41),wood)
      })
    }
    if(j%2===0){
      const v=rows[0][j],y=.36+rand()*.29
      k.bar([.054*rand(),y,.083],[v[0]*1.47,-.025,v[2]*1.47],.129,bark,wood,6,.064)
    }
  }
}

function bough(k:Kit,a:V,b:V,c:V,r:number,phase:number,bark:number){
  const middle=mix(a,b,.568)
  middle[1]+=.127*Math.sin(phase*3.1)
  middle[0]+=.128*Math.cos(phase)
  middle[2]-=.128*Math.sin(phase)
  // Extend the two ends inside their neighbours. The trunk is deliberately
  // heavier than the tips and the nearer twigs taper to a single bud.
  for(const [u,v,x,y] of [[a,middle,r,r*.759],[middle,b,r*.778,r*.531],[b,c,r*.57,r*.144]] as const)
    k.limb(mix(u,v,-.036),mix(u,v,1.024),x,bark,6,y)
  k.detail(2,()=>{
    const elbow=mix(middle,b,.29)
    const joint:V=[elbow[0]-.243*Math.cos(phase),elbow[1]+.217,elbow[2]+.239*Math.sin(phase)]
    const bud:V=[joint[0]-.126*Math.cos(phase+.35),joint[1]+.339,joint[2]+.181*Math.sin(phase+.35)]
    k.bar(elbow,joint,.041,bark,wood,5,.021)
    k.bar(joint,bud,.024,bark,wood,4,.003)
    const side=mix(joint,bud,.3)
    k.bar(side,[side[0]+.139*Math.sin(phase),side[1]+.124,side[2]+.137*Math.cos(phase)],.013,bark,wood,4,.004)
  })
}

export function tree(k:Kit,plum=false,scale=1,bloom=false,bankZ=0){
  const bark=plum?0x4a3430:0x4b4235,r=k.random
  const lean=plum?.44:.71
  const stem=plum?null:willowStem(bankZ)
  const end:V=stem?stem[8].at:[lean,scale*2.93,.07]
  const crook:V=stem?stem[5].at:[.06,1.58*scale,.23]
  if(stem)grove(k,stem,bankZ,bark)
  else{
    k.limb([0,-.08,0],crook,.276,bark,10,.196)
    k.limb(crook,end,.199,bark,9,.12)
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      k.bar([0,.69,0],[Math.cos(a)*.44,-.038,Math.sin(a)*.44],.175,0x473529,wood,6,.087)
    }
  }
  if(bloom)blooming(k,crook)
  for(let i=0;i<8;i++){
    const a=i*2.4+(stem ? .413*Math.sin(bankZ) : 0),length=scale*(1.26+1.73*r())
    const u=i%2?1:r()
    const index=i%2?8-.53*(i>>1):5+2.93*u
    const base=stem?mix(stem[Math.floor(index)].at,stem[Math.ceil(index)].at,index%1):mix(crook,end,u)
    const drift=stem ? .472 : 0
    const b:V=[lean+length*.65*Math.sin(a),base[1]+(stem ? .66 : .34)+r(),drift+length*.66*Math.cos(a)]
    const tip:V=[lean+length*Math.sin(a),b[1]+.43+r()*.96,drift+length*Math.cos(a)]
    if(stem)bough(k,base,b,tip,.078+.024*Math.sin(i*13.57+bankZ)+.01*length,a,bark)
    else{
      k.limb(base,b,.119,bark,6,.076)
      k.limb(b,tip,.078,bark,5,.025)
    }
    if(plum)k.bar([b[0],b[1]+.055,b[2]],[tip[0],tip[1]+.012,tip[2]],.042,frost,snow,4,.015)
    for(let j=0;j<4;j++){
      const from=mix(b,tip,j/4),q=a+r()*2.2-1.1
      const to:V=[from[0]+Math.sin(q)*.84,from[1]+r()*.83,from[2]+Math.cos(q)*.84]
      k.bar(from,to,.036,bark,wood,4,.008)
      if(plum){
        for(let i=0;i<4;i++){
          const p=mix(from,to,r()),s=.038+.045*r()
          k.ball(...p,s,s*.82,s,tint(r()<.45?0xef4444:0xc51631,.79+r()*.5),leaf,4,2)
          if(i===1)k.ball(p[0]+.03,p[1]+.04,p[2]+.02,.036,.041,.037,0xffbbb6,leaf,4,2)
        }
      }else{
        for(let g=0;g<3;g++){
          const source=mix(from,to,r()),length=.82+r()*2.9
          const color=tint(r()>.5?0x758344:0x3f624c,.73+r()*.45)
          let prev=source
          for(let i=1;i<=9;i++){
            const u=i/9,sg=i%2>0?1:-1
            const p:V=[source[0]+Math.sin(u*2+g)*u*.19,source[1]-u*length,source[2]+u*.25]
            k.detail(1,()=>k.quad(prev,[prev[0]+.015,prev[1],prev[2]+.015],[p[0]+.015,p[1],p[2]+.015],p,0x534d2d,willow))
            for(const d of [-1,1]){
              const v=mix(prev,p,d<0?.28:.72)
              const blade=()=>k.tri(v,[v[0]+.047*sg*d,v[1]-.096,v[2]+.029*d],[v[0]+.051*sg*d,v[1]-.236,v[2]+.075*d],tint(color,.8+r()*.42),willow)
              if(g===0||d===-1&&i%2===0)blade()
              else k.detail(1,blade)
            }
            prev=p
          }
        }
        for(let j=0;j<21;j++){
          const p=mix(from,to,r())
          const x=p[0]+r()*.9-.45,z=p[2]+r()*.9-.45,y=p[1]+r()*.5-.25
          const c=tint(r()>.3?0x536841:0x8d9440,.65+r()*.64)
          const dir=TAU*r(),ax=Math.cos(dir),az=Math.sin(dir)
          const cluster=()=>k.quad([x,y+.104,z],[x+ax*.034+az*.045,y,z+az*.034-ax*.045],
            [x+ax*.117,y-.15,z+az*.117],[x+ax*.033-az*.046,y,z+az*.033+ax*.046],c,leaf)
          if(j%2)cluster();else k.detail(1,cluster)
        }
      }
    }
  }
}
export function distantPines(k:Kit,x:number,y:number,z:number,s:number,white:boolean){
  const height=s*(white?.74:.82)
  k.pole(x,y,z,height*.81,s*.016,0x2b3026,wood,5)
  for(let i=0;i<8;i++){
    const a=i*2.4,length=s*.17*(1-i*.088),b=y+height*(.3+.074*i)
    const xx=x+length*Math.cos(a),zz=z+length*Math.sin(a)
    k.bar([x,b,z],[xx,b+length*.26,zz],s*.014,0x363931,wood,4,.02)
    const r=s*(.137-i*.006)
    k.ball(xx,b+length*.41,zz,r*1.32,r*.79,r,0x384d43,leaf,6,3)
    if(white)k.ball(xx,b+length*.41+r*.32,zz,r*1.14,r*.52,r*.94,0xe6edf0,snow,6,3)
  }
}
