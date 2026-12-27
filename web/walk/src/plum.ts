import {Kit,type V,mix,petal,seeded,snow,tint,wood} from './kit'
import {clamp,TAU} from './places'
import {frost} from './craft'

// Piecewise curve through the three forks. Small flower stalks and snow
// share this spine so they cannot drift free when the branch bends.
function spray(k:Kit,controls:V[],thickness:number){
  const n=controls.length-1
  const p=(i:number)=>controls[clamp(i,0,n)]
  const axis=(fraction:number):V=>{
    const time=clamp(fraction,0,n),i=Math.floor(time),u=time-i
    const a=p(i-1),b=p(i),c=p(i+1),d=p(i+2)
    return b.map((v,j)=>v+.5*u*((c[j]-a[j])+u*((2*a[j]-5*v+4*c[j]-d[j])+
      u*(3*(v-c[j])+d[j]-a[j])))) as V
  }
  const count=n*5,sign=controls[1][0]<controls[0][0]?-1:1
  const rows=Array.from({length:count+1},(_,i)=>{
    const f=i*n/count,here=axis(f),a=axis(f-.01),b=axis(f+.01)
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
    const uv=Math.hypot(x,y),len=Math.hypot(uv,z)
    const up:V=[-sign*y/uv,sign*x/uv,0]
    const side:V=[-sign*x*z/(uv*len),-sign*y*z/(uv*len),sign*uv/len]
    const r=thickness*(1-i/count*.88)*(1+.041*Math.sin(i*2.35))
    const at=(angle:number,scale=1):V=>{
      const radius=r*scale*(1+.055*Math.sin(angle*3+i*.27))
      return here.map((v,j)=>v+radius*(Math.cos(angle)*up[j]+Math.sin(angle)*side[j])) as V
    }
    // The raised part narrows to nothing at the branch tip, at a break
    // and on nearly vertical shoots. Both flanks sink into the bark.
    const drift=clamp((up[1]-.66)*3,0,1)*Math.min(1,i*.55,(count-i)*.6)
    const crown=[-.94,-.56,.023,.52,.83].map((t,j)=>{
      const f=.74+.25*Math.sin(i*.92+j*.13)
      const scale=j===0||j===4?.87:.84+drift*(.62-.38*Math.abs(t))*f
      return at(t+.16*Math.sin(.73*i),scale)
    })
    return {wood:Array.from({length:8},(_,j)=>at(j*TAU/8)),crown,drift}
  })
  for(let i=1;i<=count;i++){
    const a=rows[i-1],b=rows[i]
    for(let j=0;j<8;j++){
      const m=(j+1)%8
      k.quad(a.wood[j],a.wood[m],b.wood[m],b.wood[j],tint(0x54332c,.86+.18*Math.cos(7*j+2.53)),wood)
      if(i===count)k.tri(b.wood[m],b.wood[j],p(n),0x482721,wood)
    }
    if(a.drift||b.drift)for(let j=0;j<4;j++){
      k.quad(a.crown[j],a.crown[j+1],b.crown[j+1],b.crown[j],j===0||j===3?0xc0cfe3:frost,snow)
    }
  }
  return axis
}

// Five overlapping petals. Dark throats, buckled tips and a second, finer
// ring of stamens read in the study lens. The silhouette survives at distance.
export function blooming(k:Kit,base:V){
  const rand=seeded(232)
  function flower(origin:V,radius:number){
    k.blossoms.push(k.world(...origin))
    const yaw=rand()*2.35-1.17,pitch=rand()*1.56-.81
    const spin=rand()*TAU,a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch)
    const s=radius*.755
    const point=(u:number,v:number,w:number):V=>[
      origin[0]+s*(u*a+v*b*d+w*b*c),origin[1]+s*(v*c-w*d),origin[2]+s*(-u*b+v*a*d+w*a*c)]
    const hue=rand(),colour=hue>.69?0xffc5bb:hue>.25?0xf97e84:0xe6415a
    const throat=hue>.69?0xc65c65:0xad1737
    for(let j=0;j<5;j++){
      const angle=spin+TAU*j/5,e=Math.sin(angle),f=Math.cos(angle)
      const swell=.27+.105*Math.cos(j*4+spin)
      const p=(x:number,y:number,z:number)=>point(f*x-e*y,f*y+e*x,z)
      const l=p(-.425,.58,swell),r=p(.422,.60,swell-.13)
      const h=p(-.357,.843,swell+.074),m=p(-.081,.972,swell+.116),n=p(.21,.94,swell+.071)
      const q=p(.385,.81,swell-.046)
      k.quad(p(-.08,.021,-.06),p(.095,.022,.016),r,l,throat,petal,colour)
      k.quad(l,r,q,h,colour,petal,tint(colour,1.09))
      k.quad(h,q,n,m,tint(colour,1.09),petal,tint(colour,1.23))
      k.detail(2,()=>{
        k.tri(h,m,p(-.212,.978,swell+.06),tint(colour,1.17),petal)
        k.tri(m,n,p(.096,1.023,swell+.18),tint(colour,1.2),petal)
      })
    }
    k.ball(...point(0,0,.08),.142*s,.14*s,.14*s,0xe4ab4e,petal,5,2)
    k.detail(2,()=>{
      for(let j=0;j<8;j++){
        const angle=spin+j*TAU/8,x=Math.sin(angle),y=Math.cos(angle)
        const h=.199+.188*Math.sin(angle*1.8+2.67)**2,r=.224+.039*(j%2)
        const t=point(r*x,r*y,h)
        k.tri(point(x*.053-y*.025,y*.053+x*.025,.02),point(x*.053+y*.025,y*.053-x*.025,.02),t,0xffdda3,petal)
        k.tri(point(r*x-.049,r*y-.024,h),point(r*x+.049,r*y-.036,h),point(r*x,r*y+.066,h+.038),0xffdd74,petal)
      }
    })
  }
  function twig(points:V[],r:number){
    const along=spray(k,points,r)
    for(let i=0;i<points.length-1;i++){
      for(let j=0;j<4;j++){
        const start=along(i+.19+j*.237),[x,y,z]=start,side=j%2?.16:-.14
        const q:V=[x+side*rand(),y+side*(.25+rand()),z+.09+rand()*.2]
        const v=mix(start,q,.55)
        v[0]+=side*.116;v[1]+=.023
        k.bar(start,v,.011,0x5b302a,wood,5,.008)
        k.bar(mix(v,start,.038),q,.008,0x713729,wood,5,.004)
        flower(q,.067+rand()*.058)
        if(rand()>.53)flower(v,.036+rand()*.052)
        else{
          k.ball(...v,.028,.036,.026,0xc72f44,petal,6,3)
          k.detail(2,()=>k.ball(v[0],v[1]+.019,v[2],.019,.018,.018,0xf98081,petal,6,3))
        }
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
    k.slab(x,.033+rand()*.019,z,.037,.06,i%2?0xcd3652:0xfb9a9a,petal)
  }
}
