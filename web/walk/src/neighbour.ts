import {Group,Matrix4,type Material,type PerspectiveCamera,Vector3} from 'three'
import {type Land,type Point,clamp,TAU} from './places'
import {Kit,complexion,copper,robe,wood,tint,type V} from './kit'
import {jacket} from './mantle'
import {visage} from './countenance'
import {puppet,footShade} from './puppet'
import {Resident} from './resident'
import {indication,type Indication,type Gesture} from './directions'
import {stance,showWay} from './indicate'
import {parasol,canopyProfile} from './parasol'
import {caretaker,broomShaft,broomHead,sweepPose} from './sweeper'
import {bend,stride,type Foot} from './gait'

const ink=0x1a2833,carmine=0x93362a
const boot=0x33272a,hair=0x211c1c,ochre=0xcb9347
type Pose=ReturnType<typeof stride>
function hairpin(k:Kit){
  const linen=0xede0bf
  k.ball(0,1.693,.015,.109,.095,.134,hair,robe,18,8)
  k.ball(0,1.721,.125,.09,.088,.093,hair,robe,16,7)
  k.lathe(0,0,.123,[[1.732,.095],[1.751,.09],[1.765,.083]],carmine,robe,14)
  k.bar([-.133,1.794,.1],[.155,1.743,.103],.0066,ochre,copper,7,.0031)
  k.ball(-.129,1.793,.1,.023,.019,.018,ochre,copper,7,4)
  k.bar([-.134,1.79,.1],[-.137,1.689,.103],.0028,carmine,robe,5)
  k.ball(-.137,1.686,.103,.011,.016,.011,linen,robe)
  for(const s of [-1,1]){
    k.ball(.111*s,1.551,-.013,.007,.009,.008,ochre,copper)
    k.ball(.112*s,1.531,-.014,.006,.014,.007,linen,robe)
  }
}
// The travelling coat has an inner layer, cut low at the front. Continue
// both lapel edges up the shoulder slope to the nape. The opening near
// the throat follows the neck instead of stretching across the shoulders.
function spring(k:Kit,ink:number,linen:number){
  const pine=0x22605e,thread=0xad7046
  // [front height, front depth, side height, side radius, back radius, dye]
  const lining=[
    [1.266,.152,1.422,.127,.105,ink],[1.292,.171,1.436,.124,.12,ink],
    [1.317,.179,1.442,.116,.117,pine],[1.343,.177,1.449,.112,.112,pine],
    [1.362,.17,1.452,.101,.102,ink],[1.368,.171,1.454,.097,.098,thread],
    [1.379,.167,1.46,.09,.092,linen],[1.422,.142,1.468,.079,.083,0xe1cc9e],
    [1.448,.106,1.465,.069,.079,linen],[1.464,.051,1.44,.055,.051,0x844332]
  ]
  k.rings(16,lining.length,robe,(j,i)=>{
    const a=i*TAU/16,c=Math.cos(a),s=Math.sin(a)
    const [y,depth,h,r,back,dye]=lining[j]
    const v=Math.max(0,1-Math.abs(s)*1.11)*Math.max(0,c)
    const fold=.0037*Math.sin(2*a+j*.35)
    return [[r*s,h+(y-h)*v+.0045*s+fold,-(c>0?depth:back)*c],tint(dye,.97+.075*Math.sin(4*a+.37*j))]
  })
}

