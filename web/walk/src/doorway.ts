import {AdditiveBlending,CanvasTexture,PlaneGeometry,Group,Mesh,MeshBasicMaterial,Sprite,SpriteMaterial,TorusGeometry,type Material,type Texture} from 'three'
import {bank} from './places'
import {Kit,wood,copper} from './kit'
import {lantern,dark,brass} from './craft'
import {doorstep,type Turn} from './night'

// Only made during the playable adaptation. The light belongs to the
// fictional set. A visitor's knock never implies that Dai answered.
export function doorway(surface:Material,map:Texture){
  const group=new Group()
  // Raking lamplight falls between the mullions as the traveller waits.
  // A single two-triangle pool per doorway, invisible on other branches.
  const panes=document.createElement('canvas')
  panes.width=panes.height=128
  const ctx=panes.getContext('2d')!
  const wash=ctx.createLinearGradient(0,0,128,0)
  wash.addColorStop(0,'#fff0')
  wash.addColorStop(.23,'#fff5')
  wash.addColorStop(.84,'#fffc')
  wash.addColorStop(1,'#fff0')
  ctx.fillStyle=wash
  for(const start of [9,70]){
    for(let i=0;i<4;i++){
      const y=start+12*i
      ctx.beginPath();ctx.moveTo(0,y*1.04-1);ctx.lineTo(126,9+y*.85)
      ctx.lineTo(126,16+y*.85);ctx.lineTo(0,y*1.04+8);ctx.fill()
    }
  }
  const poolLight=new Mesh(new PlaneGeometry(2.14,1.92),new MeshBasicMaterial({
    color:0xffac42,map:new CanvasTexture(panes),transparent:true,depthWrite:false,blending:AdditiveBlending
  }))
  poolLight.rotation.x=-Math.PI*.5
  poolLight.position.set(8.34,bank+.008,doorstep)
  group.add(poolLight)
  const k=new Kit(surface)
  k.at(9.971,.68,doorstep,-Math.PI/2,()=>{
    const y=2.94
    k.box(-.998,y,.572,.104,.107,1.041,dark,wood)
    k.bar([-.998,y-.361,.263],[-.998,y-.019,.776],.038,dark,wood)
    k.box(-.998,y,.994,.115,.119,.044,brass,copper)
    lantern(k,-.998,y-.737,.91,.239,false,.699)
    for(const sign of [-1,1]){
      k.box(.32*sign,1.062,.282,.156,.242,.039,0x84532c,copper)
      k.ball(.32*sign,1.122,.317,.051,.052,.062,brass,copper,10,6)
    }
  })
  k.finish()
  group.add(k.group)
  const rings=[-1,1].map(sign=>{
    const pivot=new Group()
    pivot.position.set(9.627,1.802,doorstep+.32*sign)
    const hoop=new Mesh(new TorusGeometry(.083,.016,7,24),new MeshBasicMaterial({color:0xce8e49}))
    hoop.rotation.y=-Math.PI/2;hoop.position.y=-.072
    pivot.add(hoop);group.add(pivot)
    return pivot
  })
  function pool(x:number,y:number,z:number,color:number,size:number){
    const spot=new Sprite(new SpriteMaterial({map,blending:AdditiveBlending,color,opacity:.6,transparent:true,depthWrite:false}))
    spot.position.set(x,y,z)
    spot.scale.setScalar(size)
    group.add(spot)
    return spot
  }
  const light=pool(9.02,2.88,doorstep-.998,0xff9037,3.63)
  const window=pool(9.29,2.38,doorstep+.15,0xffbb65,4.2)
  const step=pool(9.194,.859,doorstep-.726,0xeb8143,2.82)
  let last:Turn|undefined,elapsed=0
  function update(turn:Turn|undefined,delta:number,reduced:boolean){
    if(last!==turn){elapsed=0;last=turn}
    else elapsed+=delta
    const knocking=turn==='knock'
    const waiting=turn==='wait'
    const pulse=Math.min(1,elapsed/1.72)
    const stroke=knocking&&!reduced&&elapsed<1.56?Math.max(0,Math.sin(elapsed*2*Math.PI/.52))**.78:0
    rings[0].rotation.z=-(knocking&&reduced?.57:stroke*.91)
    const flame=reduced?0:.049*Math.sin(elapsed*5.52)+.027*Math.sin(elapsed*9.64)
    poolLight.visible=waiting
    if(waiting)poolLight.material.opacity=reduced?.83:.22+.66*pulse+flame
    light.material.opacity=(knocking?1:waiting?.55:.8)+flame
    light.scale.setScalar(knocking?4.4+stroke*.87:3.63)
    window.material.opacity=waiting?(reduced?1:.12+.88*pulse+flame):.026
    step.material.opacity=(knocking?.61:waiting?.36:.27)+flame
  }
  return {group,update}
}
