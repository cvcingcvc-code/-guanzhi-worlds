import {Kit,type V,robe,copper,wood,tint} from './kit'
import {dark,brass} from './craft'
import {TAU,clamp} from './places'

const cut=[
  [.922,.2],[.977,.187],[1.016,.177],[1.071,.173],[1.214,.216],
  [1.321,.245],[1.377,.233],[1.413,.184],[1.439,.124],[1.456,.066]
]
const chest=(y:number)=>{
  const j=cut.findIndex(v=>v[0]>y)
  const [floor,a]=cut[j-1],[ceiling,b]=cut[j]
  return a+(b-a)*(y-floor)/(ceiling-floor)
}

export function jacket(k:Kit,cloth:number,deep:number,linen:number,openCollar=false){
  k.rings(24,cut.length,robe,(j,i)=>{
    const [y,w]=cut[j],a=TAU*i/24
    const gather=Math.sin(7*a+y*7.3)*Math.max(0,1-Math.abs(y-1.026)/.317)
    return [[w*Math.sin(a),y,-(w+.006*gather)*Math.cos(a)*.7],tint(cloth,.97+.102*gather)]
  })
  // Both edges follow the chest. The inside collar finishes under the
  // outside one, and the lower end of the latter tucks into the sash.
  for(const outside of [false,true]){
    const fold=(u:number,d:number):V=>{
      const x=(outside?-.091:.091)+(outside?.204:-.1)*u+d*(outside?.024:-.023)
      const y=1.37-(outside?.338:.177)*u+.014*d
      const fall=outside?clamp((1.123-y)/.082,0,1):0
      const roll=.006*(1-d*d)+.005*Math.sin(u*3.2)
      const pad=((outside?.022:.012)+roll)*(openCollar?1:clamp((1.366-y)/.066,-.7,1))
      const z=-.7*Math.sqrt(Math.max(.007,chest(y)**2-x*x))-pad*(1-.77*fall)
      return [x,y,z]
    }
    const bands=[-1,-.74,-.63,-.43,.84,1]
    const palette=[deep,0xc29551,deep,linen,0xbe945b]
    if(openCollar){
      // Eight cross-sections including the first row of the existing
      // lapel. Join at the centre of the back and turn both edges under.
      const arc=[
        [.104,1.399,-.157,.022,.014,.001],[.11,1.425,-.121,.021,.013,.003],
        [.113,1.446,-.07,.021,.011,.006],[.11,1.457,-.013,.02,.011,.001],
        [.098,1.459,.041,.019,.01,-.004],[.059,1.459,.087,.012,.009,-.013],
        [0,1.458,.102,0,.008,-.017]
      ]
      const dyes=[deep,deep,0xd1ac60,linen,linen,0xbe945b,deep,deep]
      k.rings(8,8,robe,(j,i)=>{
        const index=outside?7-i:i,d=bands[index]??(index===6?.99:-.98)
        const [x,y,z,dx,dy,dz]=arc[Math.max(0,j-1)]
        const p:V=j?[(outside?-1:1)*(x-d*dx),y+d*dy,z+d*dz-.003*(1-d*d)]:fold(0,d)
        if(index>5){p[1]-=.006;p[2]+=.006*Math.cos(j*Math.PI/7)}
        return [p,dyes[index]]
      })
    }
    for(let i=0;i<11;i++)for(let a=1;a<bands.length;a++){
      const l=bands[a-1],r=bands[a],bottom=i/11,top=(i+1)/11
      k.quad(fold(bottom,l),fold(top,l),fold(top,r),fold(bottom,r),palette[a-1],robe)
    }
  }
  k.lathe(0,0,0,[[.978,.197],[1,.19],[1.021,.19],[1.054,.195]],dark,wood,20,.801)
  for(const y of [.985,1.041])k.lathe(0,0,0,[[y,.197],[y+.006,.197]],brass,copper,20,.807)
  // Leather inset inside a raised brass frame.
  k.box(.032,1.016,-.157,.101,.061,.016,0xa17138,copper)
  k.box(.032,1.016,-.167,.081,.045,.009,0x563326,wood)
  k.box(.032,1.016,-.174,.059,.027,.006,brass,copper)
  for(const s of [-1,1])k.ball(.032+.036*s,1.016,-.174,.004,.004,.005,brass,copper,6,3)
}

// A continuous wrapped shawl. One end rises at the shoulder as the
// other falls on the chest. A folded return closes the underside.
export function muffler(k:Kit){
  const levels=[
    [1.34,.139,.129,0x5e201c],[1.342,.185,.183,0x7d291e],
    [1.352,.222,.212,0x9e3022],[1.371,.232,.216,0xb34428],
    [1.39,.231,.207,0x982d21],[1.394,.226,.201,0x7a2119],
    [1.4,.233,.209,0xac3823],[1.418,.231,.202,0xb74225],
    [1.424,.197,.177,0x992e20],[1.427,.183,.171,0x842118],
    [1.438,.165,.152,0xb53f2c],[1.454,.136,.136,0xb74228],
    [1.461,.098,.103,0xa13224],[1.464,.056,.053,0x76211c]
  ]
  k.rings(28,levels.length,robe,(j,i)=>{
    const a=TAU*i/28,[height,rx,rz,colour]=levels[j],c=Math.cos(a),s=Math.sin(a)
    const w=j/13,fold=(.017-.032*w)*s+.004*Math.sin(a*2-.45+j*.306)
    const y=height+fold-.024*Math.max(c,0)*(1-w)+(.074-.064*w)*s*s
    const push=.003*Math.sin(5*a+.66*j)
    const r=rz-(rz-.147)*Math.max(0,-c)*.59+push
    return [[s*(rx+push),y,-r*c],tint(colour,.93+.068*Math.cos(3.3*a+.2*j))]
  })
}
