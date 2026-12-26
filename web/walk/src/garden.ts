import {type V,Kit,seeded,tint,glaze,stone,wood} from './kit'

// The last eight paint codes are reserved for non-rigid seasonal geometry.
// The cold night crossing is a different scene in the story and has no lotus.
const pad=249,petal=250,bamboo=251
export function shallows(k:Kit,x:number,z:number){
  const r=seeded(Math.round((x*103+z)*128))
  for(let j=0;j<11;j++){
    const angle=j*2.399
    const px=x+.272*Math.sin(angle)+.044*r(),pz=z+.203*(j-5)
    const h=.044+r()*.031,rad=.155+.152*r()
    const green=tint(j%3?0x4c7352:0x808d51,.77+.43*r())
    const n=11
    function p(i:number,t=1):V{
      const a=angle+i*5.88/n,d=rad*t
      return [px+d*Math.cos(a),h+t*.019*(1.44+.83*Math.cos(4*a)+Math.cos(a)),pz+d*.91*Math.sin(a)]
    }
    for(let i=0;i<n;i++){
      k.tri([px,h,pz],p(i+1),p(i),tint(green,1+.072*Math.cos(i*1.81)),pad)
      if(i%3===2)k.detail(2,()=>{
        const v=p(i,.87)
        k.tri([px-.006,h+.001,pz],[v[0],v[1]+.001,v[2]],[px+.006,h+.001,pz],0xb0b75c,pad)
      })
    }
    if(j!==3&&j!==9)continue
    const high=h+(j===3?.347:.242)
    k.bar([px,.01,pz],[px,high,pz],.009,0x5a6a3a,pad,4)
    for(let i=0;i<11;i++){
      const a=angle+i*2.4,reach=.108-.007*i,up=.047+.007*i
      const q=(d:number,s:number,t:number):V=>[px+d*Math.cos(a)+s*Math.sin(a),high+t,pz+d*Math.sin(a)-s*Math.cos(a)]
      const b=q(.004,0,0),tip=q(reach,0,up)
      const l=q(.58*reach,-.023,up*.28),m=q(.58*reach,0,up*.22),g=q(.58*reach,.023,up*.28)
      k.quad(b,l,tip,m,0xe8d5ba,petal,0xd66b80)
      k.quad(b,m,tip,g,0xf7e7db,petal,0xe38791)
    }
  }
}

/** A tied cluster of culms in a celadon jar. Alternate the side branch at each node. */
export function screenBamboo(k:Kit){
  const r=seeded(26)
  k.lathe(0,0,0,[[0,.235],[.051,.247],[.423,.32],[.445,.337],[.512,.339],[.52,.299],[.457,.29]],0x456859,glaze,13)
  k.pole(0,.451,0,.039,.297,0x342b24,stone,12)
  for(let j=0;j<8;j++){
    const a=j*2.399,dx=Math.cos(a),dz=Math.sin(a)
    const length=1.46+1.43*r(),s=.149+.14*r()
    const stem=(t:number):V=>[dx*(.079+s*t),.49+t*length,dz*(.077+s*t*t)]
    const green=tint(0x838043,.71+.4*r())
    k.bar(stem(0),stem(1),.026,green,wood,5,.012)
    for(let i=1;i<8;i++){
      const t=i/8,start=stem(t)
      k.detail(2,()=>k.bar(start,stem(t+.012),.03-.011*t,0x998a57,wood,6))
      if(i<3)continue
      const a1=a+(i%2?.91:-.91),ex=Math.cos(a1),ez=Math.sin(a1)
      const p=(d:number,h:number,u=0):V=>[start[0]+d*ex+u*ez,start[1]+h,start[2]+d*ez-u*ex]
      const size=.24*r()+.21
      k.bar(start,p(size,.21),.0076,green,bamboo,4,.003)
      for(let b=-2;b<=2;b++){
        const l=.164+.12*r(),y=.103+.046*b
        const base=p(size*.714,.139)
        const end=p(size*.72+l,y+.04*b,.143*b)
        const color=tint(b%2?0x728947:0x456035,.88+.16*r())
        k.quad(base,p(size*.75+l*.45,.206+b*.04,.075*b+.031),
          end,p(size*.71+l*.49,.199+b*.042,.072*b-.022),color,bamboo)
      }
    }
  }
}
