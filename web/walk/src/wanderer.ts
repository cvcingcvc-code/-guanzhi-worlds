import {Group,Material,Vector3,Mesh} from 'three'
import {Kit,robe,copper,wood,stone,tint,type V} from './kit'
import {lantern,brass,timber,dark} from './craft'
import {type Walker} from './navigation'
import {TAU,clamp} from './places'
import type {transit} from './landing'
import {rigScull,stern,quarter,upper,lower} from './scull'
import {bend,stride,type Foot} from './gait'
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
      const a=i*TAU/N,r=.169+(.19+.026*(i%2))*Math.pow(t,.73)
      return [r*Math.sin(a),-t*(.618+Math.cos(a)*.047+.032*Math.sin(a*2)),r*Math.cos(a)*(.81+t*.22)+.041*t]
    }
    for(let i=0;i<N;i++){
      const c=tint(i===15||i===16?deep:verdigris,i%2?.93:1.04)
      for(const [a,b,col] of [[0,.28,c],[.28,.62,c],[.62,.841,c],[.841,.868,brass],[.868,.955,deep],[.955,.978,brass],[.978,1,c]]){
        k.quad(pleat(i,b),pleat(i+1,b),pleat(i+1,a),pleat(i,a),col,robe)
      }
    }
    k.lathe(0,-.633,.066,[[0,.236],[.586,.107]],0x172c32,robe,16,.727)
  })
  // The front panel follows the left and right knees separately. Anchor the
  // cloth at the sash; let it hang clear of the shins in the passing pose.
  const fabric=(skirt.children[0] as Mesh).geometry
  const folds=fabric.getAttribute('position')
  const original=folds.array.slice()
  let formerLeft=-1,formerRight=-1
  function drape(left:number,right:number){
    if(Math.max(Math.abs(formerLeft-left),Math.abs(formerRight-right))<.001)return
    formerLeft=left;formerRight=right
    for(let i=0;i<folds.count;i++){
      const x=original[3*i],y=original[i*3+1],z=original[i*3+2]
      if(z>-.012)continue
      const t=clamp(-y/.52,0,1)
      const side=clamp(x*4+.5,0,1)
      const advance=left+(right-left)*side
      const layer=clamp(-z/.15,0,1)*Math.sin(1.96*t)
      folds.setY(i,y+layer*t*advance*.19)
      folds.setZ(i,z-layer*(.078+advance*.88))
    }
    folds.needsUpdate=true
    fabric.computeVertexNormals()
  }
  part(body,[0,0,0],k=>{
    k.lathe(0,0,0,[[.921,.199],[1.052,.17],[1.346,.257],[1.434,.224],[1.493,.117]],verdigris,robe,20,.695)
    k.lathe(0,0,0,[[.974,.193],[1.05,.188]],dark,wood,18,.781)
    for(const y of [.983,1.043])k.lathe(0,0,0,[[y,.194],[y+.011,.194]],brass,copper,18,.79)
    k.box(.048,1.016,-.151,.111,.056,.032,brass,copper)
    // Folded cross-collar lies over the curved chest, away from the torso surface.
    for(const side of [-1,1]){
      const fold=(t:number,edge:number):V=>{
        const x=side*(.139-(side<0?.286:.139)*t)+edge*.036
        const z=-Math.sqrt(Math.max(.009,.244**2-x*x))*(.69+.033*Math.sin(t*3))
        return [x,1.415-(side<0?.35:.17)*t+edge*.024*side,z-.012+(side<0?-.011:0)]
      }
      for(let i=1;i<=7;i++)for(const [a,b,c] of [[-1,-.71,deep],[-.71,-.51,brass],[-.51,1,cloth]]){
        k.quad(fold((i-1)/7,a),fold(i/7,a),fold(i/7,b),fold((i-1)/7,b),c,robe)
      }
    }
    k.pole(0,1.433,0,.126,.081,skin,stone,12)
    k.ball(0,1.594,-.013,.132,.174,.135,skin,stone,16,10)
    k.ball(0,1.663,.026,.15,.161,.143,boots,robe,16,8)
    k.ball(0,1.557,.124,.085,.151,.065,boots,robe,10,5)
    for(const a of [-1,1]){
      k.ball(a*.051,1.601,-.139,.021,.006,.006,boots,stone,8,4)
      k.bar([a*.019,1.619,-.146],[a*.078,1.627,-.132],.006,0x44302b,robe,5,.003)
      k.ball(a*.128,1.583,-.007,.017,.036,.021,skin,stone,7,5)
      k.bar([a*.137,1.728,-.095],[0,1.431,-.114],.007,timber)
    }
    k.ball(0,1.576,-.145,.012,.017,.011,0xc58358,stone,8,4)
    k.bar([-.021,1.535,-.143],[.021,1.535,-.143],.0034,0x743927,robe,6)
    k.lathe(0,0,0,[[1.355,.221],[1.42,.21],[1.481,.139]],scarlet,robe,17,.93)
    k.bar([-.15,1.369,.159],[.149,1.058,.154],.026,brass,wood)
    k.box(.03,1.211,.211,.347,.264,.116,0x9b6238,wood)
    k.box(.03,1.272,.271,.367,.16,.045,timber,wood)
    k.box(.034,1.199,.307,.042,.098,.016,0x703d23,wood)
    k.ball(.034,1.193,.32,.018,.018,.008,brass,copper)
    for(const side of [-1,1]){
      k.box(.036+side*.137,1.219,.304,.021,.188,.013,0x915329,wood)
      for(const y of [1.287,1.167])k.ball(.036+side*.137,y,.312,.006,.006,.004,brass,copper,6,3)
    }
    // Rolled folio tied onto the satchel, with paper edges, binding and end caps.
    const roll=(u:number):V=>[-.259+.442*u,1.199+.224*u,.193-.036*u]
    k.bar(roll(-.026),roll(1.026),.027,0x513828,wood,9)
    k.bar(roll(0),roll(1),.047,cloth,stone,12)
    for(const t of [.024,.186,.772,.948]){
      k.bar(roll(t),roll(t+.032),.051,0x643723,wood,10)
      k.bar(roll(t+.012),roll(t+.019),.052,brass,copper,10)
    }
    k.pole(.185,.848,.077,.17,.014,scarlet,robe,7)
    k.bar([.146,1.02,.17],[.184,1.09,.083],.009,0x915329,robe)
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
    k.lathe(0,0,0,[[-.045,.443],[-.025,.479],[-.019,.477]],dark,wood,48)
    k.lathe(0,0,0,[[-.031,.471],[-.027,.48]],0xcd9b50,wood,48)
    for(const [h,r] of [[.015,.417],[.052,.354],[.122,.244],[.181,.149]]){
      k.lathe(0,0,0,[[h,r],[h+.004,r-.006]],0x7c472a,wood,36)
    }
    k.pole(0,.209,0,.032,.103,timber,wood,12,.08)
  })
  const limbs=[-1,1].map(s=>{
    const leg=part(root,[s*.1,.86,0],k=>{
      k.lathe(0,0,0,[[-.449,.075],[-.397,.087],[-.2,.112],[.02,.093]],deep,robe,10)
    })
    const shin=part(root,[0,0,0],k=>{
      k.ball(0,-.017,0,.087,.086,.082,deep,robe,8,4)
      k.lathe(0,0,0,[[-.435,.062],[-.178,.081],[-.11,.09],[.016,.081]],deep,robe,10)
      k.lathe(0,0,0,[[-.44,.066],[-.35,.07],[-.227,.079],[-.204,.092],[-.192,.09]],boots,robe,11)
      for(const y of [-.247,-.268])k.pole(0,y,0,.009,.085,0x584237,robe)
    })
    const shoe=part(root,[s*.1,0,0],k=>{
      k.lathe(0,0,-.053,[[0,.064],[.01,.076],[.026,.076],[.034,.073]],0x917456,stone,13,1.91)
      k.lathe(0,0,-.051,[[.025,.077],[.07,.078],[.096,.072],[.113,.056],[.122,0]],boots,robe,13,1.95)
      k.ball(0,.098,.006,.073,.061,.087,boots,robe,10,6)
      k.bar([-.048,.083,-.154],[.048,.083,-.154],.006,0x6f4d37,robe)
    })
    const place=(pelvis:number,p:Foot)=>{
      const knee=bend(pelvis,p)
      leg.position.set(p.x,pelvis,0)
      leg.scale.y=shin.scale.y=knee.length/.431
      leg.rotation.x=knee.thigh
      shin.position.set(p.x,pelvis-knee.length*Math.cos(knee.thigh),-knee.length*Math.sin(knee.thigh))
      shin.rotation.x=knee.calf
      shoe.position.set(p.x,p.y,p.z);shoe.rotation.x=p.pitch
      return Math.max(0,-shin.position.z-.099)
    }
    const arm=part(body,[s*.209,1.368,0],k=>{
      k.lathe(0,0,0,[[-.502,.121],[-.491,.153],[-.186,.114],[0,.122],[.076,.056]],verdigris,robe,12,1.072)
      k.lathe(0,0,0,[[-.506,.121],[-.487,.154],[-.433,.148]],deep,robe,12,1.072)
      k.lathe(0,0,0,[[-.432,.148],[-.418,.147]],brass,robe,12,1.09)
      k.lathe(0,0,0,[[-.51,.113],[-.503,.154]],0x563c2d,robe,12)
      k.ball(0,-.531,0,.052,.066,.051,skin,stone,9,5)
      k.ball(-s*.034,-.541,-.027,.027,.032,.027,0xd99059,stone,8,4)
      for(let i=0;i<4;i++)k.ball(s*.021,-.567,(i-1.5)*.022,.029,.019,.012,skin,stone,6,4)
    })
    arm.rotation.z=s*.257
    return {arm,place,s}
  })
  const carry=part(limbs[1].arm,[0,-.529,0],k=>{
    k.bar([0,.016,.091],[0,.016,-.278],.016,brass)
    lantern(k,0,-.269,-.272,.095,false,.284)
  })
  const sail=rigScull(),down=new Vector3(0,-1,0),axis=new Vector3(0,1,0),limb=new Vector3()
  const upperSleeve=part(body,[-.209,1.368,0],k=>{
    k.lathe(0,0,0,[[-upper-.046,.091],[-upper+.015,.114],[-.056,.124],[.04,.109],[.089,.05]],verdigris,robe,14)
    k.ball(0,-upper,0,.104,.103,.099,verdigris,robe,11,6)
  })
  const fold=part(body,[0,0,0],k=>{
    k.lathe(0,0,0,[[-lower+.077,.118],[-.09,.115],[.018,.108]],verdigris,robe,14)
    k.lathe(0,0,0,[[-.207,.113],[-.201,.133],[-.158,.13]],deep,robe,14)
    k.lathe(0,0,0,[[-.158,.131],[-.146,.129]],brass,robe,14)
    k.lathe(0,0,0,[[-.211,.056],[-.205,.113]],0x503928,robe,14)
    k.pole(0,-.248,0,.051,.046,skin,stone,10)
  })
  const grasp=part(body,[0,0,0],k=>{
    k.ball(-.038,0,0,.036,.055,.049,skin,stone,10,7)
    for(let j=0;j<4;j++){
      const y=-.034+j*.022
      k.bar([-.044,y,.017],[-.013,y,.043],.013,skin,stone,7)
      k.bar([-.013,y,.043],[.024,y,.029],.013,skin,stone,7)
      k.ball(.026,y,.023,.013,.011,.014,skin,stone,8,4)
    }
    k.bar([-.031,-.028,-.021],[.012,-.01,-.044],.018,0xd88d5c,stone,8,.014)
  })
  function rowing(on:boolean){
    limbs[0].arm.visible=!on
    upperSleeve.visible=fold.visible=grasp.visible=on
  }
  function scull(t:number,stroke:number,power:number){
    rowing(true)
    root.visible=true;root.position.set(...stern);root.rotation.y=quarter
    const hips=sail.solve(t,stroke,power)
    body.position.copy(sail.body)
    body.quaternion.copy(sail.rotation)
    upperSleeve.quaternion.setFromUnitVectors(down,limb.copy(sail.elbow).sub(sail.anchor).normalize())
    fold.position.copy(sail.elbow)
    fold.quaternion.setFromUnitVectors(down,limb.copy(sail.forearm).normalize())
    grasp.position.copy(sail.palm)
    grasp.quaternion.setFromUnitVectors(axis,sail.shaft)
    hat.rotation.set(-.126+.076*stroke,0,.135*stroke)
    skirt.rotation.set(-.039,.17*stroke,.11*stroke)
    scarf.rotation.x=-.24-.33*power;scarf.rotation.z=-.184+.151*Math.sin(2.7*t)+stroke*.43
    const brace=(s:number)=>({x:s*.132,y:0,z:s*.145,lift:0,pitch:0})
    drape(limbs[0].place(hips,brace(-1)),limbs[1].place(hips,brace(1)))
    limbs[1].arm.rotation.set(-.155-.077*power-.28*stroke,0,.379-.34*stroke)
    carry.rotation.set(.188+.05*power+.18*stroke,0,-.355+.41*stroke)
  }
  function lamp(point:Vector3){
    return carry.localToWorld(point.set(0,-.269,-.272))
  }
  return {root,scull,lamp,animate(w:Walker,t:number,hidden:boolean,pass?:ReturnType<typeof transit>){
    root.visible=!hidden
    rowing(false)
    skirt.rotation.z=0
    body.position.x=0;limbs[0].arm.scale.y=1;limbs[0].arm.rotation.set(0,0,-.257)
    const pose=pass||w
    root.position.set(pose.x,pose.y,pose.z)
    root.rotation.y=-pose.face
    if(hidden)return
    const gait=pass?.gait||stride(w),{swing,weight,intensity:walk,hips}=gait
    const air=Math.sin(t*2.31)
    body.position.y=hips-.863+.005*air
    body.position.x=.009*weight
    body.rotation.z=.013*weight;body.rotation.y=-.084*swing
    body.rotation.x=-.027*walk-.118*gait.grade
    hat.rotation.x=-.099-.013*air+.018*weight;hat.rotation.z=-.009*weight
    skirt.rotation.x=-.018*walk+.023*swing
    skirt.rotation.y=.09*swing
    scarf.rotation.x=-.18-.42*walk+.109*Math.sin(t*2.6+w.steps)
    scarf.rotation.z=-.083+.159*Math.cos(t*2.33+w.steps*1.6)
    drape(limbs[0].place(hips,gait.left),limbs[1].place(hips,gait.right))
    for(const {arm,s} of limbs){
      arm.rotation.x=s>0?.312-.181*swing:.076+.376*swing
      arm.rotation.z=s*(.257+.059*walk+.006*air)
    }
    carry.rotation.x=-.298+.112*swing-.063*weight;carry.rotation.z=-.257-.045*walk
    return gait
  }}
}