// Woven winter cloth overlaps from one shoulder to the other. The upper
// turn overlaps the rolled edge below. Cut the back short under the hat.
export function winterWrap(k:Kit){
  const trim=0xd4ac69,smoke=0x353540,deep=0x192434
  const turn=[
    [1.316,.137,.152,deep],[1.318,.178,.197,deep],[1.325,.18,.202,0x593328],
    [1.333,.181,.205,trim],[1.339,.181,.202,smoke],[1.353,.176,.199,0x595261],
    [1.365,.163,.192,deep],[1.379,.156,.191,smoke],[1.392,.144,.184,0x515567],
    [1.404,.14,.173,deep],[1.411,.131,.174,0x6e655b],[1.441,.109,.14,smoke],
    [1.468,.088,.109,0x545064],[1.478,.079,.082,deep],[1.459,.055,.059,deep]
  ]
  k.rings(18,turn.length,robe,(j,i)=>{
    const [y,r,d,dye]=turn[j]
    const a=i*TAU/18,c=Math.cos(a),s=Math.sin(a),t=j/14
    const crossed=(.04-.068*t)*s*Math.max(0,c)-.042*Math.max(c,0)**4*(1-t)
    const fold=.0038*Math.sin(a*5+j*.54)
    const shoulder=1.444+.038*t
    const h=shoulder+(y-shoulder)*(c>0?c**3.4:.33*c**4)
    return [[(r+fold)*s,h+crossed+fold,-(d*(c>0?1:.81)+fold)*c],tint(dye,.96+.14*Math.cos(a*3+j*.7)+.046*Math.cos(12*a+j*.41))]
  })
}

