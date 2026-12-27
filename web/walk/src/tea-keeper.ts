import {Group,Vector3,type Material,type PerspectiveCamera} from 'three'
import {bank,blend,clamp,distance,type Point,TAU} from './places'
import {type Kit,type V,glaze,wet,wood,robe,complexion,copper,tint} from './kit'
import {portion,type TeaNote,type Seat} from './tea-table'
import {puppet} from './puppet'
import {visage} from './countenance'

// Contemporary staging behind the western table. The arms and the cup
// all use the same reference frame. No change to the player's walk mesh.
export const counter={x:-13.748,z:3.571}
const skin=0xc89671,dark=0x27212a,ink=0x163135,pine=0x3a605c
const brown=0x784324,cloth=0xd2a467,band=0x923521,jade=0x72b3a5
const porcelain=[jade,0xe9dfbe,0x326681] as const
const down=new Vector3(0,-1,0)
function headdress(k:Kit,detail:boolean){
  const n=detail?24:10
  k.lathe(0,0,.012,[[1.65,.116],[1.695,.12],[1.746,.109],[1.78,.078],[1.789,0]],ink,robe,n,1.24)
  k.lathe(0,0,.015,[[1.646,.12],[1.666,.125],[1.688,.124],[1.705,.119]],cloth,robe,n,1.27)
  k.lathe(0,0,.015,[[1.657,.125],[1.666,.127]],brown,robe,n,1.27)
  k.ball(-.104,1.683,.078,.054,.039,.032,cloth,robe,n/2,5)
  k.bar([-.123,1.68,.079],[-.127,1.505,.159],.03,cloth,robe,6,.016)
  k.bar([-.128,1.68,.087],[-.176,1.579,.103],.021,brown,robe,5,.018)
  if(!detail){
    k.ball(.016,1.796,.072,.058,.049,.069,dark,robe,7,4)
    k.bar([-.095,1.795,.039],[.11,1.825,.067],.008,0xce8639,copper,5)
    k.ball(0,1.489,-.082,.046,.039,.031,dark,robe,7,4)
    for(const s of [-1,1]){
      k.bar([s*.018,1.605,-.124],[s*.071,1.609,-.092],.008,dark,robe,5)
      k.bar([s*.003,1.54,-.112],[s*.044,1.53,-.096],.008,dark,robe,5)
    }
    return
  }
  k.ball(.016,1.796,.072,.058,.049,.069,dark,robe,13,6)
  k.bar([-.095,1.795,.039],[.11,1.825,.067],.008,0xce8639,copper,8)
  // Short, parted moustache and a tapered beard.
  for(const s of [-1,1]){
    k.bar([s*.004,1.541,-.118],[s*.026,1.536,-.111],.005,dark,robe,7,.007)
    k.bar([s*.026,1.536,-.111],[s*.048,1.523,-.092],.007,dark,robe,7,.002)
    k.bar([s*.092,1.578,-.047],[s*.077,1.518,-.053],.008,dark,robe,6,.004)
  }
  k.lathe(0,0,-.078,[[1.455,.006],[1.481,.038],[1.507,.043],[1.517,.023]],dark,robe,12,.82)
}
function apron(k:Kit,detail:boolean){
  const n=detail?24:10
  for(const side of [-1,1]){
    k.lathe(side*.126,0,0,[[.041,.062],[.39,.094],[.785,.121],[.984,.122]],ink,robe,n)
    k.lathe(side*.126,0,-.05,[[0,.066],[.031,.078],[.089,.078],[.134,.04]],dark,wood,n,1.78)
  }
  k.rings(n,6,robe,(j,i)=>{
    const a=TAU*i/n,y=[.45,.467,.538,.82,.936,1.014][j]
    const r=[.31,.31,.302,.244,.21,.196][j]+.009*Math.cos(8*a+y)
    return [[r*Math.sin(a),y,-.625*r*Math.cos(a)],tint(j===1?cloth:brown,.96+.08*Math.cos(6*a))]
  })
  k.lathe(0,0,0,[[.932,.213],[.951,.216],[.98,.211],[1.009,.206]],band,robe,n,.898)
}
function coat(k:Kit,detail:boolean){
  const n=detail?28:10
  const rows=[
    [.955,.203,.15],[1.042,.19,.142],[1.15,.199,.153],[1.24,.222,.158],[1.335,.24,.166],
    [1.382,.223,.162],[1.419,.153,.123],[1.438,.09,.095]
  ]
  k.rings(n,rows.length,robe,(j,i)=>{
    const [y,w,d]=rows[j],a=TAU*i/n,fold=.009*Math.sin(a*8+4*y)
    return [[(w+fold)*Math.sin(a),y,-(d+.42*fold)*Math.cos(a)],tint(pine,.91+.075*Math.cos(a*6+y*8))]
  })
  // The two folded edges meet across the chest and rise around the back
  // of the neck. Vary depth along the seam rather than using flat strips.
  const collar=(s:number,v:number,r:number):V=>{
    const y=1.459-v*(s<0?.287:.19)+.014*r
    const x=s*(.079-.215*v)+r*.027
    const depth=.083+.109*Math.sin(Math.min(1,v*1.61)*1.57)-.045*(x/.18)**2
    return [x,y,-depth-.004*(1-r*r)-(s<0?.007:0)]
  }
  const bands=[-1,-.81,-.64,-.54,.82,1],trim=[ink,cloth,ink,0xd2bc8a,ink]
  for(const s of [1,-1])for(let j=0;j<(detail?11:4);j++){
    const a=j/(detail?11:4),b=(j+1)/(detail?11:4)
    for(let i=0;i<trim.length;i++){
      const l=bands[i],r=bands[i+1]
      k.quad(collar(s,a,l),collar(s,b,l),collar(s,b,r),collar(s,a,r),trim[i],robe)
    }
  }
  k.lathe(0,0,.012,[[1.392,.122],[1.439,.094],[1.466,.085]],ink,robe,n,1.06)
  // Indigo sash, high apron and fabric tie.
  k.lathe(0,0,0,[[.94,.213],[.977,.221],[1.002,.213],[1.042,.213]],ink,robe,n,.868)
  k.lathe(0,0,0,[[.953,.224],[.969,.223]],cloth,robe,n,.871)
  k.lathe(0,0,0,[[1.021,.216],[1.038,.217]],brown,robe,n,.882)
  if(!detail)return
  for(const s of [-1,1]){
    k.bar([s*.172,1.39,-.075],[s*.166,1.228,-.139],.012,ink,robe,7)
    k.bar([s*.166,1.228,-.139],[s*.138,1.055,-.134],.012,ink,robe,7)
    k.ball(s*.164,1.241,-.154,.011,.011,.008,cloth,copper,8,5)
    k.ball(.102+.023*s,.991,-.171,.028,.016,.015,brown,robe,8,4)
  }
  k.ball(.101,.99,-.181,.017,.014,.02,band,robe,10,5)
  k.bar([.099,.989,-.184],[.058,.831,-.189],.015,brown,robe,6,.022)
}
function bowl(k:Kit,detail:boolean){
  const n=detail?22:10
  k.lathe(0,0,0,[[0,.049],[.016,.052],[.033,.07],[.059,.092],[.107,.112],[.113,.113],[.113,.103],[.026,.056],[.019,0]],jade,glaze,n)
  k.lathe(0,0,0,[[.102,.112],[.109,.114],[.114,.112],[.114,.102]],0xf1d798,copper,n)
  k.lathe(0,0,0,[[.035,.078],[.044,.082]],0x215554,glaze,n)
}

