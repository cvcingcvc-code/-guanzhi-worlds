import {
  CanvasTexture,CylinderGeometry,Group,IcosahedronGeometry,InstancedMesh,LatheGeometry,
  Mesh,MeshBasicMaterial,Object3D,SRGBColorSpace,TorusGeometry,
  Vector2,Vector3,type Material,type PerspectiveCamera
} from 'three'
import {wareLight} from './ware-light'
import {clamp,TAU} from './places'
import {seeded} from './kit'
import {foam,portion,ready,type Seat,type TableFrame} from './tea-table'

// Tableware for the three-seat interpretation. Local model units only.
// Keep the close-up on the specimen canvas, with its lights, scale limits,
// reduced-motion clock and disposal. Never allocate another WebGL context.
type Profile=[number,number][]
const glazes=['#67ac96','#e9dfbe','#2d5c73']
const stripe=['#133f41','#75452d','#78babc']
const gold=0xf5c978
const finish=wareLight
const place=(g:Group,shape:LatheGeometry|TorusGeometry|CylinderGeometry,m:Material,x=0,y=0,z=0)=>{
  const mesh=new Mesh(shape,m);mesh.position.set(x,y,z);g.add(mesh)
  return mesh
}
const turned=(g:Group,m:Material,profile:Profile,segments=48)=>
  place(g,new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),segments),m)
