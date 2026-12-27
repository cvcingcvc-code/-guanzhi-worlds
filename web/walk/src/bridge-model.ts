// A tabletop teaching model, never a reconstruction of Zhongwei Bridge.
// Each rigid assembly shares one indexed mesh. The moving traveller,
// horse and wheels reuse the game's procedural modelling kit.
import {BufferAttribute,DoubleSide,Group,Mesh,MeshLambertMaterial} from 'three'
import {Kit,seeded,tint,type V} from './kit'
import {propView} from './prop-view'
import {clamp,TAU} from './places'
import type {Angle} from './bridge-study'

const brass=0xd89439,gold=0xffce74,red=0xa52f1a,umber=0x5e2b1d,wood=0x553628,
  dark=0x271b1c,green=0x16514b,jade=0x549789,ash=0x656756,cream=0xe8c183
const ease=(a:number,b:number,t:number)=>{
  const x=clamp((t-a)/(b-a),0,1)
  return x*x*(3-2*x)
}
function part(root:Group,build:(k:Kit)=>void){
  const matt=new MeshLambertMaterial({vertexColors:true,side:DoubleSide})
  const k=new Kit(matt)
  build(k);k.finish()
  for(const m of k.group.children){
    if(!(m instanceof Mesh))continue
    const g=m.geometry,ink=g.getAttribute('ink').array as Uint8Array
    // Palette numbers are display-space. Feed linear RGB into the lit surface.
    const color=new Float32Array(ink.length/4*3)
    for(let i=0,j=0;i<ink.length;i+=4){
      for(let n=0;n<3;n++){
        const v=ink[i+n]/255
        color[j++]=v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)
      }
    }
    g.setAttribute('color',new BufferAttribute(color,3))
    g.deleteAttribute('ink')
  }
  root.add(k.group)
  return {group:k.group,matt}
}
function ring(k:Kit,x:number,y:number,z:number,r:number,thick:number,c:number,edges=24){
  const at=(i:number):V=>[x+r*Math.cos(i*TAU/edges),y+r*Math.sin(i*TAU/edges),z]
  for(let i=0;i<edges;i++)k.bar(at(i),at(i+1),thick,c,0,5)
}
function lamps(k:Kit,x:number,y:number,z:number){
  k.lathe(x,y,z,[[0,0],[0,.128],[.055,.14],[.125,.073],[.87,.055],[.95,.118],[.96,0]],umber,0,8)
  k.lathe(x,y+.94,z,[[0,0],[0,.152],[.09,.195],[.355,.195],[.43,.138],[.43,0]],0xffc46d,0,10)
  for(let i=0;i<8;i++)k.pole(x+.19*Math.cos(i*TAU/8),y+.996,z+.19*Math.sin(i*TAU/8),.343,.012,red,0,5)
  k.lathe(x,y+1.351,z,[[0,0],[0,.142],[.04,.245],[.118,.085],[.23,.039],[.266,0]],green,0,8)
  k.pole(x,y+1.326,z,.043,.209,brass,0,8)
}
function river(k:Kit){
  const random=seeded(605)
  k.box(0,-2.02,0,9,.27,2.94,wood,0,umber)
  k.box(0,-2.135,0,9.15,.067,3.04,brass)
  k.box(0,-1.922,0,9.07,.039,2.99,gold)
  k.box(0,-1.833,0,8.98,.107,2.92,green,0,0x387b74)
  for(let i=0;i<86;i++){
    const x=(random()-.5)*8,z=.1+random()*1.31
    k.box(x,-1.772,z,.08+.44*random(),.009,.023,random()>.9?cream:0x69a898)
  }
  // A continuous stone vault with individually cut face stones.
  const arc=(j:number,r:number,z:number):V=>{
    const t=Math.PI*j/25
    return [r*Math.cos(t),-1.76+1.47*(r/1.97)*Math.sin(t),z]
  }
  const left=-.9,right=.47
  for(let i=0;i<25;i++){
    const a=arc(i,1.97,left),b=arc(i+1,1.97,left),p=arc(i,1.97,right),q=arc(i+1,1.97,right)
    k.quad(a,b,q,p,0x514835)
    const shade=tint(0x928672,.9+random()*.15)
    for(const z of [left,right]){
      const l=arc(i,1.97,z),r=arc(i+1,1.97,z)
      k.quad(l,r,[r[0],-.095,z],[l[0],-.095,z],shade)
      const face=z+(z>0?.028:-.028)
      k.quad(arc(i+.033,1.948,face),arc(i+.967,1.948,face),arc(i+.967,2.163,face),arc(i+.033,2.163,face),i%2?0xc3b293:0xb3a185)
    }
  }
  for(const d of [-1,1]){
    k.box(3.17*d,-.987,-.24,2.41,1.721,1.37,ash)
    for(let j=0;j<6;j++)for(let i=0;i<4;i++){
      k.box((2.262+i*.606)*d,-1.626+j*.274,.484,.588,.254,.113,tint(0x9a927e,.82+.18*random()))
    }
    k.box(d*4.104,-.86,.16,.64,1.802,2.45,ash)
    for(let j=0;j<4;j++)k.box(d*4.093,-1.594+j*.44,.172,.76,.415,2.46,j%2?0x788374:0x8c9081)
    k.box(d*4.103,-.026,.16,.84,.134,2.52,cream)
  }
  k.box(0,-.079,-.22,8.93,.214,1.56,0x887c63,0,0xd3bf93)
  for(let j=0;j<22;j++)k.box(-4.275+j*.407,.017,-.215,.396,.034,1.527,tint(0xc2ae88,.932+.08*random()))
  k.box(0,-.08,.568,8.98,.047,.08,0xe0c898)
  for(let j=0;j<=14;j++){
    const x=(j-7)*.586
    k.box(x,.248,-.855,.069,.46,.068,red)
    k.ball(x,.514,-.855,.065,.085,.067,brass)
  }
  for(const y of [.18,.412])k.box(0,y,-.851,8.6,.05,.05,umber)
  // A landing out of the water leads from under the arch to the steps.
  for(let j=0;j<6;j++){
    const z=-.36+j*.3,top=-1.714+.017*j
    k.box(.141,top-.06,z,.784,.122,.302,j%2?0x837768:0x796e56)
    k.box(.141,top,z,.814,.039,.294,j%2?0xbdb29a:0xccbd9f)
  }
  for(let j=0;j<9;j++)for(const side of [-1,1]){
    if(side===1&&j<4)continue
    k.ball(.197*j*side+.186,-1.787,1.291,.123,.054+(j%4)*.026,.09,0x747666,0,6,4)
  }
  // The steps are a visible device for the two accounts, not archaeology.
  for(let j=0;j<=10;j++){
    const x=.68+.285*j,h=.17+j*.165
    k.box(x,-1.775+h/2,1.001,.297,h,.74,tint(0x807769,.94+.09*random()),0,0xb9ac89)
    k.box(x,-1.789+h,1.001,.309,.038,.786,cream)
  }
  k.box(0,.072,.595,8.97,.089,.083,red)
  for(const x of [-4.1,4.1])lamps(k,x,.034,.94)
}
function wheels(k:Kit){
  for(const z of [-.507,.507]){
    ring(k,0,0,z,.375,.049,umber)
    ring(k,0,0,z+.032,.385,.019,gold)
    for(let i=0;i<12;i++){
      const a=i*TAU/12
      k.bar([0,0,z],[.381*Math.sin(a),.381*Math.cos(a),z],.021,brass,0,5,.014)
    }
    k.ball(0,0,z,.097,.097,.112,red)
    k.ball(0,0,z+Math.sign(z)*.085,.063,.063,.067,brass)
  }
}
function carriage(k:Kit){
  k.box(0,.602,0,1.234,.152,.853,red)
  k.box(0,.682,0,1.183,.042,.815,brass)
  k.box(0,.893,0,1.089,.398,.753,0x8e3017)
  for(let i=0;i<4;i++)k.box((i-1.5)*.268,.879,.378,.019,.327,.05,gold)
  for(const z of [-.379,.379]){
    k.bar([-.38,.55,z],[2.041,.887,z*.699],.046,wood,0,7,.024)
    for(const x of [-.518,.518])k.pole(x,1.01,z,.735,.033,red,0,6)
    k.box(0,1.062,z,1.12,.059,.049,brass)
    k.box(-.417,1.337,z,.161,.57,.094,0xbf501e)
    k.box(.424,1.337,z,.154,.57,.094,0xbf501e)
    k.bar([-.496,1.563,z],[.02,1.709,z],.096,red,0,6)
    k.bar([.496,1.563,z],[.02,1.709,z],.096,red,0,6)
  }
  k.lathe(0,1.592,0,[[0,0],[0,.69],[.071,.762],[.092,.659],[.266,.174],[.315,.11],[.399,.021],[.399,0]],green,0,12,.784)
  k.lathe(0,1.65,0,[[0,.718],[.034,.754],[.074,.613]],brass,0,12,.79)
  k.ball(0,1.991,0,.069,.077,.07,gold)
  k.ball(0,1.079,0,.26,.328,.184,dark)
  k.ball(.053,1.347,0,.118,.15,.111,cream)
  k.ball(.017,1.425,0,.133,.111,.125,dark)
  k.box(.015,1.48,0,.291,.041,.175,dark)
}

