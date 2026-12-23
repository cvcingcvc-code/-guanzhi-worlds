import {Kit,wood,copper,stone,snow,shadePaper,glaze,leaf,type V,tint} from './kit'
import {TAU} from './places'
import {dark,brass,timber,jade,ink} from './craft'

/** Individual pieces for a fictional timber tea room. The bamboo is a cast
 * silhouette on paper, built with local curves rather than a pasted backdrop. */
export function roundLight(k:Kit,x:number,y:number,z:number){
  k.at(x,y,z,0,()=>{
    const r=.908,n=48
    const local=(i:number,scale=1,depth=0):V=>[Math.cos(TAU*i/n)*r*scale,Math.sin(TAU*i/n)*r*scale,depth]
    for(let i=0;i<n;i++){
      const t=Math.sin((i+.5)*TAU/n)
      const tone=tint(0xf0c987,.934+.078*t)
      k.tri([0,0,0],local(i),local(i+1),tone,shadePaper)
      k.quad(local(i,.968,.061),local(i,1.093,.061),local(i+1,1.093,.061),local(i+1,.968,.061),timber,wood)
      k.quad(local(i,1.093,-.064),local(i+1,1.093,-.064),local(i+1,1.093,.061),local(i,1.093,.061),dark,wood)
      k.detail(2,()=>{
        k.bar(local(i,.979,.071),local(i+1,.979,.071),.015,0x9b643c,wood,5)
        k.bar(local(i,1.06,.069),local(i+1,1.06,.069),.01,brass,copper,5)
      })
    }
    // Join the lower rails to the circle. A branch crosses the one lit surface.
    for(const a of [-1,1]){
      const end=.59
      const dx=Math.sqrt((r*.98)**2-end**2)
      k.bar([-dx,a*end,.041],[dx,a*end,.041],.017,timber,wood,5)
      for(const j of [-2,-1,0,1,2]){
        const x=j*.168
        k.bar([x,a*end,.041],[x,Math.sqrt(r*r-x*x)*a,.041],.016,dark,wood,5)
      }
    }
    const shoot=(a:V,b:V,w:number,col:number)=>k.bar(a,b,w,col,wood,5,w*.72)
    const blade=(x:number,y:number,dx:number,dy:number,c:number)=>{
      if(Math.hypot(x+dx,y+dy)>.872)return
      k.quad([x,y,.014],[x+.49*dx-.061*dy,y+.49*dy+.061*dx,.014],
        [x+dx,y+dy,.014],[x+.37*dx+.092*dy,y+.37*dy-.092*dx,.014],c,wood)
    }
    for(let i=0;i<3;i++){
      const x=-.586+i*.144,t=.153+i*.04
      shoot([x,-.68,.011],[x+t,.15,.011],.021,0x685d39)
      shoot([x+t,.14,.011],[x+2.21*t,.87,.011],.014,0x685d39)
      for(let j=0;j<3;j++){
        const y=-.32+j*.38+i*.099
        const ax=x+t*(y+.68)*1.42,dir=(i+j)%3?1:-1
        const bx=ax+dir*(.28+.07*j),by=y+.141
        if(Math.hypot(bx,by)>.79)continue
        shoot([ax,y,.011],[bx,by,.011],.009,0x625037)
        for(let m=-2;m<3;m++)blade(bx-.021*m,by,dir*(.23-.031*m),-.055+m*.112,m%2?0x746238:0x49472b)
      }
    }
    k.glow(0,.041,.185,2.51,0xffb167)
  })
}