const rim=(g:Group,m:Material,y:number,r:number,w:number)=>{
  const ring=place(g,new TorusGeometry(r,w,7,56),m,0,y)
  ring.rotation.x=-Math.PI/2
  return ring
}
function wood(){
  const page=document.createElement('canvas')
  page.width=512;page.height=192
  const ctx=page.getContext('2d',{willReadFrequently:true})!,rng=seeded(904)
  const shade=ctx.createRadialGradient(256,96,37,256,96,278)
  shade.addColorStop(0,'#6c3120');shade.addColorStop(1,'#421f17')
  ctx.fillStyle=shade
  ctx.fillRect(0,0,512,192)
  for(let i=0;i<270;i++){
    const y=rng()*198,a=rng()*7
    ctx.strokeStyle=i%2?'rgba(208,125,71,.15)':'rgba(35,6,2,.27)'
    ctx.lineWidth=.38+rng()*.72
    ctx.beginPath()
    for(let x=0;x<=512;x+=4){
      const ripple=1.74*Math.sin(.04*x+.3*y+a)+.87*Math.sin(.104*x+.63*y)+.46*rng()
      ctx.lineTo(x,y+ripple)
    }
    ctx.stroke()
  }
  const map=new CanvasTexture(page);map.colorSpace=SRGBColorSpace
  return wareLight(map,.78,.05)
}
function porcelain(i:number){
  const page=document.createElement('canvas')
  const ctx=page.getContext('2d',{willReadFrequently:true})!
  page.width=512;page.height=256
  ctx.fillStyle=glazes[i];ctx.fillRect(0,0,512,256)
  const rng=seeded(409+i)
  for(let x=0;x<512;x++){
    ctx.fillStyle='rgba(255,248,216,'+(.047+.043*Math.sin(x*TAU/32))+')'
    ctx.fillRect(x,0,1,256)
  }
  for(let n=0;n<1381;n++){
    ctx.fillStyle='rgba(24,30,20,'+rng()*.23+')'
    ctx.fillRect(rng()*512,rng()*256,.5+rng()*1.2,.4+rng()*2)
  }
  ctx.translate(0,-25)
  ctx.lineWidth=3
  for(let x=0;x<=512;x+=64){
    ctx.strokeStyle=stripe[i]
    ctx.beginPath();ctx.moveTo(x-32,173)
    for(let j=0;j<5;j++){
      const dx=x+(j-2)*13
      ctx.quadraticCurveTo(dx,160-Math.cos((j-2)*.8)*21,dx+6,173)
    }
    ctx.stroke()
    ctx.fillStyle='#f8cc71'
    ctx.beginPath();ctx.arc(x,164,3.5,0,TAU);ctx.fill()
  }
  const map=new CanvasTexture(page);map.colorSpace=SRGBColorSpace
  return wareLight(map,.29,.09)
}
function flecks(parent:Group,m:Material,seed:number){
  // Up to six separate patches of froth. Each one includes irregular
  // bubbles and a few isolated spots, all sharing one geometry and draw.
  const count=23,rng=seeded(seed)
  const mesh=new InstancedMesh(new IcosahedronGeometry(1,0),m,6*count)
  const p=new Object3D()
  for(let j=0;j<6;j++){
    const angle=j*2.4
    for(let n=0;n<count;n++){
      const t=angle+(.18+n/count)*.57*(n%2?1:-1)
      const r=.69+rng()*.235-(n%6===0?.41:0)
      p.position.set(r*Math.cos(t),.015+rng()*.01,r*Math.sin(t))
      const scale=.012+.029*rng()
      p.scale.set(scale,scale*.51,scale*.91)
      p.updateMatrix();mesh.setMatrixAt(count*j+n,p.matrix)
    }
  }
  parent.add(mesh)
  return (n:number)=>{mesh.count=Math.min(6,n)*count}
}
// One small reusable texture per liquid surface. Colour the amber body,
// then carry foam round the rim in loose eddies. Draw only when a scoop
// changes the balance. Raised bright bubbles catch the room's light.
function tea(parent:Group,seed:number,m:Material){
  const page=document.createElement('canvas')
  page.width=page.height=256
  const ctx=page.getContext('2d',{willReadFrequently:true})!
  const map=new CanvasTexture(page);map.colorSpace=SRGBColorSpace
  // Keep the liquid's former IOR and subdued grazing reflection. A full
  // white specular rim can otherwise hide the foam on a lifted cup.
  const ior=1.333,strength=.117
  const f0=strength*((ior-1)/(ior+1))**2
  place(parent,new CylinderGeometry(1,1,.006,56),wareLight(map,.269,0,f0,strength))
  const highlights=flecks(parent,m,seed)
  let units=-1
  return (amount:number)=>{
    if(amount===units)return
    units=amount
    const rng=seeded(712+seed)
    const wash=ctx.createRadialGradient(108,88,23,128,128,131)
    wash.addColorStop(0,'#4d2006');wash.addColorStop(.67,'#612d09');wash.addColorStop(.965,'#3b180a');wash.addColorStop(1,'#b77036')
    ctx.fillStyle=wash;ctx.fillRect(0,0,256,256)
    for(let j=0;j<amount;j++){
      const angle=2.4*j
      for(let k=0;k<24;k++){
        ctx.strokeStyle=k<11?'rgba(201,126,66,.31)':'rgba(252,197,120,.4)'
        ctx.lineWidth=.54+rng()*2
        ctx.beginPath()
        const a=angle-.56+rng()*.28
        for(let t=0;t<1;t+=.04){
          const r=121-27*t*t-9*Math.sin(10*t+.1*k)-.58*k+rng()*4
          ctx.lineTo(128+r*Math.cos(a+t),128+r*Math.sin(a+t))
        }
        ctx.stroke()
      }
      for(let n=0;n<165;n++){
        const t=angle+(rng()+rng()-1)*.68
        const r=103+(rng()-.4)*28+(n%7===0?-46*rng():0)
        const x=128+r*Math.cos(t),y=128+r*Math.sin(t),size=.41+3.85*rng()**2
        ctx.fillStyle=n%4?'#d59f5c':'#aa672c'
        ctx.beginPath();ctx.arc(x,y,size,0,TAU);ctx.fill()
        if(size>2){
          ctx.fillStyle='#995627'
          ctx.beginPath();ctx.arc(x,y,size*.75,0,TAU);ctx.fill()
          ctx.fillStyle='#fff3bb'
          ctx.beginPath();ctx.arc(x-.3*size,y-.47*size,size*.25,0,TAU);ctx.fill()
        }
      }
    }
    map.needsUpdate=true;highlights(amount)
  }
}
const axis=new Vector3(0,1,0)
function span(m:Mesh,a:Vector3,b:Vector3,width:number){
  const dir=new Vector3().subVectors(b,a)
  m.position.lerpVectors(a,b,.5)
  m.scale.set(width,dir.length(),width)
  m.quaternion.setFromUnitVectors(axis,dir.normalize())
}
function ramp(t:number,a:number,b:number){
  const x=clamp((t-a)/(b-a),0,1)
  return x*x*(3-2*x)
}
const spacing=1.13,centre=(i:number)=>(i-1)*spacing
const height=(n:number)=>n===0?.099:n===1?.264:.389
const z=.197