// Two-bone reach with a free elbow pole. Both wrists follow anchor
// points on the bowl instead of rotating independently of the pottery.
function costume(material:Material,detail:boolean){
  const {rig,joint,mount,bind}=puppet(material)
  mount([0,0,0],k=>apron(k,detail))
  const torso=joint(rig,[0,.97,0])
  const body=joint(torso,[0,-.97,0],k=>{
    coat(k,detail)
  })
  const neck=joint(body,[0,1.47,0])
  joint(neck,[0,-1.47,0],k=>{
    if(detail)visage(k,skin,false)
    else{
      k.pole(0,1.405,0,.116,.067,skin,complexion,6)
      k.ball(0,1.597,0,.111,.141,.124,skin,complexion,9,6)
      k.ball(0,1.646,.056,.119,.113,.108,dark,robe,9,5)
    }
    headdress(k,detail)
  })
  const cup=joint(rig,[0,0,0],k=>bowl(k,detail))
  const tea=joint(cup,[0,0,0],k=>{
    k.pole(0,.102,0,.003,.102,0xb96025,wet,detail?24:10)
  })
  const patches=detail?Array.from({length:6},(_,i)=>joint(tea,[0,0,0],k=>{
    for(let j=0;j<5;j++){
      const a=i*2.4+j*.167,r=.076+.009*Math.sin(3*a)+.008*Math.sin(15*a)
      k.ball(r*Math.sin(a),.105,r*Math.cos(a),.009,.003,.008,0xf9deb0,glaze,5,3)
    }
  })):[]
  function sleeve(s:number){
    const n=detail?13:7
    const socket=joint(body,[s*.207,1.352,0])
    const upper=joint(rig,[0,0,0],k=>{
      k.lathe(0,0,0,[[-.31,.082],[-.246,.096],[-.175,.091],[-.048,.117],[.026,.083],[.055,0]],pine,robe,n)
    })
    const lower=joint(rig,[0,0,0],k=>{
      k.ball(0,0,0,.083,.086,.085,pine,robe,n,5)
      k.lathe(0,0,0,[[-.21,.058],[-.191,.061],[-.078,.091],[0,.082]],pine,robe,n)
      k.lathe(0,0,0,[[-.218,.042],[-.213,.073],[-.158,.077],[-.141,.085]],ink,robe,n)
      k.pole(0,-.215,0,.019,.072,cloth,robe,n)
      k.pole(0,-.282,0,.083,.041,skin,complexion,n,.045)
    })
    const wrist=joint(cup,[s*.116,.028,.061],k=>{
      k.ball(-s*.005,.001,-.038,.035,.033,.068,skin,complexion,n,5)
      k.ball(-s*.002,.042,-.043,.015,.042,.016,skin,complexion,n,5)
      if(detail)for(let j=0;j<4;j++)
        k.ball(-s*(.031+.006*j),.022-.012*j,-.112,.036-.003*j,.008,.018,tint(skin,1.04-.053*j),complexion,7,4)
    })
    const start=new Vector3(),end=new Vector3(),axis=new Vector3(),pole=new Vector3(),temp=new Vector3()
    return ()=>{
      socket.getWorldPosition(start)
      wrist.getWorldPosition(end)
      axis.subVectors(end,start)
      const span=axis.length()
      axis.normalize()
      const along=(.302**2-.27**2+span**2)/(2*span)
      const across=Math.sqrt(Math.max(0,.302**2-along**2))
      pole.set(.72*s,-1,.14)
      pole.addScaledVector(axis,-pole.dot(axis)).normalize()
      upper.position.copy(start)
      lower.position.copy(start).addScaledVector(axis,along).addScaledVector(pole,across)
      upper.quaternion.setFromUnitVectors(down,temp.subVectors(lower.position,start).normalize())
      lower.quaternion.setFromUnitVectors(down,temp.subVectors(end,lower.position).normalize())
      return span
    }
  }
  const left=sleeve(-1),right=sleeve(1)
  const {mesh,sync}=bind()
  // Keep the cup in the same draw as the rest of the figure. Change
  // the glaze only on a new handoff, even if the camera switches LOD.
  const colours=mesh.geometry.attributes.ink
  const shell:number[]=[]
  for(let i=0;i<colours.count;i++){
    const j=i*4,b=colours.array
    if(b[j+3]===glaze&&((b[j]<<16)|(b[j+1]<<8)|b[j+2])===jade)shell.push(i)
  }
  let glazeId:Seat=0
  function pose(t:number,gaze:number,watch:number,give:number,who:Seat,flowers:number){
    if(who!==glazeId){
      const c=porcelain[who]
      for(const i of shell)colours.setXYZ(i,(c>>16)/255,((c>>8)&255)/255,(c&255)/255)
      colours.needsUpdate=true;glazeId=who
    }
    for(let i=0;i<patches.length;i++)patches[i].position.y=i<flowers?0:-.032
    const breath=Math.sin(t*1.78),work=1-give
    const sway=Math.sin(t*1.13)
    torso.rotation.set(-.063-.123*give+.012*breath,-.135*gaze,.019*sway*work)
    torso.position.y=.97+.004*breath-.021*give
    neck.rotation.set(-.36*work+.305*watch*work+.09*give+.038*Math.sin(2.25*t),-.624*gaze,.024*sway)
    cup.position.set(.053*sway*work+.047*gaze,1.087+.019*breath+.103*give,-.337-.21*give+.016*work*Math.cos(t*1.21))
    cup.rotation.set(.106*work*Math.cos(1.71*t),.398*work*sway,-.088*work*sway)
    tea.rotation.set(-cup.rotation.x*.36,0,-cup.rotation.z*.36)
    const span=Math.max(left(),right())
    sync()
    return span
  }
  return {mesh,pose}
}

