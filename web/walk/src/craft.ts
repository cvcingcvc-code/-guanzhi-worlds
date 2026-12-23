import {Kit,type V,stone,wood,snow,copper,roof,wet,tint,shadePaper,glaze,inkPaper,robe} from './kit'
import {TAU} from './places'
import {scrollText} from './petition'

export const timber=0x59362b,dark=0x392824,brass=0xc29655,ink=0x263439,red=0x922f20,marble=0xb5afa3
export const frost=0xe9f2fa,tile=0x40484a,jade=0x296059
export function lantern(k:Kit,x:number,y:number,z:number,r=.23,royal=false,drop=Math.max(.72,1.45*r)){
  const c=royal?0xff702d:0xff9b42
  const pivot=y+drop
  k.hanging(pivot,()=>{
    k.bar([x,pivot,z],[x,y+r*1.25,z],.016,dark,wood,5)
    k.lathe(x,y,z,[[-1.23*r,.55*r],[-.88*r,.91*r],[-.52*r,r],[.52*r,r],[.88*r,.91*r],[1.23*r,.55*r]],c,shadePaper,12)
    for(const sign of [-1,1]){
      k.pole(x,y+sign*r*1.24-r*.1,z,r*.2,r*.64,dark,wood,10)
      k.detail(1,()=>k.pole(x,y+sign*r*1.21-r*.04,z,r*.08,r*.66,brass,copper,10))
      k.detail(2,()=>{
        for(let j=1;j<=3;j++){
          const t=j*.26
          // Racings are hoops. End discs inside the paper would never be visible.
          const hoop=r*(j===3?.95:1.01)
          k.lathe(x,y+sign*r*t,z,[[0,hoop],[r*.033,hoop]],0xb55221,shadePaper,12)
        }
      })
    }
    for(let j=0;j<8;j++){
      const a=j*TAU/8,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r
      k.detail(1,()=>k.bar([px,y-r*.8,pz],[px,y+r*.8,pz],r*.023,0x933515,wood,4))
    }
    k.pole(x,y-2.3*r,z,.96*r,r*.14,0xbb3320,robeInk,5,r*.08)
  })
  k.glow(x,y,z,r*9)
}
const robeInk=5
export function standingLamp(k:Kit,x:number,y:number,z:number,royal:boolean){
  k.at(x,y,z,0,()=>{
    const r=royal?.38:.27
    k.box(0,.1,0,r*2,.2,r*2,royal?marble:0x625d53)
    k.lathe(0,.2,0,[[0,r*.86],[.1,r*.77],[.2,r*.52],[.25,r*.46],[.94,.1],[1,.16],[1.08,.14],[1.11,r]],royal?0x857562:dark,royal?copper:wood,8)
    k.box(0,1.37,0,1.9*r,.15,1.9*r,dark)
    k.box(0,1.43+r,0,1.5*r,2*r,1.5*r,0xff9b3e,shadePaper,0xffda7c)
    k.detail(1,()=>{for(const a of [-1,1]){
      for(const i of [.17,.293,.82,1.68,1.81]){
        const b=1.43+r*i
        k.box(0,b,a*r*.767,1.53*r,i===.82?.009:.019,.018,0x8d4923,wood)
        k.box(a*r*.767,b,0,.018,i===.82?.009:.019,1.53*r,0x8d4923,wood)
      }
      for(const i of [-.446,.446]){
        k.box(r*i,1.43+r,a*r*.771,.019,r*2,.015,0x945020,wood)
        k.box(a*r*.771,1.43+r,r*i,.015,r*2,.019,0x945020,wood)
      }
    }})
    for(const a of [-1,1])for(const b of [-1,1])k.box(a*r*.73,1.43+r,b*r*.73,.055,r*2,.055,timber,wood)
    const cap=1.43+2*r
    k.box(0,cap,0,2.28*r,.105,2.28*r,ink,wood)
    k.box(0,cap-.06,0,2.14*r,.036,2.14*r,brass,copper)
    for(const a of [-1,1])for(const b of [-1,1]){
      k.bar([0,cap+.17,0],[a*r*1.22,cap+.061,b*r*1.22],.038,ink,copper)
      k.detail(1,()=>k.ball(a*r*1.22,cap+.112,b*r*1.22,.047,.08,.047,brass,copper,6,3))
    }
    k.lathe(0,cap,0,[[.04,r*1.62],[.14,r*.86],[.29,.065],[.36,0]],royal?frost:tile,royal?snow:roof,4)
    k.ball(0,cap+.29,0,.071,.1,.071,brass,copper)
    k.glow(0,1.45+r,0,r*6.8)
  })
}
export function tiles(k:Kit,base:number,w:number,d:number,h:number,imperial=false,detail=1){
  // A continuous curved roof with flared corners, exposed fascia and raised ridge.
  const rise=imperial?1.18:.54,hip=imperial?.53:.23
  const edge=imperial?0xbd7e35:ink,coat=imperial?frost:tile
  const steps=detail?4:2
  for(const sign of [-1,1]){
    const p=(u:number,t:number,dy=0):V=>{
      const flare=Math.pow(Math.abs(u),5)*rise
      return [(w*.5-hip*d*.5*(1-t))*u,base+h*(1-t)**1.76+flare*(.42+t*t*.65)+dy,sign*t*d*.5]
    }
    const count=Math.max(10,Math.ceil(w/(detail?.235:.86)))
    for(let i=0;i<count;i++){
      const a=-1+2*i/count,b=a+2/count
      const c=tint(coat,.9+k.random()*.13)
      for(let j=0;j<steps;j++){
        const v=j/steps,q=(j+1)/steps
        k.quad(p(a,q),p(b,q),p(b,v),p(a,v),c,imperial?snow:roof)
        if(detail&&(!imperial||j===steps-1)){
          const bump=imperial?.065:.052
          const lip=Math.min(.024,1.59/count)
          k.detail(1,()=>{
            k.quad(p(a,q),p(a+lip*.5,q,bump),p(a+lip*.5,v,bump),p(a,v),tint(edge,1.25),roof)
            k.quad(p(a+lip*.5,q,bump),p(a+lip,q),p(a+lip,v),p(a+lip*.5,v,bump),edge,roof)
          })
        }
      }
      k.quad(p(a,1,-.2),p(b,1,-.2),p(b,1,.005),p(a,1,.005),edge,wood)
      k.quad(p(a,1,-.21),p(b,1,-.21),p(b,.34,-.22),p(a,.34,-.22),dark,wood)
      if(detail){
        const e=p(a,1,-.05)
        k.detail(1,()=>k.bar([e[0],e[1],e[2]],[e[0],e[1],e[2]+sign*.085],.076,edge,roof,6))
        k.detail(1,()=>k.tri([e[0]-.052,e[1],e[2]+sign*.086],[e[0]+.052,e[1],e[2]+sign*.086],[e[0],e[1]-.145,e[2]+sign*.086],tint(edge,1.34),copper))
      }
    }
    for(const u of [-1,1]){
      for(let i=0;i<steps;i++){
        const a=i/steps,b=(i+1)/steps
        const e=p(u,a),f=p(u,b)
        k.tri(e,f,[u*w*.5,base,0],coat,imperial?snow:roof)
        k.bar(e,f,.12,edge,wood,6)
      }
      const e=p(u,1),tip:V=[e[0]+u*.36,e[1]+rise*.64,e[2]+sign*.14]
      k.bar(e,tip,.13,edge,copper,6,.055)
      if(imperial){k.ball(...tip,.079,.11,.079,brass,copper);k.bar(e,[e[0],e[1]-.44,e[2]],.018,dark)}
    }
    const q=p(sign,0)
    k.bar([0,base+h+.05,0],[q[0]*.72,base+h+.085,0],.145,edge,roof)
    k.bar([q[0]*.72,base+h+.085,0],[q[0]+.23*sign,q[1]+.18,0],.15,edge,roof)
  }
}
export function lattice(k:Kit,x:number,y:number,z:number,w:number,h:number,lit:boolean,imperial=false,simple=false){
  const c=imperial?0x7a2e26:0x472e24
  k.box(x,y,z,w+.076,h+.08,.115,c,wood)
  k.quad([x-w/2+.061,y-h/2+.086,z+.066],[x+w/2-.061,y-h/2+.086,z+.066],
    [x+w/2-.061,y+h/2-.086,z+.066],[x-w/2+.061,y+h/2-.086,z+.066],lit?0xffae58:0x505d5a,lit?shadePaper:stone,lit?0xcc672c:ink)
  const n=simple?4:Math.max(4,Math.round(w/.16))
  for(let i=1;i<n;i++){
    const bx=x+(i/n-.5)*w
    if(i%2)k.detail(1,()=>k.box(bx,y,z+.082,.028,h,.034,c,wood))
    else k.box(bx,y,z+.082,i*2===n?.062:.034,h,.034,c,wood)
  }
  for(const jig of simple?[-.32,.32]:[-.356,-.265,0,.265,.356]){
    const band=()=>k.box(x,y+jig*h,z+.085,w,.033,.04,c,wood)
    if(Math.abs(jig)===.265)k.detail(1,band)
    else band()
  }
  for(const a of [-1,1])k.box(x,y+a*h*.5,z,w+.15,.068,.24,dark,wood)
  if(lit&&!simple)k.glow(x,y,z+.16,w*1.5,0xe46f23)
}
export function teaTable(k:Kit,object:'scroll'|'teapot'|'drum'){
  const y=.79
  k.box(0,y-.07,0,1.66,.14,.84,0x804727,wood)
  for(const x of [-.68,.68])for(const z of [-.32,.32])k.box(x,.36,z,.09,.72,.09,timber,wood)
  for(const s of [-1,1])k.box(0,.57,s*.3,1.45,.095,.1,dark,wood)
  if(object==='teapot'){
    const c=0x913c21
    // Leave a clear view of the spout from the traveller's left shoulder.
    k.at(.254,y,0,0,()=>{
      k.lathe(0,0,0,[[0,.15],[.035,.214],[.084,.249],[.193,.277],[.258,.252],[.312,.21],[.34,.16],[.36,.18],[.405,.054],[.41,0]],c,stone,24)
      k.pole(0,.356,0,.012,.178,0xbd7135,copper,24)
      k.ball(0,.438,0,.047,.042,.047,0x743420,stone,12,6)
      k.bar([-.2,.13,0],[-.46,.22,0],.092,c,stone,10,.061)
      k.bar([-.46,.22,0],[-.55,.36,0],.063,c,stone,10,.051)
      k.bar([-.55,.36,0],[-.558,.372,0],.052,0xbe7138,copper,10,.061)
      for(let i=0;i<14;i++){
        const p=(a:number):V=>[.277*Math.cos(a),.238+.48*Math.sin(a),0]
        k.bar(p(i*Math.PI/14),p((i+1)*Math.PI/14),.023,brass,wood)
      }
      for(const s of [-1,1])k.ball(.256*s,.253,0,.064,.055,.06,c,stone,10,4)
    })
    for(const x of [-.607,-.077,.556]){
      k.lathe(x,y,.31,[[0,.059],[.04,.07],[.13,.103],[.13,.089],[.098,0]],0xe0cca7,glaze,16)
      k.lathe(x,y,.31,[[.115,.099],[.122,.103]],brass,copper,16)
      k.pole(x,y+.117,.31,.003,.086,0x875022,wet,16)
    }
  }else if(object==='scroll'){
    k.slab(0,y+.01,0,1.06,.62,0xf2d7a3,inkPaper)
    for(const a of [-.54,.54]){
      k.bar([a,y+.083,-.353],[a,y+.083,.353],.034,0x714127,wood,16)
      k.bar([a,y+.084,-.312],[a,y+.084,.312],.082,0xe4c786,inkPaper,20)
      for(const s of [-1,1]){
        k.bar([a,y+.084,s*.31],[a,y+.084,s*.318],.082,0xc99558,wood,20)
        k.bar([a,y+.084,s*.316],[a,y+.084,s*.319],.07,0xffda97,inkPaper,20)
        k.ball(a,y+.084,s*.352,.042,.042,.028,brass,copper,14,6)
      }
    }
    k.sign(0,y+.013,0,.943,.604,scrollText,true,true)
    // Inkstone, lacquered brush shaft, hair, damp tip and end wrap.
    k.box(-.725,y+.02,-.131,.152,.04,.279,ink,stone)
    k.pole(-.725,y+.04,-.148,.003,.055,0x101b18,wet,20)
    k.bar([.69,y+.021,.219],[.787,y+.022,-.296],.019,0xffca6e,wood,10,.019)
    k.bar([.77,y+.022,-.213],[.787,y+.022,-.298],.02,dark,wood,10)
    k.bar([.688,y+.02,.228],[.698,y+.02,.182],.021,0x462821,wood,10)
    k.bar([.687,y+.02,.226],[.671,y+.018,.305],.017,0xffefc5,robe,10,.012)
    k.bar([.671,y+.018,.305],[.66,y+.008,.345],.012,ink,robe,10,.001)
  }else{
    // Silhouette, ears and lozenges echo the inspectable clay vessel.
    const clay=0xa95634
    k.lathe(0,y,0,[[0,.17],[.04,.19],[.16,.28],[.3,.343],[.43,.361],[.54,.339],[.64,.279],
      [.704,.176],[.742,.166],[.759,.186],[.793,.18],[.793,.145],[.74,.141],[.65,.21],[.5,0]],clay,stone,28)
    k.lathe(0,y,0,[[.763,.181],[.783,.189],[.797,.17],[.797,.152]],0xd4955d,stone,28)
    k.lathe(0,y,0,[[.418,.364],[.496,.357]],0x53281c,stone,28)
    for(const [a,r] of [[.35,.358],[.373,.36],[.413,.365],[.493,.358],[.742,.17]]){
      k.lathe(0,y,0,[[a,r],[a+.012,r-.001]],a<.4?0x61291c:0xd99c55,stone,28)
    }
    for(let i=0;i<18;i++){
      const p=(a:number,h:number):V=>[.365*Math.sin(a),y+h,.365*Math.cos(a)]
      const a=TAU*i/18
      for(const offset of [-.149,.149])for(const v of [.431,.487]){
        k.bar(p(a,v),p(a+offset,.458),.0045,0xe3a66c,stone,4)
      }
    }
    for(const sign of [-1,1]){
      const p=(theta:number):V=>[sign*(.226+.126*Math.cos(theta)),y+.615+.103*Math.sin(theta),0]
      for(let i=0;i<11;i++)k.bar(p(-.774+i*.242),p(-.774+(i+1)*.242),.022,clay,stone,7)
    }
    k.pole(0,y+.58,0,.017,.224,0x2e1d19,stone,24)
    k.bar([.464,y+.026,.23],[.748,y+.049,-.22],.027,0xb5743d,wood,9,.02)
    k.ball(.748,y+.05,-.22,.051,.051,.051,0x5d2920,wood,12,6)
  }
}
export function basket(k:Kit){
  k.lathe(0,0,0,[[0,.33],[.5,.46],[.51,.41],[.04,.29]],0xb27b39,wood,24)
  k.lathe(0,0,0,[[.47,.448],[.477,.47],[.502,.47],[.52,.439],[.505,.404]],0xffce7e,wood,32)
  // Weave long bamboo splints under and over the same set of stakes.
  k.detail(2,()=>{
    for(let i=0;i<24;i++){
      const point=(a:number,y:number,r:number):V=>[Math.sin(a*TAU/24)*r,y,Math.cos(a*TAU/24)*r]
      k.bar(point(i,0,.332),point(i,.499,.461),.012,0xe6b764,wood,4)
      for(let row=0;row<11;row++){
        const y=.018+.0415*row
        const strand=(a:number,h:number)=>point(a,h,.341+.26*h+((row+a)%2?.013:-.008))
        k.quad(strand(i,y),strand(i+1,y),strand(i+1,y+.032),strand(i,y+.032),[0xffce80,0xe9b765,0xf3c375][(i+row)%3],wood)
      }
    }
  })
  // A pale cloth over the food, gathered into little folds at the rim.
  for(let i=0;i<13;i++)k.ball(Math.sin(i*TAU/13)*.289,.449+k.random()*.093,Math.cos(i*TAU/13)*.289,.112,.098,.103,0xd1b482,robe,6,3)
  k.ball(0,.47,0,.35,.163,.35,0xffe9b9,robe,15,7)
  const p=(i:number):V=>[.45*Math.cos(i*Math.PI/20),.48+.49*Math.sin(i*Math.PI/20),0]
  for(let i=0;i<20;i++)k.bar(p(i),p(i+1),.028,i>6&&i<13?0xc08a44:0xfed587,wood,7)
}
