import {Group,Material,Vector3} from 'three'
import {Kit,robe,copper,wood,stone,tint,type V} from './kit'
import {lantern,brass,timber,dark} from './craft'
import {type Walker} from './navigation'
import {TAU,clamp} from './places'
/** The traveller looks down local -Z. All joint origins are in metres. */
export function traveller(material:Material){
  const root=new Group(),body=new Group()
  root.add(body)
  const verdigris=0x1e5d61,deep=0x133039,boots=0x231d1c,cloth=0xead6aa,skin=0xcf8755,scarlet=0xa62b18
  const part=(parent:Group,p:V,shape:(k:Kit)=>void)=>{
    const k=new Kit(material)
    shape(k);k.finish()
    parent.add(k.group);k.group.position.set(...p)
    return k.group
  }
  // The two cloth panels flare below the sash. Alternate folds catch the rim light.
  const skirt=part(body,[0,1.01,0],k=>{
    const N=32
    function pleat(i:number,t:number):V{
      const a=i*TAU/N,r=.168+(.169+.027*(i%2))*t
      return [r*Math.sin(a),-t*(.618+Math.cos(a)*.047+.052*Math.sin(a*2)),r*Math.cos(a)*(.77+t*.29)+.093*t]
    }
    for(let i=0;i<N;i++){
      const c=tint(i===15||i===16?deep:verdigris,i%2?.93:1.04)
      for(const [a,b,col] of [[0,.841,c],[.841,.868,brass],[.868,.955,deep],[.955,.978,brass],[.978,1,c]]){
        k.quad(pleat(i,b),pleat(i+1,b),pleat(i+1,a),pleat(i,a),col,robe)
      }
    }
    k.lathe(0,-.633,.066,[[0,.236],[.586,.107]],0x172c32,robe,16,.727)
  })
  part(body,[0,0,0],k=>{
    k.lathe(0,0,0,[[.921,.199],[1.052,.17],[1.346,.257],[1.434,.224],[1.493,.117]],verdigris,robe,20,.695)
    k.lathe(0,0,0,[[.974,.193],[1.05,.188]],dark,wood,18,.781)
    for(const y of [.983,1.043])k.lathe(0,0,0,[[y,.194],[y+.011,.194]],brass,copper,18,.79)
    k.box(.048,1.016,-.151,.111,.056,.032,brass,copper)
    k.bar([-.186,1.415,-.085],[.116,1.134,-.115],.036,cloth,robe)
    k.bar([.179,1.433,-.081],[-.15,1.068,-.113],.034,cloth,robe)
    k.pole(0,1.433,0,.126,.081,skin,stone,12)
    k.ball(0,1.594,-.013,.132,.174,.135,skin,stone,16,10)
    k.ball(0,1.663,.026,.15,.161,.143,boots,robe,16,8)
    k.ball(0,1.557,.124,.085,.151,.065,boots,robe,10,5)
    for(const a of [-1,1]){
      k.ball(a*.051,1.601,-.139,.024,.006,.005,boots,stone,8,4)
      k.bar([a*.137,1.728,-.095],[0,1.431,-.114],.007,timber)
    }
    k.lathe(0,0,0,[[1.355,.221],[1.42,.21],[1.481,.139]],scarlet,robe,17,.93)
    k.bar([-.15,1.369,.159],[.149,1.058,.154],.026,brass,wood)
    k.box(.03,1.211,.211,.347,.264,.116,0x9b6238,wood)
    k.box(.03,1.272,.271,.367,.16,.045,timber,wood)
    k.box(.034,1.225,.307,.052,.056,.018,brass,copper)
    k.bar([-.291,1.137,.205],[.19,1.404,.183],.051,cloth,stone,10)
    for(const t of [.05,.23,.83,.95]){
      const x=-.291+.481*t,y=1.137+.267*t,z=.205-.022*t
      k.bar([x,y,z],[x+.018,y+.01,z],.055,dark)
    }
    k.ball(.182,.966,.069,.088,.098,.078,0xdb9c42,wood,10,6)
    k.ball(.182,1.055,.069,.051,.062,.053,0xc47e2f,wood,10,5)
  })
  const scarf=part(body,[-.116,1.437,.129],k=>{
    for(const j of [0,1]){
      const p=(t:number,w:number):V=>[-.17*t+.053*Math.sin(t*7)+w,-(.571+.07*j)*t,.27*t+.067*Math.sin(t*6)+.124*j*t]
      for(let i=0;i<7;i++)k.quad(p(i/7,0),p(i/7,.059),p((i+1)/7,.059),p((i+1)/7,0),i===5?brass:scarlet,robe)
    }
  })
  const hat=part(body,[0,1.708,0],k=>{
    k.lathe(0,0,0,[[-.042,.428],[-.021,.473],[.054,.346],[.216,.081],[.222,0]],0xcf9244,wood,36)
    k.lathe(0,0,0,[[-.044,.43],[-.016,.093]],0x583316,wood,24)
    for(let i=0;i<36;i++){
      const a=i/36*TAU
      k.bar([.47*Math.sin(a),-.019,.47*Math.cos(a)],[.086*Math.sin(a),.211,.086*Math.cos(a)],.004,0x976032,wood,4)
    }
    for(const h of [0,.028,.093,.153]){
      const r=.448-h*1.67
      k.lathe(0,0,0,[[h,r],[h+.007,r-.01]],0x94602a,wood,36)
    }
    k.lathe(0,0,0,[[-.045,.443],[-.025,.479]],dark,wood,36)
    k.pole(0,.209,0,.032,.103,timber,wood,12,.08)
  })
  const limbs=[-1,1].map(s=>{
    const leg=part(root,[s*.112,.865,0],k=>{
      k.lathe(0,0,0,[[-.782,.061],[-.34,.092],[-.2,.117],[.02,.092]],deep,robe,10)
      k.pole(0,-.779,0,.238,.072,dark,wood,10,.087)
      k.box(0,-.802,-.059,.151,.119,.254,boots,wood)
      k.ball(0,-.812,-.167,.074,.052,.066,boots,wood,8,4)
      k.box(0,-.852,-.064,.154,.026,.268,0x99835d,stone)
    })
    const arm=part(body,[s*.209,1.368,0],k=>{
      k.lathe(0,0,0,[[-.502,.121],[-.491,.153],[-.186,.114],[0,.122],[.076,.056]],verdigris,robe,12,1.072)
      k.lathe(0,0,0,[[-.506,.121],[-.487,.154],[-.433,.148]],deep,robe,12,1.072)
      k.lathe(0,0,0,[[-.432,.148],[-.418,.147]],brass,robe,12,1.09)
      k.ball(0,-.533,0,.061,.085,.056,skin,stone,10,6)
    })
    arm.rotation.z=s*.257
    return {arm,leg,s}
  })
  const carry=part(limbs[1].arm,[0,-.529,0],k=>{
    k.bar([0,.016,.091],[0,.016,-.278],.016,brass)
    k.bar([0,.016,-.272],[0,-.163,-.272],.008,dark)
    lantern(k,0,-.269,-.272,.095)
  })
  const vertical=new Vector3(0,-1,0),grip=new Vector3()
  function scull(t:number,stroke:number,power:number){
    // Stay on the afterdeck. Attach the port hand to the moving handle about its pin.
    root.visible=true;root.position.set(.218,1.104,1.132);root.rotation.y=.244
    const lean=Math.sin(stroke)*.099
    body.position.set(lean,.004*Math.sin(t*2),0)
    body.rotation.set(-.046-power*.022,-.026*power,0)
    hat.rotation.x=-.142
    skirt.rotation.x=-.045
    scarf.rotation.x=-.24-.33*power;scarf.rotation.z=-.184+.151*Math.sin(2.7*t)
    for(const {leg,s} of limbs){
      leg.rotation.x=s*.14
      leg.position.y=.862
    }
    const arm=limbs[0].arm
    const u=-.09,v=-.923
    grip.set(-.15+Math.cos(stroke)*u-Math.sin(stroke)*v,2.187,1.76+Math.sin(stroke)*u+Math.cos(stroke)*v)
    grip.sub(root.position).applyAxisAngle(new Vector3(0,1,0),-root.rotation.y)
      .sub(body.position).applyQuaternion(body.quaternion.clone().invert()).sub(arm.position)
    arm.scale.y=clamp(grip.length()/.533,.86,1.21)
    arm.quaternion.setFromUnitVectors(vertical,grip.normalize())
    limbs[1].arm.rotation.x=.276-.05*power
    carry.rotation.x=-.176;carry.rotation.z=-.234
  }
  return {root,scull,animate(w:Walker,t:number,hidden:boolean){
    root.visible=!hidden
    body.position.x=0;limbs[0].arm.scale.y=1;limbs[0].arm.rotation.set(0,0,-.257)
    root.position.set(w.x,w.y,w.z)
    root.rotation.y=-w.face
    if(hidden)return
    const phase=w.steps*4.3,walk=clamp(w.speed/3.22,0,1),swing=Math.sin(phase)*walk
    const air=Math.sin(t*2.31)
    body.position.y=.045*Math.abs(swing)+.007*air
    body.rotation.z=.024*swing;body.rotation.y=-.086*swing
    body.rotation.x=-.036*walk
    hat.rotation.x=-.116-.025*air
    skirt.rotation.x=-.09*walk+.05*swing
    scarf.rotation.x=-.22-.31*walk+.14*Math.sin(t*2.6+w.steps)
    scarf.rotation.z=-.086+.185*Math.cos(t*3+w.steps*1.6)
    for(const {leg,arm,s} of limbs){
      leg.rotation.x=s*swing*.582
      leg.position.y=.861+Math.max(0,-s*Math.cos(phase))*.055*walk
      arm.rotation.x=s>0?.299-.19*swing:.086+.438*swing
    }
    carry.rotation.x=-.166+.096*swing;carry.rotation.z=-.21
  }}
}