export function teaKeeper(material:Material){
  const group=new Group()
  group.name='teahouse-keeper'
  group.position.set(counter.x,bank+.009,counter.z)
  group.rotation.y=-Math.PI/2
  group.visible=false
  const aim=new Vector3(),forward=new Vector3()
  let near:ReturnType<typeof costume>|undefined,far:ReturnType<typeof costume>|undefined
  let who:Seat=0,flowers=4
  let detail=false,watch=0,yaw=0,time=0,offer=false,lift=0
  const state={span:0,pose:'away',tier:0,triangles:0}
  function show(eye:PerspectiveCamera,player:Point,enabled:boolean,dt:number,reduced:boolean){
    const d=distance(player,counter)
    if(!enabled||d>6.9){offer=false;who=0;flowers=4}
    const offset=aim.set(counter.x,bank+1.29,counter.z).sub(eye.position)
    const r=offset.length(),range=r/eye.zoom
    const sight=eye.getWorldDirection(forward).dot(offset)
    // The back wall and the two solid sides of the room mask the counter.
    const line=clamp((eye.position.x+9.88)/Math.max(.001,eye.position.x-counter.x),0,1)
    const opening=eye.position.z+(counter.z-eye.position.z)*line
    group.visible=enabled&&range<16&&r>.85&&eye.position.x>counter.x+.21&&
      opening>-.43&&opening<7.25&&sight>r*.08
    if(!group.visible){
      detail=false;state.pose='away';state.tier=state.triangles=0
      return state
    }
    detail=range<(detail?7.13:6.42)
    if(detail&&!near){near=costume(material,true);group.add(near.mesh)}
    if(!detail&&!far){far=costume(material,false);group.add(far.mesh)}
    if(near)near.mesh.visible=detail
    if(far)far.mesh.visible=!detail
    const figure=detail?near!:far!
    const step=reduced?0:Math.min(.16,dt)
    time+=step
    const attentive=d<4.57&&player.z>.4&&player.z<6.6
    const look=attentive?clamp(Math.atan2(player.z-counter.z,player.x-counter.x),-.82,.82):0
    watch=reduced||!dt?+attentive:blend(watch,+attentive,5,step)
    yaw=reduced||!dt?look:blend(yaw,look,4,step)
    lift=reduced?+offer:blend(lift,+offer,3.37,step)
    if(Math.abs(lift-Number(offer))<.002)lift=Number(offer)
    state.span=figure.pose(reduced?0:time,yaw,watch,lift,who,flowers)
    state.pose=offer?'offer':attentive?'welcome':'work'
    state.tier=detail?2:1
    state.triangles=figure.mesh.geometry.index!.count/3
    return state
  }
  return {group,show,counter,get offering(){return offer},
    offer(note?:TeaNote){
      offer=true;lift=0
      who=note?.guest??0
      flowers=note?portion(note.order,who).flower:4
    },
    get serving(){return offer&&lift<1&&group.visible}
  }
}