export function teaService(){
  const root=new Group(),tray=new Group()
  root.name='three-bowls'
  root.add(tray)
  const lacquer=finish(0x662818),inlay=finish(gold,.23,.54)
  const stand=finish(0x271410,.71,.047)
  const white=finish(0xe0b767,.77,.05),maple=finish(0x9f5425,.43,.05)
  tray.scale.set(1,.98,.571)
  turned(tray,lacquer,[[0,-.143],[1.64,-.143],[1.789,-.084],[1.871,.042],[1.871,.081],[1.799,.081],[1.758,0],[0,0]],88)
  place(tray,new CylinderGeometry(1.75,1.75,.006,88),wood(),0,0)
  rim(tray,inlay,.077,1.814,.012)
  rim(tray,inlay,.008,1.695,.006)
  const halo=new MeshBasicMaterial({color:0xffde91})
  const cups=glazes.map((_,i)=>{
    const parent=new Group(),cup=new Group(),liquid=new Group()
    root.add(parent);parent.add(cup);cup.add(liquid)
    parent.position.set(centre(i),.023,z)
    const base=turned(parent,stand,[[0,-.017],[.394,-.017],[.498,.032],[.51,.045],[.495,.058],[.325,.009],[0,.009]])
    base.scale.z=.94
    rim(parent,inlay,.052,.493,.009).scale.y=.94
    const light=rim(parent,halo,.062,.5,.018)
    light.scale.y=.94
    cup.position.y=.011
    turned(cup,porcelain(i),[[0,.017],[.182,.017],[.182,.002],[.216,.002],[.216,.058],[.267,.086],[.336,.154],[.396,.266],[.441,.401],[.445,.448],[.442,.454],[.417,.454],[.413,.413],[.378,.272],[.314,.168],[.239,.111],[.164,.089],[0,.088]],56)
    rim(cup,inlay,.451,.432,.011)
    rim(cup,inlay,.071,.244,.008)
    const bubbles=tea(liquid,i+19,white)
    const ring=rim(liquid,new MeshBasicMaterial({color:0xf4c681,transparent:true,opacity:.66}),.005,.7,.012)
    return (level:number,flowers:number,target:boolean,send:number,swell:number)=>{
      light.visible=target
      cup.position.set(-.625*centre(i)*send,.011+.617*send,-.259*send)
      cup.scale.setScalar(1+.143*send)
      liquid.visible=level>0
      if(level<=0)return
      const u=clamp(level,0,1),v=clamp(level-1,0,1)
      liquid.position.y=height(0)+u*(height(1)-height(0))+v*(height(2)-height(1))
      const r=.176+.199*Math.sqrt(u)+.034*v
      liquid.scale.setScalar(r)
      bubbles(flowers)
      ring.visible=swell>.01&&swell<.995
      ring.scale.setScalar(.125+swell*1.23)
    }
  })
  const bowl=new Group(),spoon=new Group()
  root.add(spoon);spoon.add(bowl)
  turned(bowl,maple,[[0,-.189],[.166,-.145],[.243,-.083],[.288,0],[.284,.015],[.262,.015],[.229,-.048],[.151,-.111],[0,-.139]],40)
  rim(bowl,inlay,.007,.277,.012)
  const handle=place(bowl,new CylinderGeometry(1,1.33,1,12),maple)
  const tip=new Vector3(.862,.285,-.212)
  span(handle,new Vector3(.218,-.044,0),tip,.047)
  const band=place(bowl,new CylinderGeometry(1,1.08,1,12),inlay)
  span(band,new Vector3(.646,.174,-.141),new Vector3(.698,.202,-.158),.058)
  const ladle=new Group()
  spoon.add(ladle)
  const scum=tea(ladle,91,white)
  const jet=place(root,new CylinderGeometry(1,1.08,1,12),finish(0xd57c19,.19,.18))
  const dot=new Vector3(),impact=new Vector3()
  let frame:TableFrame={order:[],focus:null,offer:null},time=1
  let from:Seat|null=null,landing:Seat|null=null,serve=false
  function set(next:TableFrame){
    const {order,offer}=frame
    if(next.order!==order){
      from=frame.focus
      const dropped=next.order.length===order.length+1
      landing=dropped?next.order[next.order.length-1]:null
      time=dropped?0:1;serve=false
    }
    if(offer!==next.offer){
      serve=next.offer!==null;time=serve?0:1
      landing=null
    }
    frame=next
  }
  function paint(camera:PerspectiveCamera,dt:number,reduced:boolean){
    const {order,offer,focus}=frame
    time=reduced?1:Math.min(1,time+dt/(serve?.52:.88))
    const pouring=landing!==null&&time<1
    const flow=ramp(time,.325,.667)
    const completed=ready(order)
    const d=Math.max(4.57,7.01/camera.aspect)
    camera.position.set(0,.483+d*Math.sin(.784),d*Math.cos(.784))
    camera.lookAt(0,.483,0)
    for(const [i,draw] of cups.entries()){
      const p=portion(order,i as Seat)
      const filling=pouring&&landing===i
      const units=filling&&flow<.5?p.flower-foam[order.length-1]:p.flower
      draw(p.water-(filling?1-flow:0),units,(offer??focus)===i,
        offer===i?(serve?ramp(time,0,1):1):0,filling?ramp(time,.32,.978):0)
    }
    spoon.visible=!completed||pouring&&time<.872
    jet.visible=false
    if(!spoon.visible)return time<1
    const target=landing??focus??1
    const side=target===2?-1:1
    const move=pouring?ramp(time,0,.292)-ramp(time,.698,.978):0
    const tilt=pouring?ramp(time,.223,.574)-ramp(time,.685,.94):0
    const wobble=pouring?.087*Math.sin(time*Math.PI*2):0
    const start=pouring&&time<.42?from:focus
    const waitX=start===null?0:centre(start)*.822
    const x=centre(target)+side*(.28*Math.cos(.82*tilt)-.021)
    spoon.position.set(waitX+(x-waitX)*move,1.193+.064*move+wobble,-.407+.61*move)
    bowl.rotation.y=side===1?0:Math.PI
    bowl.rotation.z=.82*tilt
    const refilled=!pouring||time>.815
    ladle.visible=(!(flow>.89)||refilled)&&(!completed||!refilled)
    ladle.position.y=-.018-.19*tilt
    ladle.scale.setScalar(.244*Math.sqrt(Math.max(.025,1-tilt)))
    if(ladle.visible)scum((foam[order.length-(refilled?0:1)]||0)*2)
    if(pouring&&time>.288&&time<.69){
      dot.set(-.277,.005,0).applyQuaternion(bowl.quaternion).add(spoon.position)
      const water=portion(order,target).water
      impact.set(centre(target),.035+height(water-1)+(height(water)-height(water-1))*flow,z)
      const opening=ramp(time,.288,.352)-ramp(time,.596,.69)
      jet.visible=true
      span(jet,dot,impact,.024*Math.sqrt(Math.max(0,opening)))
    }
    if(!pouring)landing=null
    return time<1
  }
  return {root,set,paint}
}