const chestnut=0x874228,tan=0xb75e30
function horse(k:Kit){
  k.ball(0,.971,0,.663,.293,.234,chestnut,0,16,10)
  k.ball(-.391,1.008,0,.311,.345,.259,chestnut,0,13,8)
  k.ball(.376,1.01,0,.235,.319,.235,tan,0,12,8)
  k.box(.023,1.215,0,.625,.107,.471,green)
  for(const s of [-1,1]){
    k.box(.021,1.079,s*.238,.613,.29,.044,green)
    k.box(.025,.936,s*.238,.624,.045,.053,gold)
    for(const x of [-.253,.285])k.box(x,1.055,s*.264,.029,.302,.012,brass)
    k.bar([.239,1.235,s*.153],[.386,.82,s*.226],.045,red,0,6)
    k.ball(.361,.92,s*.24,.062,.064,.049,gold)
  }
  for(let i=0;i<3;i++){
    const z=.049*(i-1)
    k.bar([-.575,1.173,z],[-.804,.811,z],.047,dark,0,5,.08)
    k.bar([-.804,.811,z],[-.887,.483+i*.056,z],.079,dark,0,5,.019)
  }
}
function crest(k:Kit){
  k.bar([0,0,0],[.195,.528,0],.223,chestnut,0,11,.139)
  k.bar([-.151,.114,0],[.097,.611,0],.086,dark,0,8,.059)
  k.ball(.233,.556,0,.206,.155,.136,tan,0,12,8)
  k.bar([.275,.559,0],[.542,.344,0],.145,tan,0,9,.083)
  k.ball(.549,.34,0,.099,.084,.103,0x45241c)
  k.bar([.32,.669,0],[.588,.411,0],.028,cream,0,6,.018)
  for(const z of [-.105,.105]){
    k.bar([.189,.641,z],[.124,.825,z],.064,chestnut,0,6,.008)
    k.ball(.345,.566,z*1.215,.022,.028,.016,dark)
    k.bar([.195,.682,z],[.265,.449,z],.021,red,0,6)
    k.bar([.423,.502,z],[.544,.281,z],.016,brass,0,6)
    k.bar([.237,.456,z],[.504,.338,z],.013,red,0,6)
    k.ball(.224,.548,z*1.326,.031,.033,.026,brass)
  }
}
// Two articulated links keep the hoof on the floor during support, then
// clear it as the carriage moves. The final hesitation does not throw a rider.
function leg(root:Group,front:boolean,side:number){
  const upper=part(root,k=>{
    k.bar([0,0,0],[0,-.38,0],front?.107:.142,chestnut,0,7,.052)
    k.ball(0,-.357,0,.064,.078,.058,tan)
  }).group
  const lower=part(root,k=>{
    k.bar([0,0,0],[0,-.416,0],.051,chestnut,0,6,.034)
    k.bar([0,-.286,0],[0,-.405,0],.049,cream,0,6,.044)
  }).group
  const hoof=part(root,k=>k.ball(.016,0,0,.083,.057,.066,dark,0,7,4)).group
  const direction=front?1:-1
  const x=front?.405:-.412,z=side*.155,y=.811
  upper.position.set(x,y,z)
  return (travel:number,alarm:number)=>{
    const beat=(travel/.823+(front?.04:.26)+(side===1?.5:0))%1
    const k=beat<.55?.5-beat/.55:-.5+ease(.55,1,beat)
    const moving=ease(0,.26,travel)*(1-ease(2.27,2.61,travel))
    const lift=beat<.55?0:Math.sin(Math.PI*(beat-.55)/.45)*.128
    const endX=x+.451*k*moving+side*.049+(front?.048*alarm:0)
    const endY=.055+lift*moving+(front&&side>0?.097:0)*alarm
    const a=Math.atan2(endX-x,y-endY),d=Math.hypot(endX-x,y-endY)
    const b=a+direction*Math.acos(clamp((d*d+.38**2-.416**2)/(.76*d),-1,1))
    upper.rotation.z=b
    const jx=x+.38*Math.sin(b),jy=y-.38*Math.cos(b)
    lower.position.set(jx,jy,z)
    lower.rotation.z=Math.atan2(endX-jx,jy-endY)
    hoof.position.set(endX,endY,z)
  }
}
function traveller(k:Kit){
  for(const s of [-1,1])k.ball(s*.069,.044,s*.067,.112,.051,.068,dark)
  k.lathe(0,0,0,[[.066,0],[.07,.214],[.155,.227],[.512,.113],[.787,.171],[.832,.083],[.852,0]],jade,0,11,.88)
  k.pole(0,.135,0,.045,.231,cream,0,11)
  k.pole(0,.494,0,.073,.156,umber,0,11)
  k.bar([-.064,.804,.111],[.116,.54,.085],.029,cream,0,5)
  k.bar([.106,.8,.1],[-.096,.564,.105],.027,green,0,5)
  k.bar([0,.734,.091],[.141,.628,.165],.089,green,0,7,.134)
  k.bar([0,.734,-.091],[-.195,.591,-.117],.092,green,0,7,.113)
  k.ball(.217,.619,.146,.048,.067,.043,cream)
  k.ball(-.242,.55,-.109,.049,.067,.045,cream)
  k.ball(.018,.939,0,.118,.147,.116,cream,0,11,7)
  k.ball(-.025,.997,0,.132,.121,.131,dark,0,11,6)
  k.ball(-.081,1.122,0,.071,.065,.056,wood)
  k.ball(.108,.952,.086,.015,.015,.009,dark)
}
function vignette(root:Group,angle:Angle){
  const base=part(root,river)
  const coach=new Group()
  root.add(coach)
  const mount=part(coach,horse)
  const head=part(coach,crest)
  head.group.position.set(.361,1.101,0)
  const legs=[leg(coach,false,1),leg(coach,false,-1),leg(coach,true,1),leg(coach,true,-1)]
  const cart=part(coach,carriage),wheel=part(coach,wheels)
  cart.group.position.x=-1.764
  wheel.group.position.set(-1.764,.422,0)
  const person=part(root,traveller)
  person.group.scale.setScalar(1.104)
  let lit=0
  return (u:number,dt:number)=>{
    const travel=2.61*ease(0,.932,u)
    const alarm=ease(.77,.946,u)
    coach.position.set(-1.453+travel,.039,-.174)
    wheel.group.rotation.z=-travel/.422
    head.group.rotation.z=alarm*.43-.074+.041*Math.sin(travel*7.61)
    for(const move of legs)move(travel,alarm)
    const out=ease(.201,.55,u),climb=ease(.51,.955,u)
    const rise=Math.min(1,climb*1.039)
    const level=rise*10
    const tread=Math.floor(level)+ease(.05,.64,level%1)
    person.group.position.set(.09+.58*out+rise*2.85,
      -1.668+.068*out+.165*tread, -.045+1.034*out-.081*climb)
    person.group.rotation.y=-.281+1.38*ease(.89,.994,u)
    person.group.rotation.z=-.19*Math.sin(out*Math.PI)-.083*Math.sin(rise*Math.PI)
    const want=angle.from==='below'?-1:angle.from==='road'?1:0
    lit=dt?lit+(want-lit)*Math.min(1,dt*9):want
    const near=clamp(-lit,0,1),far=clamp(lit,0,1)
    // Stage lighting is solely a reading aid.
    person.matt.emissive.setRGB(.016+.027*near,.004+.013*near,.001+.002*near)
    person.matt.color.setScalar(1.34-.86*far+near*.37)
    for(const m of [cart,head,mount,wheel])m.matt.color.setScalar(1.05+far*.22-near*.58)
    base.matt.color.setScalar(.931-.26*Math.abs(lit))
    return Math.abs(want-lit)>.002
  }
}
export function bridgeModel(canvas:HTMLCanvasElement,signal:AbortSignal,lost:()=>void,angle:Angle){
  return propView(canvas,signal,lost,{
    yaw:-.081,pitch:.122,low:-.076,high:.328,turn:.58,width:19.1,height:10.2,
    speed:2.14,max:1,followBounds:true,pose:root=>vignette(root,angle)
  })
}