export function teaRoom(k:Kit,h:number,width:number){
  const half=width*.5
  roundLight(k,0,1.89,-4.352)
  for(const a of [-1,1]){
    const side=a*half
    for(const y of [.151,.651,h-.24])k.box(side-a*.15,y,-2.15,.131,y>.8?.22:.123,4.72,timber,wood)
    for(const z of [-4.291,-1.366])k.pole(side-a*.178,0,z,h,.127,dark,wood,10)
    // Mortised bench legs and the wainscot beneath the ledge.
    for(let j=0;j<12;j++){
      k.box(side-a*.118,.367,-4.22+.36*j,.051,.49,.348,j%2?0x593d30:0x724934,wood)
    }
    k.box(a*2.4,.173,-2.45,.138,.135,2.51,0x593725,wood)
    // A high wall shelf, out of reach of the traveller.
    k.box(side-a*.36,1.74,-2.656,.52,.082,1.96,timber,wood)
    for(const dist of [-3.31,-2.02]){
      k.bar([side-a*.19,1.37,dist],[side-a*.546,1.709,dist],.048,dark,wood,6)
    }
    for(let i=-2;i<3;i++){
      const x=side-a*.358,z=-2.657+i*.38,alt=i%2===0?.309:.232
      const c=i===0?0x366465:i%2===0?0xa77b45:0x82634c
      k.lathe(x,1.783,z,[[0,.109],[.047,.119],[alt-.05,.121],[alt,.089],[alt+.025,.09]],c,glaze,10)
      k.detail(2,()=>{
        k.pole(x,1.782+alt,z,.059,.102,0x543529,wood)
        k.pole(x,1.85+alt,z,.022,.041,brass,copper)
        k.box(x-a*.123,1.765+alt*.59,z,.01,.13,.075,0xddbd83,wood)
      })
    }
    for(const q of [1.219,2.566]){
      k.pole(a*q,0,-4.278,h,.082,dark,wood)
      k.pole(a*q,.042,-4.278,.262,.118,0x5d5042,stone)
    }
    k.box(a*1.92,.58,-4.243,1.43,.586,.141,timber,wood)
    k.box(a*1.91,.871,-4.169,1.48,.096,.341,dark,wood)
    for(let n=-2;n<=2;n++)k.box(a*1.922+.257*n,.567,-4.14,.239,.456,.024,0x825534,wood)
  }
  for(let j=-4;j<=4;j++)k.box(.667*j,h-.112,-2.138,.121,.23,4.87,timber,wood)
  for(let i=-4;i<=0;i++)k.box(0,h-.013,i+.016,width,.073,.976,0x7e593d,wood)
  k.box(0,h-.296,-4.203,width,.221,.226,0x512d1c,wood)
  k.box(0,.202,-4.245,width,.314,.247,dark,wood)
  k.box(0,.713,-4.205,2.466,.108,.424,timber,wood)
  // A small, branch-bearing vase beside the moon window.
  k.lathe(-.881,.768,-4.111,[[0,.072],[.126,.137],[.225,.104],[.28,.048],[.377,.042],[.397,.068]],0x6b9992,glaze,12)
  k.bar([-.876,1.148,-4.11],[-.684,1.579,-4.104],.013,0x443528,wood,5,.005)
  for(let i=0;i<8;i++){
    const x=-.859+.026*i,y=1.24+i*.048,s=i%2?-1:1
    k.quad([x,y,-4.11],[x+.064*s,y+.027,-4.079],[x+.157*s,y+.11,-4.052],[x+.041*s,y+.071,-4.082],i%3?0x57764f:0x79925a,leaf)
  }
}

/** Projecting supports beneath the eave. Each bracket grows out from a
 * column capital, with a transverse arm, smaller bearing blocks and a tie. */