// A short, belted, cross-collar jacket. The skirt ends above the knees.
// The head, two sleeves, wrists, legs and carried object have their own pivots.
function costume(material:Material,near:boolean,winter:boolean){
  const skin=winter?0xc38961:0xe3af88,cloth=winter?0x7d3832:0x50697c
  const linen=winter?0x988467:0xede0bf
  const {rig,joint,bind}=puppet(material)
  const torso=joint(rig,[0,.863,0])
  const body=joint(torso,[0,-.863,0],k=>{
    if(near)jacket(k,cloth,ink,linen,!winter)
    else{
      k.lathe(0,0,0,[[.973,.181],[1.124,.191],[1.326,.249],[1.461,.079]],cloth,robe,8,.69)
      k.pole(0,.989,0,.073,.192,ink,robe,8)
      k.bar([-.089,1.377,-.112],[.09,1.049,-.13],.024,linen,robe,5)
    }
    k.rings(near?28:12,8,robe,(j,i)=>{
      const a=TAU*i/(near?28:12)
      const r=[.314,.316,.318,.309,.3,.259,.209,.19][j]+.021*Math.cos(a*7)*(1-j/7)
      const y=[.727,.744,.752,.767,.78,.855,.911,1][j]+.024*Math.sin(a*3)*(1-j/7)
      return [[r*Math.sin(a),y,-.88*r*Math.cos(a)-.049*(1-j/7)],tint(j===2?ochre:j<4?ink:cloth,1+.076*Math.sin(7*a))]
    })
    if(near){
      if(winter)winterWrap(k)
      else spring(k,ink,linen)
      if(winter){
        // A heavier double belt, brass rings and tabs in place of a parcel.
        k.lathe(0,0,0,[[.942,.218],[.959,.22],[.975,.205]],0x3e2e29,wood,20,.87)
        for(const s of [-1,1]){
          k.box(.138*s,.988,-.136,.031,.116,.017,0x392925,wood)
          k.ball(.138*s,.987,-.149,.016,.016,.006,ochre,copper,6,4)
        }
        return
      }
      for(const s of [-1,1]){
        const a:V=[.152*s,1.067,.062],b:V=[.203*s,1.232,.068],c:V=[.142*s,1.401,.094]
        k.bar(a,b,.017,ochre,robe,6)
        k.bar(b,c,.017,ochre,robe,6)
      }
      // A small wrapped parcel on the back, tied under both shoulders.
      k.ball(0,1.224,.183,.211,.135,.129,0x793d36,robe,16,8)
      for(const s of [-1,1]){
        k.bar([s*.15,1.31,.237],[0,1.228,.31],.018,carmine,robe,6)
        k.bar([0,1.228,.31],[s*.122,1.128,.241],.018,ochre,robe,6)
      }
      k.ball(0,1.223,.316,.038,.036,.036,carmine,robe)
    }
  })
  const neck=joint(body,[0,1.473,0])
  joint(neck,[0,-1.473,0],k=>{
    if(near){visage(k,skin,false);if(!winter)hairpin(k)}
    else{
      k.pole(0,1.423,0,.143,.067,skin,complexion,6)
      k.ball(0,1.602,0,.113,.14,.133,skin,complexion,8,4)
      k.ball(0,1.684,.043,.122,.106,.158,hair,robe,8,4)
      if(!winter)k.ball(0,1.736,.127,.09,.081,.091,hair,robe,6,3)
    }
    if(winter)caretaker(k,near)
  })
  function leg(){
    const n=near?10:6
    const thigh=joint(rig,[0,0,0],k=>{
      k.lathe(0,0,0,[[-.439,.091],[-.299,.109],[.036,.105]],ink,robe,n)
    })
    const shin=joint(rig,[0,0,0],k=>{
      k.lathe(0,0,0,[[-.431,.062],[-.223,.077],[-.027,.095],[.032,.081]],ink,robe,n)
      k.lathe(0,0,0,[[-.431,.067],[-.303,.071],[-.217,.085]],boot,robe,n)
      if(near)for(const y of [-.32,-.292,-.264,-.236])k.pole(0,y,0,.013,.079,0x805742,robe,9,.083)
      k.ball(0,0,0,.091,.086,.088,ink,robe,n,4)
    })
    const shoe=joint(rig,[0,0,0],k=>{
      k.lathe(0,0,-.043,[[0,.068],[.031,.074]],0x896b57,wood,n,1.85)
      k.lathe(0,0,-.043,[[.03,.075],[.083,.074],[.119,.059],[.143,0]],boot,robe,n,1.91)
      if(near)k.bar([-.045,.079,-.15],[.045,.079,-.15],.008,0xa06c4f,robe)
    })
    return (p:Foot,hips:number,angle=0)=>{
      const knee=bend(hips,p,.413)
      thigh.position.set(p.x,hips,0)
      thigh.rotation.x=knee.thigh
      shin.position.set(p.x,hips-knee.length*Math.cos(knee.thigh),-knee.length*Math.sin(knee.thigh))
      shin.rotation.x=knee.calf
      shoe.position.set(p.x,p.y,p.z);shoe.rotation.set(p.pitch,-angle,0,'YXZ')
    }
  }
  const left=leg(),right=leg()
  function sleeve(s:number){
    const n=near?11:6
    const upper=joint(body,[s*.21,1.356,0],k=>{
      k.lathe(0,0,0,[[-.31,.087],[-.214,.105],[-.042,.109],[.023,.087],[.062,0]],cloth,robe,n)
    })
    const lower=joint(upper,[0,-.307,0],k=>{
      k.ball(0,0,0,.093,.092,.093,cloth,robe,n,4)
      k.lathe(0,0,0,[[-.223,.085],[-.05,.101],[.02,.09]],cloth,robe,n)
      k.lathe(0,0,0,[[-.242,.081],[-.202,.089],[-.183,.094]],ink,robe,n)
      k.pole(0,-.242,0,.014,.087,linen,robe,n)
      k.pole(0,-.27,0,.06,.041,skin,complexion,n)
    })
    const hand=joint(lower,[0,-.284,0],k=>{
      if(winter){
        k.ball(0,0,0,.057,.071,.049,boot,robe,n,5)
        if(near){
          k.ball(-.04*s,-.008,-.022,.031,.046,.033,boot,robe,8,4)
          k.pole(0,.032,0,.019,.056,0xa88054,robe,n)
        }
        return
      }
      k.ball(0,0,0,.042,.055,.039,skin,complexion,n,4)
      if(near){
        k.ball(-.03*s,-.003,-.022,.023,.036,.021,skin,complexion,8,4)
        for(let i=0;i<4;i++){
          const z=(i-1.5)*.019
          k.ball(.009*s,-.041+Math.abs(z)*.4,z,.027,.023,.012,skin,complexion,6,4)
        }
      }
    })
    return {upper,lower,hand}
  }
  const free=sleeve(-1),carry=sleeve(1)
  const cane=joint(rig,[0,0,0],k=>winter?broomShaft(k,near):parasol(k,near))
  const sweep=winter?sweepPose(free,carry,cane,joint(rig,[0,0,0],k=>broomHead(k,near))):undefined
  const {mesh,sync}=bind()
  let point:ReturnType<typeof showWay>|undefined
  function pose(c:Resident,gait:Pose,sign?:Indication,lift=0,ahead=0){
    const t=c.clock,breath=Math.sin(2.12*t)
    const {swing,weight}=gait,work=c.working,offer=.5+.5*Math.sin(2.42*t)
    const limit=(p:Foot)=>p.y+.105*Math.cos(p.pitch)+Math.sqrt(Math.max(.14,.825**2-(p.z+.105*Math.sin(p.pitch))**2))
    const hips=Math.min(gait.hips+.059,limit(gait.left),limit(gait.right))
    torso.position.set(.018*weight,hips+.006*breath,0)
    torso.rotation.set(.021+gait.grade*.19+work*.093,-.069*swing,.014*weight)
    neck.rotation.set(-.039-.024*breath+.09*work,-c.glance+.033*swing,.036*breath)
    left(gait.left,hips,sign?.left);right(gait.right,hips,sign?.right)
    if(sign)point??=showWay(free,carry,winter)
    if(sweep){
      const wave=Math.sin(t*3.08)
      torso.rotation.set(-.017-.177*work,-.094*swing-.134*work*wave,.018*weight+.039*work*wave)
      torso.position.x+=.043*work*wave
      neck.rotation.set(-.046-.21*work,-c.glance+.176*wave*work,.024*breath)
      if(sign){torso.rotation.y-=sign.torso;neck.rotation.y-=sign.look}
      // Rest the brush in conversation, lifting it only to change stance.
      const step=sign?Math.min(1,(sign.upFront+sign.upBack)*8):0
      sweep(t,work,swing,c.activity==='talk'?(1-work)*(1-step):0)
      if(sign)point!(sign)
      sync()
      return
    }
    if(sign){torso.rotation.y-=sign.torso;neck.rotation.y-=sign.look}
    free.upper.rotation.set(.039+.32*swing+.49*work,0,-.229-.03*breath)
    free.lower.rotation.set(.194+work*(1.125+.518*offer),0,0)
    // Lift from shoulder and elbow while passing. Counter-rotate the wrist
    // so the fingers stay on the shaft as the forearm comes up.
    lift*=1-(sign&&sign.side>0?sign.arm:0)
    const raise=.81*lift
    carry.hand.rotation.x=-raise
    carry.upper.rotation.set(.137+raise*.56-.076*swing+.162*work,0,.21+.033*swing)
    carry.lower.rotation.set(1.68+raise*.44+.042*swing-.12*work*offer,0,0)
    if(sign)point!(sign)
    carry.hand.getWorldPosition(cane.position)
    cane.rotation.set(-.067+.205*lift*ahead+.032*swing-.062*work,.087*breath+.56*work*offer,.071+.034*weight-.097*work-.112*lift)
    if(sign&&sign.side>0){
      cane.rotation.z-=.143*sign.arm*Math.sin(sign.aim)
      cane.rotation.x-=.143*sign.arm*Math.cos(sign.aim)
    }
    sync()
  }
  return {mesh,pose,cane}
}

