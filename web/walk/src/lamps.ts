import {Kit,type V,copper,stone,shadePaper,snow,wood,roof} from './kit'
import {TAU} from './places'

// Contemporary scenic lanterns. The form unites the two settings, but the
// courts use bronze and snow while the riverside has a dark timber frame.
const bronze=0x46625b,gilt=0xa97d3e,walnut=0x56281e,black=0x253633
export function pedestal(k:Kit,r:number,palace:boolean){
  k.box(0,.07,0,r*1.97,.14,r*1.97,palace?0x958f81:0x625d53,stone,0xb0a993)
  k.box(0,.17,0,r*1.86,.076,r*1.86,palace?0xc4bcad:0x7b7265)
  const patina=palace?bronze:walnut,mat=palace?copper:wood
  k.lathe(0,.201,0,[[0,r*.86],[.08,r*.8],[.139,r*.587],[.24,r*.49],[.36,.104],
    [.91,.072],[.963,.14],[1.039,.132],[1.113,r*.811],[1.146,r*.819]],patina,mat,8)
  k.detail(2,()=>{
    for(const h of [.296,.54,1.188,1.303]){
      const rim=h<.4?r*.77:h<.6?.135:h<1.29?.15:r*.777
      k.pole(0,h,0,.024,rim,gilt,copper,8)
    }
    k.lathe(0,.493,0,[[0,.123],[.022,.156],[.043,.143],[.076,.102]],black,copper,8)
    k.lathe(0,1.026,0,[[0,.083],[.038,.11],[.094,.12],[.119,.097]],patina,mat,8)
  })
  k.box(0,1.361,0,r*1.812,.114,r*1.812,black,mat)
  k.box(0,1.42,0,r*1.897,.025,r*1.897,palace?0x8e6231:0x863f22,mat)
}

function screen(k:Kit,r:number,palace:boolean){
  const frame=palace?0x51281f:0x603626
  const colors=[0xb64d17,0xf3882e,0xffc15a,0xffde8f,0xffbc53,0xd45e19]
  const line=[-.986,-.702,-.307,.088,.589,.961]
  for(let i=0;i<line.length-1;i++){
    const l=line[i]*r,t=line[i+1]*r
    k.quad([-.736*r,l,.704*r],[.736*r,l,.704*r],[.736*r,t,.704*r],[-.736*r,t,.704*r],
      colors[i],shadePaper,colors[i+1])
  }
  k.detail(1,()=>{
    for(const s of [-1,1]){
      k.box(0,r*.81*s,.73*r,r*1.494,.061*r,.038,frame,wood)
      k.box(s*r*.566,0,.732*r,.046*r,1.94*r,.034,frame,wood)
      for(const d of [-1,1]){
        k.box(s*.637*r,d*.64*r,.729*r,.161*r,.062*r,.029,frame,wood)
      }
    }
    k.box(0,0,.725*r,.028*r,1.6*r,.027,0xbd5d23,wood)
  })
  k.detail(2,()=>{
    // Recessed corner fretwork and a foil around the centre. Thin details
    // are face-on inlays on the paper rather than stacked opaque boxes.
    if(palace)for(const s of [-1,1])for(const d of [-1,1]){
      const rule=(x:number,y:number,w:number,h:number)=>{
        const point=(a:number,b:number):V=>[(x+a*w)*s*r,(y+b*h)*d*r,.755*r]
        k.quad(point(0,0),point(0,1),point(1,1),point(1,0),frame,wood)
      }
      rule(.295,.525,.268,.043);rule(.295,.534,.042,.266)
      rule(.444,.65,.129,.041);rule(.411,.656,.042,.147)
    }
    const petals=palace?4:0
    const point=(i:number,a:number,z:number):V=>{
      const u=TAU*i/24
      const radius=r*(a+(petals?.064*Math.cos(u*petals):0))
      return [Math.sin(u)*radius,Math.cos(u)*radius,z*r]
    }
    for(let i=0;i<24;i++){
      k.quad(point(i,.323,.758),point(i+1,.323,.758),point(i+1,.368,.758),point(i,.368,.758),frame,wood)
      k.quad(point(i,.368,.758),point(i+1,.368,.758),point(i+1,.374,.769),point(i,.374,.769),gilt,copper)
    }
    k.ball(0,0,.758*r,r*.082,.082*r,.019,gilt,copper,6,3)
  })
}
export function lightbox(k:Kit,r:number,palace:boolean){
  const cap=1.43+2*r
  const metal=palace?bronze:black
  for(let i=0;i<4;i++)k.at(0,1.43+r,0,i*Math.PI*.5,()=>{
    screen(k,r,palace)
    k.box(r*.734,0,r*.734,.053,2*r,.053,walnut,wood)
  })
  k.box(0,cap-.024,0,1.976*r,.089,1.976*r,black,wood)
  k.box(0,cap+.019,0,2.12*r,.025,2.12*r,gilt,copper)
  for(let i=0;i<4;i++)k.at(0,cap,0,i*Math.PI*.5,()=>{
    const p=(t:number,f:number,dy=0):V=>[r*f*t,.037+r*.828*(1-t/1.18)**2+r*.127*(t/1.18)**2*f*f+dy,r*t]
    for(const s of [-1,1]){
      const color=palace?0xe1ebf0:0x3a4746
      k.quad(p(1.18,0),p(1.18,s),p(.653,s),p(.653,0),color,palace?snow:roof)
      k.quad(p(.653,0),p(.653,s),p(.094,s),p(.094,0),color,palace?snow:roof)
      k.quad(p(1.18,0,-.04),p(1.18,s,-.04),p(1.18,s),p(1.18,0),metal,copper)
      k.quad(p(1.18,0,-.04),p(1.18,s,-.04),p(.89,s,-.116),p(.89,0,-.09),black,wood)
    }
    k.detail(1,()=>{
      k.bar(p(.094,1),p(.653,1),.025,metal,copper,5)
      k.bar(p(.653,1),p(1.18,1),.025,metal,copper,5)
      k.bar(p(1.18,1),p(1.26,1,.045),.024,gilt,copper,5,.014)
      for(const s of [-1,1])k.bar(p(1.176,0),p(1.176,s),.012,gilt,copper,4)
    })
  })
  const boss=cap+.036+r*.687
  k.lathe(0,boss,0,[[-.054,.055],[.019,.062],[.048,.036],[.066,.054],[.091,.048],[.139,0]],gilt,copper,8)
  k.glow(0,1.45+r,0,r*6.18)
}
