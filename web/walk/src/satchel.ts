import {Kit,robe,wood,inkPaper,copper,tint,type V} from './kit'
import {TAU} from './places'
import {brass} from './craft'

const red=0xb43a25,edge=0x602e21,lining=0x885038
export const knot:V=[-.089,1.31,.304]
export const inclination=.068
export function spool(x:number):V{return [x,1.328+(x-.016)*inclination,.221]}

// The folio rests across the top of the bag. Keep the rim, wood axle
// and winding visible even from a view directly down the spindle.
function manuscript(k:Kit){
  const f=1/Math.hypot(1,inclination)
  const point=(x:number,r:number,i:number):V=>{
    const [,y,z]=spool(x),a=TAU*i/14
    return [x-r*f*inclination*Math.cos(a),y+r*f*Math.cos(a),z-r*Math.sin(a)]
  }
  const profile=(sections:number[][],kind:number)=>{
    k.rings(14,sections.length,kind,(j,i)=>{
      const [x,r,col]=sections[j]
      return [point(x,r,i),col]
    })
  }
  const ivory=0xf2dfb5
  const rim=(s:number)=>[
    [.219,0xe8d0a0,.043],[.222,ivory,.041],[.2225,0xc19866,.036],
    [.2227,ivory,.034],[.2231,0xcba778,.026],[.2235,ivory,.024],[.224,0xe4c69a,.016]
  ].map(([x,c,r])=>[.016+s*x,r,c])
  profile([...rim(-1).reverse(),...rim(1)],inkPaper)
  for(const side of [-1,1]){
    const at=(d:number)=>.016+side*d
    const cap=[[.22,.015,edge],[.224,.018,0x713c26],[.231,.018,edge],
      [.233,.02,0x965735],[.238,.019,0x824124],[.241,.015,0x573124],[.241,0,0x42251a]]
      .map(([x,r,c])=>[at(x),r,c])
    profile(side<0?cap.reverse():cap,wood)
    for(const distance of [.202,.12]){
      const x=at(distance)
      profile([[-.011,.042,edge],[-.01,.046,edge],[-.008,.047,lining],[-.003,.047,0x643022],
        [0,.0477,0xd89e58],[.003,.047,0x763f28],[.008,.047,lining],[.009,.046,edge],[.011,.042,edge]]
        .map(([dx,r,c])=>[x+dx,r,c]),robe)
    }
  }
}