// A person can be behind the lens while the paper and ribs are still
// between the lens and the traveller. Intersect the sight segment with
// the canopy profile in the moving handle's coordinates. A sphere
// at the chest would miss the paper and hide the resident at eye level.
function canopyGuard(){
  const inverse=new Matrix4(),a=new Vector3(),v=new Vector3()
  let held=false
  function span(lo:number,hi:number,r:number,margin:number){
    let begin=0,end=1
    const bottom=lo-margin,top=hi+margin
    if(Math.abs(v.y)<1e-6){
      if(a.y<bottom||a.y>top)return false
    }else{
      const s=(bottom-a.y)/v.y,t=(top-a.y)/v.y
      begin=Math.max(0,Math.min(s,t))
      end=Math.min(1,Math.max(s,t))
      if(begin>end)return false
    }
    const nearest=-(a.x*v.x+a.z*v.z)/Math.max(1e-9,v.x*v.x+v.z*v.z)
    const u=Math.max(begin,Math.min(end,nearest))
    return (a.x+v.x*u)**2+(a.z+v.z*u)**2<(r+margin)**2
  }
  function hit(target:Vector3,above:number,margin:number){
    v.copy(target)
    v.y+=above
    v.applyMatrix4(inverse).sub(a)
    for(const [lo,hi,r] of canopyProfile)if(span(lo,hi,r,margin))return true
    return false
  }
  return (figure:ReturnType<typeof costume>,eye:Vector3,target:Vector3)=>{
    const margin=held?.14:.082
    figure.mesh.updateMatrix()
    // The skeleton is detached from the single dynamic mesh.
    inverse.multiplyMatrices(figure.mesh.matrix,figure.cane.matrixWorld).invert()
    a.copy(eye).applyMatrix4(inverse)
    // On stairs the head and hat can project above the chest guard.
    // A first-person lens has no traveller to protect.
    held=hit(target,0,margin)||(eye.distanceToSquared(target)>2&&hit(target,.354,margin))
    return held
  }
}

