import {Kit, type V, wood, leaf, snow, tint, mix,seeded,petal,willow} from './kit'
import {TAU} from './places'
import {frost} from './craft'

/** Low, forward-facing sprigs on the plum at the poetry stop. Each blossom
 * folds five cup-shaped petals around the stamens. Do not disturb the world's seed. */
function blooming(k:Kit,base:V){
  const rand=seeded(232),bark=0x4b3033
  function flower(origin:V,s:number){
    const yaw=rand()*2.35-1.17,pitch=rand()*1.56-.81
    const spin=rand()*TAU,a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch)
    const point=(u:number,v:number,w:number):V=>[
      origin[0]+s*(u*a+v*b*d+w*b*c),origin[1]+s*(v*c-w*d),origin[2]+s*(-u*b+v*a*d+w*a*c)]
    const hue=rand(),color=hue>.69?0xffb7b3:hue>.25?0xff6c80:0xed304c
    for(let j=0;j<5;j++){
      const angle=spin+TAU*j/5,e=Math.sin(angle),f=Math.cos(angle)
      const p=(x:number,y:number,z:number)=>point(f*x-e*y,f*y+e*x,z)
      const tip=p(0,1.05,.23)
      k.quad(p(-.17,.08,0),p(.16,.08,.07),p(.38,.71,.26),p(-.39,.69,.23),tint(color,.74),petal,color)
      k.tri(p(-.39,.69,.23),p(.38,.71,.26),tip,tint(color,1.11),petal)
    }
    k.ball(...point(0,0,.26),.17*s,.17*s,.17*s,0xffcb5b,petal,5,2)
  }
  function twig(points:V[],thickness:number){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],t=thickness*(1-(i-1)/points.length)
      k.bar(a,b,t,bark,wood,7,t*.64)
      if(Math.abs(b[1]-a[1])<.34)k.bar([a[0],a[1]+t*.81,a[2]],[b[0],b[1]+t*.61,b[2]],t*.59,frost,snow,5,t*.24)
      for(let j=0;j<4;j++){
        const [x,y,z]=mix(a,b,.19+j*.237)
        const side=j%2?.16:-.14
        const q:V=[x+side*rand(),y+side*(.25+rand()),z+.09+rand()*.2]
        k.bar([x,y,z],q,.013,bark,wood,5,.005)
        flower(q,.067+rand()*.058)
        const v=mix([x,y,z],q,.55)
        if(rand()>.53)flower(v,.036+rand()*.052)
        else k.ball(...v,.036,.045,.031,0xcd2843,leaf,7,4)
      }
    }
  }
  twig([base,[-.32,1.94,.34],[-.74,1.93,.31],[-1.21,2.19,.23],[-1.68,2.09,.38]],.063)
  twig([[-.74,1.93,.31],[-.92,2.42,.27],[-.78,2.78,.39]],.031)
  twig([[.266,2.24,.16],[.68,2.11,.12],[1.09,2.24,.31],[1.25,2.56,.33]],.055)
  for(let i=0;i<36;i++){
    const angle=i*2.399,dist=.42+rand()*.86
    const x=dist*Math.cos(angle),z=dist*Math.sin(angle)
    if(i%4===0)k.ball(.64*x,.014,.64*z,.38,.092,.26,0xe1eef4,snow,7,3)
    k.slab(x,.033+rand()*.019,z,.037,.06,i%2?0xcd3652:0xfb9a9a,leaf)
  }
}

export function tree(k:Kit,plum=false,scale=1,bloom=false){
  const bark=plum?0x4a3430:0x4b4235,r=k.random
  const lean=plum?.44:.71
  const end:V=[lean,scale*2.93,.07]
  const crook:V=[.06,1.58*scale,.23]
  k.limb([0,-.08,0],crook,.276,bark,10,.196)
  k.limb(crook,end,.199,bark,9,.12)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    k.bar([0,.69,0],[Math.cos(a)*.44,-.038,Math.sin(a)*.44],.175,0x473529,wood,6,.087)
  }
  if(bloom)blooming(k,crook)
  for(let i=0;i<8;i++){
    const a=i*2.4,length=scale*(1.26+1.73*r())
    const base=i%2?end:mix(crook,end,r())
    const b:V=[lean+length*.65*Math.sin(a),base[1]+.34+r(),length*.66*Math.cos(a)]
    const tip:V=[lean+length*Math.sin(a),b[1]+.43+r()*.96,length*Math.cos(a)]
    k.limb(base,b,.119,bark,6,.076)
    k.limb(b,tip,.078,bark,5,.025)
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