export function bracket(k:Kit,x:number,height:number,z:number,royal:boolean,size=1){
  k.at(x,height,z,0,()=>{
    const bar=royal?jade:timber,cap=royal?0x9d3827:dark,inlay=royal?0xc09a5c:0x996a45
    const piece=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>
      k.box(x*size,y*size,z*size,w*size,h*size,d*size,color,wood)
    piece(0,-.51,.014,.413,.147,.39,cap)
    piece(0,-.37,.184,.216,.153,.76,bar)
    piece(0,-.283,.238,.841,.112,.229,bar)
    for(const a of [-1,1]){
      piece(.314*a,-.192,.236,.181,.123,.201,cap)
      piece(.314*a,-.111,.401,.132,.112,.616,bar)
      piece(.314*a,-.045,.626,.174,.102,.161,inlay)
    }
    piece(0,-.059,.592,1.089,.113,.171,bar)
    k.detail(2,()=>{
      for(const sign of [-1,1]){
        piece(.464*sign,-.215,.241,.135,.112,.215,bar)
        piece(.477*sign,-.142,.249,.156,.059,.241,cap)
        piece(.286*sign,-.275,.359,.153,.036,.017,inlay)
      }
      const a:V=[0,-.48*size,.149*size],b:V=[0,-.177*size,.843*size]
      k.bar(a,b,.088*size,royal?ink:dark,wood,6,.066*size)
      k.ball(...b,.067*size,.068*size,.021*size,inlay,copper,7,3)
    })
  })
}

/** A lit circular opening in the west gallery, seen through the plum.
 * Its dark concentric reveal and snow sill rhyme with the poetry view. */
export function plumMoon(k:Kit,x:number){
  k.at(x,2.06,-.316,0,()=>{
    const n=56
    const p=(i:number,r:number,z:number):V=>[Math.cos(i*TAU/n)*r,Math.sin(i*TAU/n)*r,z]
    function band(r:number,z:number,s:number,w:number,c:number,mat:number){
      for(let i=0;i<n;i++)k.quad(p(i,r,z),p(i,s,w),p(i+1,s,w),p(i+1,r,z),c,mat)
    }
    k.box(0,0,-.18,5.98,3.942,.099,0x932922,wood)
    for(let i=0;i<n;i++){
      const tone=tint(0xffdb97,.906+.064*Math.sin((i+.5)*TAU/n))
      k.tri([0,0,-.116],p(i,1.298,-.116),p(i+1,1.298,-.116),tone,shadePaper)
    }
    band(1.292,-.12,1.292,.196,0x332f2f,wood)
    band(1.292,.196,1.355,.229,0x98826a,stone)
    band(1.355,.229,1.444,.208,0x383c40,stone)
    band(1.444,.208,1.469,.229,0xd7b475,copper)
    band(1.469,.229,1.579,-.139,0x54504b,stone)
    for(const a of [-1,1]){
      k.pole(a*2.715,-1.929,.081,4.03,.12,0x631a16,wood,8)
      k.box(0,1.629*a,.071,5.46,.108,.186,0x463837,wood)
      for(let i=0;i<5;i++){
        const b=a*(1.72+.181*i)
        k.box(b,0,.066,.046,3.25,.093,0x681d17,wood)
        for(const j of [-1,1])k.box(b,1.13*j,.094,.224,.042,.123,0x5a2421,wood)
      }
    }
    k.box(0,-1.774,.092,5.62,.251,.556,0x736e69,stone)
    k.box(0,-1.619,.11,5.71,.069,.609,0xebf4fa,snow)
    for(let i=-5;i<6;i++)k.ball(i*.49,-1.57,.166,.389,.052+.042*Math.cos(i*1.54),.23,0xe9f0f1,snow,7,3)
    // Lattice and shadows sit behind the stone rim, not over the courtyard tree.
    const rib=(a:number,b:number,r=.031)=>k.bar(p(a,1.306,-.076),p(b,1.306,-.076),r,0x663726,wood,6)
    for(const s of [-1,1]){
      rib(14*s-7,14*s+7)
      for(let i=-3;i<=3;i++){
        const x=.193*i
        k.pole(x,s>0?.913:-Math.sqrt(1.298**2-x*x),-.074,Math.sqrt(1.298**2-x*x)-.913,.017,0x70432e,wood,5)
      }
    }
    k.glow(0,0,.321,3.19,0xff8741)
  })
}