export function neighbour(material:Material,land:Land){
  const actor=new Resident(land),group=new Group(),shadow=footShade()
  const far=costume(material,false,land==='snow')
  let near:ReturnType<typeof costume>|undefined
  const target=new Vector3(),line=new Vector3(),offset=new Vector3()
  const cover=land==='river'?canopyGuard():undefined
  group.name='street-resident'
  group.add(far.mesh,shadow.mesh)
  let level=0
  function show(eye:PerspectiveCamera,w:Point&{y:number},enabled:boolean,gesture?:Gesture){
    actor.settle(w)
    const {x,y,z}=actor
    offset.set(x,y+1.29,z).sub(eye.position)
    target.set(w.x,w.y+1.21,w.z)
    line.copy(target).sub(eye.position)
    const t=offset.dot(line)/Math.max(.001,line.lengthSq())
    const d=offset.length()
    // A passer-by between the camera and the traveller must not fill the lens.
    const hidden=d<.79||t>0&&t<1&&offset.addScaledVector(line,-t).length()<.68
    const range=d/eye.zoom
    group.visible=enabled&&!hidden&&range<(level?27:25)
    if(!group.visible){level=0;return}
    const detail=range<(level===2?8.7:7.26)
    level=detail?2:1
    if(detail&&!near){near=costume(material,true,land==='snow');group.add(near.mesh)}
    const figure=detail?near!:far
    if(near)near.mesh.visible=detail
    far.mesh.visible=!detail
    const sign=gesture&&indication(actor.face,gesture)
    const gait=sign?stance(actor,sign):stride(actor)
    const face=actor.face+(sign?.turn??0)
    figure.mesh.position.set(x,y,z);figure.mesh.rotation.y=-face
    // Make room for a passing visitor, especially on the bridge slope.
    // This is in the resident's frame so looking around cannot move the arm.
    const gap=cover?Math.hypot(x-w.x,z-w.z):Infinity
    const proximity=clamp((3.22-gap)/2.01,0,1)
    const ahead=proximity?clamp(((w.x-x)*Math.sin(face)-(w.z-z)*Math.cos(face))/.94,0,1):0
    figure.pose(actor,gait,sign,proximity*proximity*(3-2*proximity),ahead)
    if(cover&&d<line.length()+2&&cover(figure,eye.position,target)){
      group.visible=false;level=0;return
    }
    shadow.place(land,x,z,face,gait.left,gait.right)
  }
  return {actor,group,show,level:()=>level}
}