export function satchel(k:Kit){
  // Bevels, gussets and a drooping flap share the existing torso batch.
  function pouch(z:number,depth:number,levels:number[][],sag=0){
    const section=(j:number,i:number):[V,number]=>{
      const [height,width,d,c]=levels[j],side=i>>2
      const a=TAU*(side*3+i%4)/12,sign=side===0||side===3?1:-1
      const x=-Math.sin(a)*.019+(side<2?-1:1)*(width-.019)
      const y=height-sag*(1-Math.pow(x/width,2))
      return [[.016+x,y,z+sign*(d*depth-.009)+.009*Math.cos(a)],tint(c,.99+.028*Math.cos(a))]
    }
    k.rings(16,levels.length,robe,section)
    for(const j of [0,levels.length-1]){
      const [h,,,c]=levels[j]
      for(let i=0;i<16;i++){
        const [a]=section(j,i),[b]=section(j,(i+1)%16)
        k.tri([.016,h-sag,z],j?b:a,j?a:b,c,robe)
      }
    }
  }
  const bag=[
    [1.054,.139,.153,edge],[1.056,.154,.78,edge],[1.061,.165,.92,0x774329],
    [1.071,.171,.982,lining],[1.078,.173,1,0xc08547],[1.083,.172,.998,0x965931],
    [1.151,.174,1,0x925330],[1.19,.174,.989,edge],[1.27,.17,1,0x8f4c2d],
    [1.277,.158,.8,edge],[1.277,.14,.153,edge]]
  pouch(.203,.062,bag)
  pouch(.264,.018,[[1.183,.157,.5,edge],[1.184,.172,.84,edge],[1.19,.179,.96,lining],
    [1.195,.18,1,0xc18a55],[1.2,.18,1,0x703821],[1.24,.18,.99,0x603224],
    [1.272,.175,1,0x743b25],[1.285,.161,.6,0x925735],[1.286,.147,.5,edge]],.016)
  // Two narrow loops tie the rolled sheet to the bag.
  for(const side of [-1,1]){
    const x=.016+side*.12
    k.bar([x,1.281,.221],[x,1.328,.221],.019,edge,robe,7)
    k.quad([x-.01,1.091,.266],[x+.01,1.091,.266],[x+.011,1.178,.27],[x-.011,1.178,.27],lining,robe)
    k.quad([x-.011,1.172,.27],[x+.011,1.172,.27],[x+.011,1.182,.285],[x-.011,1.182,.285],0x7a3d20,robe)
    k.quad([x-.011,1.182,.285],[x+.011,1.182,.285],[x+.01,1.277,.285],[x-.01,1.277,.285],0x995938,robe)
    const top=1.328+side*.12*inclination
    k.quad([x-.01,1.277,.285],[x+.01,1.277,.285],[x+.01,top,.266],[x-.01,top,.266],0x613020,robe)
    k.box(x,1.179,.287,.031,.008,.005,0xc48947,copper)
    for(const y of [1.112,1.236])k.ball(x,y,y<1.15?.269:.286,.005,.005,.003,brass,copper,6,3)
  }
  for(let j=0;j<17;j++){
    const x=-.144+j*.02
    if(Math.abs(x-.016)<.029||Math.abs(Math.abs(x-.016)-.12)<.015)continue
    const y=1.205-.016*(1-((x-.016)/.18)**2)
    k.quad([x-.005,y,.2835],[x+.006,y,.2835],[x+.006,y+.002,.2835],[x-.005,y+.002,.2835],0xc99557,robe)
  }
  k.box(.016,1.16,.283,.044,.096,.016,0x8a4a2b,robe)
  k.ball(.016,1.138,.294,.014,.018,.008,brass,copper,10,4)
  k.box(.016,1.138,.297,.04,.009,.009,0xdaa052,copper)
  manuscript(k)
  // The fixed end of the scarf folds over the roll. Only the fabric
  // below the knot moves, even when the player is leaning into the oar.
  const fold=[[-.072,1.421,.112],[-.074,1.411,.168],[-.076,1.406,.216],
    [-.079,1.39,.262],[-.084,1.362,.286],knot]
  const p=(j:number,i:number):V=>{
    const [x,y,z]=fold[j]
    return [x+.031*(i-1),y+.004*(1-i),z+(i===1?.006:0)]
  }
  for(let j=1;j<fold.length;j++)for(let i=0;i<2;i++)
    k.quad(p(j-1,i),p(j-1,i+1),p(j,i+1),p(j,i),i?red:0xa12f20,robe)
  k.ball(...knot,.04,.029,.019,0x9c2b1d,robe,9,5)
}

export function ribbons(k:Kit){
  for(const j of [0,1]){
    const p=(t:number,w:number):V=>{
      const curl=Math.sin((t+.024*j)*7)
      return [(-.193+.097*j)*t+.029*curl+w*(.031-.007*j),-(.493-.079*j)*t+.006*w*t,
        (.098+.086*j)*t+.028*Math.sin(t*6)+j*.005-.005*w*w+.014*t*w*curl]
    }
    const steps=[0,.099,.22,.32,.44,.55,.67,.788,.801,.823,.866,.881,.95,1]
    for(let i=0;i<steps.length-1;i++)for(const s of [-1,0]){
      const a=steps[i],b=steps[i+1],c=i===7||i===10?0xf0bf66:i===9?brass:j?0xa5271e:red
      k.quad(p(a,s),p(a,s+1),p(b,s+1),p(b,s),s?c:tint(c,.9),robe)
    }
  }
}
