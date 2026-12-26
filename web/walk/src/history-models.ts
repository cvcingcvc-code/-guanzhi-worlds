import {
  ACESFilmicToneMapping,BoxGeometry,BufferGeometry,CanvasTexture,CylinderGeometry,
  DirectionalLight,DoubleSide,Group,HemisphereLight,Material,Mesh,MeshBasicMaterial,MeshStandardMaterial,
  PerspectiveCamera,PlaneGeometry,Scene,SRGBColorSpace,Texture,WebGLRenderer
} from 'three'
import {seeded} from './kit'
import {clamp} from './places'
import {passages} from './petition'
import type {ModelViewer} from './practice'

// Original teaching props. Nothing here claims to reproduce a Han letter,
// building or measuring instrument.
function add(root:Group,geometry:BufferGeometry,material:Material,x:number,y:number,z:number){
  const item=new Mesh(geometry,material)
  item.position.set(x,y,z)
  root.add(item)
  return item
}
function block(root:Group,m:Material,x:number,y:number,z:number,a:number,b:number,c:number){
  return add(root,new BoxGeometry(a,b,c),m,x,y,z)
}
function finish(color:number,roughness=.76,metalness=0){
  return new MeshStandardMaterial({color,roughness,metalness})
}
function inscription(){
  const c=document.createElement('canvas'),w=812,h=482
  c.width=w*3;c.height=h
  const ctx=c.getContext('2d')!,rnd=seeded(2149)
  const serif='"Noto Serif CJK SC","Songti SC",serif'
  for(let i=0;i<3;i++){
    ctx.save();ctx.translate(i*w,0)
    ctx.fillStyle='#efdaaa';ctx.fillRect(0,0,w,h)
    for(let j=0;j<19000;j++){
      ctx.fillStyle=rnd()<.5?'#4d300316':'#fffffa3d'
      ctx.fillRect(rnd()*w,rnd()*h,rnd()*4,.5+rnd())
    }
    ctx.fillStyle='#78431a'
    ctx.fillRect(0,31,w,2);ctx.fillRect(0,h-34,w,2)
    ctx.fillRect(0,37,w,1);ctx.fillRect(0,h-40,w,1)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='600 45px '+serif
    ctx.fillStyle='#803326'
    for(const [j,s] of [...passages[i].label].entries())ctx.fillText(s,674,101+j*52)
    ctx.font='500 29px '+serif
    ctx.fillText('一二三'[i],674,364)
    ctx.fillStyle='#1f2b24'
    ctx.font='500 47px '+serif
    const body=passages[i].text.replace(/[，。]/g,'')
    const columns=Math.ceil(body.length/7)
    const dx=Math.min(114,492/columns)
    for(const [n,letter] of [...body].entries()){
      const x=365+dx*((columns-1)/2-Math.floor(n/7))
      ctx.fillText(letter,x,85+(n%7)*52)
    }
    ctx.strokeStyle='#933924';ctx.lineWidth=4;ctx.strokeRect(62,336,57,64)
    ctx.fillStyle='#933924';ctx.font='600 37px '+serif;ctx.fillText('录',91,366)
    ctx.restore()
  }
  const map=new CanvasTexture(c)
  map.colorSpace=SRGBColorSpace
  map.repeat.x=1/3
  return map
}
function writing(root:Group){
  const metal=finish(0xb67838,.34,.48),shaft=finish(0x513322),paper=finish(0xd1ac6c),silk=finish(0x184e4b,.64)
  const texture=inscription()
  const wide=3.07,height=1.826
  const sheet=new PlaneGeometry(wide,height,100,22)
  const points=sheet.getAttribute('position')
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i)
    points.setZ(i,.064*Math.cos(x*2.62)+.016*Math.cos(x*6.5+y*1.3)+.017*y*y+.08*Math.exp(12*(Math.abs(x)-wide/2)))
  }
  sheet.computeVertexNormals()
  const scroll=new MeshStandardMaterial({map:texture,side:DoubleSide,roughness:.99,color:0xf9f4e9})
  add(root,sheet,scroll,0,0,0)
  const rollers:Group[]=[]
  for(const d of [-1,1]){
    const side=new Group()
    root.add(side);side.position.set(d*wide/2,0,.07)
    rollers.push(side)
    const cylinder=(m:Material,r:number,h:number,y=0)=>add(side,new CylinderGeometry(r,r,h,40),m,0,y,0)
    cylinder(shaft,.073,2.255)
    cylinder(paper,.149,height+.008)
    for(const edge of [-1,1]){
      cylinder(silk,.151,.146,.842*edge)
      cylinder(metal,.156,.019,.792*edge)
      cylinder(metal,.157,.016,.9*edge)
      cylinder(shaft,.114,.106,.97*edge)
      cylinder(metal,.102,.035,1.024*edge)
      cylinder(metal,.086,.035,1.122*edge)
    }
    for(let k=0;k<7;k++){
      const marker=block(side,silk,0,0,0,.011,1.48,.0035)
      const angle=.26+k*.86
      marker.position.set(Math.sin(angle)*.149,0,Math.cos(angle)*.149)
      marker.rotation.y=angle
    }
    // Soft contact shadows are printed on a translucent strip inside each roller.
    const c=document.createElement('canvas')
    c.width=64;c.height=2
    const ctx=c.getContext('2d')!,gradient=ctx.createLinearGradient(0,0,64,0)
    gradient.addColorStop(0,'#38230d80');gradient.addColorStop(.56,'#38230d1e');gradient.addColorStop(1,'#38230d00')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,2)
    const shadow=new CanvasTexture(c)
    const shade=add(root,new PlaneGeometry(.28,height),new MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,side:DoubleSide}),d*1.27,0,.035)
    shade.rotation.z=d===1?Math.PI:0
  }
  return (pos:number)=>{
    texture.offset.x=clamp(pos/3,0,2/3)
    for(const roller of rollers)roller.rotation.y=pos*9.25
  }
}

function engraving(text:string){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=96
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#3f2819';ctx.fillRect(0,0,256,96)
  ctx.strokeStyle='#cb9950';ctx.lineWidth=4;ctx.strokeRect(4,4,248,88)
  ctx.font='600 58px "Noto Serif CJK SC","Songti SC",serif';ctx.textAlign='center';ctx.fillStyle='#f7d998'
  ctx.fillText(text,128,69)
  const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace
  return new MeshBasicMaterial({map})
}
function account(root:Group){
  const board=finish(0x662e1b),edge=finish(0xb47536,.37,.2),dark=finish(0x251e20)
  const jade=finish(0x356157),panel=finish(0x30413a),paper=finish(0xf4dcaa)
  const brass=finish(0xe1ac4e,.3,.54),wood=finish(0xac4a26),tile=finish(0x304b50)
  // The rocking beam carries two trays. The ten markers share the same
  // house shape, with two rows of five places on the right tray.
  const beam=new Group();root.add(beam)
  block(root,dark,0,-.844,0,2.044,.084,.89)
  block(root,edge,0,-.785,0,1.93,.045,.79)
  block(root,board,0,-.71,0,1.8,.123,.69)
  block(root,brass,0,-.62,0,.4,.08,.49)
  block(root,wood,0,-.266,0,.228,.65,.225)
  block(root,edge,0,-.02,0,.307,.23,.295)
  for(const d of [-1,1]){
    const knob=add(root,new CylinderGeometry(.121,.121,.12,24),brass,0,0,d*.177)
    knob.rotation.x=Math.PI/2
    block(root,board,d*.49,-.56,0,.114,.12,.14)
    block(root,wood,d*.286,-.445,0,.135,.582,.134).rotation.z=.865*d
  }
  block(beam,board,0,0,0,4.46,.116,.196)
  block(beam,edge,0,.069,0,4.5,.021,.212)
  block(beam,brass,0,-.078,0,4.5,.018,.156)
  const trays:Group[]=[]
  const markers:Group[]=[]
  for(const d of [-1,1]){
    const tray=new Group()
    beam.add(tray)
    tray.position.x=1.417*d
    trays.push(tray)
    block(tray,dark,0,.127,0,2.124,.16,1.27)
    block(tray,edge,0,.221,0,2.165,.061,1.298)
    block(tray,panel,0,.26,0,2.05,.044,1.19)
    add(tray,new PlaneGeometry(.72,.25),engraving(d<0?'百金':'十家'),0,.149,.653)
    for(const z of [-.54,.54])block(tray,edge,0,.296,z,2.04,.034,.03)
    for(const x of [-1,1])block(tray,edge,x,.296,0,.03,.034,1.102)
    if(d<0){
      // Miniature tiered plinth, an interpretation of the proposed terrace.
      for(let i=0;i<3;i++){
        block(tray,i%2?edge:paper,0,.339+i*.097,0,1.61-i*.203,.104,.984-i*.17)
      }
      block(tray,brass,0,.647,0,1.35,.063,.724)
      for(const x of [-.573,-.197,.197,.573]){
        for(const z of [-.32,.32])block(tray,wood,x,.772,z,.051,.244,.052)
      }
      for(const z of [-.32,.32])block(tray,brass,0,.902,z,1.31,.05,.055)
      for(const x of [-.59,.59])block(tray,brass,x,.902,0,.058,.05,.702)
      for(let i=0;i<4;i++)block(tray,paper,0,.338+i*.076,.572-.059*i,.388,.082,.12)
    }else for(let j=0;j<10;j++){
      const x=(j%5-2)*.381,z=j<5?-.271:.271
      block(tray,j%2?jade:dark,x,.29,z,.346,.012,.415)
      const home=new Group()
      tray.add(home)
      home.position.set(x,.297,z);markers.push(home)
      block(home,wood,0,.05,0,.302,.101,.347)
      block(home,paper,0,.168,0,.261,.17,.323)
      block(home,board,0,.155,.166,.067,.155,.02)
      for(const sign of [-1,1]){
        const roof=block(home,tile,.079*sign,.293,0,.222,.043,.373)
        roof.rotation.z=-sign*.532
        block(home,brass,.106*sign,.145,.164,.027,.058,.019)
      }
      block(home,jade,0,.361,0,.044,.027,.391)
    }
  }
  return (count:number)=>{
    const angle=(10-count)*.0139
    beam.rotation.z=angle
    for(const tray of trays)tray.rotation.z=-angle
    markers.forEach((m,i)=>{
      const shown=clamp(count-i,0,1)
      m.visible=shown>.001
      m.scale.setScalar(.4+.6*shown)
      m.position.y=.297+.78*(1-shown)
    })
  }
}

export function diorama(canvas:HTMLCanvasElement,type:'scroll'|'account',signal:AbortSignal,broken:()=>void):ModelViewer{
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!gl)throw Error('No 3-D object view')
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  const scene=new Scene(),group=new Group(),camera=new PerspectiveCamera(30,1,.1,50)
  const roll=type==='scroll'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let raf=0,paused=false,dead=false,prior=0
  let yaw=roll?-.127:.118,pitch=roll?-.101:.448,setpoint=0,position=0
  function dispose(){
    if(dead)return
    dead=true
    cancelAnimationFrame(raf)
    const mats=new Set<Material>()
    scene.traverse(node=>{
      if(node instanceof Mesh){
        node.geometry.dispose();mats.add(node.material)
      }
    })
    for(const m of mats){
      if('map' in m&&m.map instanceof Texture)m.map.dispose()
      m.dispose()
    }
    scene.clear();renderer.dispose()
    if(!gl!.isContextLost())renderer.forceContextLoss()
  }
  function lost(){
    if(dead)return
    dispose()
    if(!signal.aborted)broken()
  }
  try{
    renderer.toneMapping=ACESFilmicToneMapping
    renderer.toneMappingExposure=1.17
    renderer.debug.onShaderError=()=>{throw Error('Model shader failed')}
    scene.add(group)
    const sun=new DirectionalLight(0xffe1a7,3.1)
    const rim=new DirectionalLight(0x9fc7ff,2.12)
    const blush=new DirectionalLight(0xffbd67,3.6)
    sun.position.set(-3,5,4.1)
    rim.position.set(4,2.5,1.5)
    blush.position.set(-2,1,-4.5)
    scene.add(sun,rim,blush,new HemisphereLight(0xfff3db,0xb2936e,1.34))
    const pose=roll?writing(group):account(group)
    const refresh=()=>{if(!dead&&!paused&&!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
    let w=0,h=0
    function paint(){
      const width=canvas.clientWidth||1,height=canvas.clientHeight||1
      if(w!==width||h!==height){
        w=width;h=height
        const dpr=Math.min(2,devicePixelRatio||1,880/Math.max(w,h))
        renderer.setSize(Math.max(1,Math.round(w*dpr)),Math.max(1,Math.round(h*dpr)),false)
        camera.aspect=w/h
        camera.updateProjectionMatrix()
      }
      pose(position)
      group.rotation.set(pitch,yaw,0,'YXZ')
      camera.position.set(0,0,Math.max((roll?4.81:5.26),(roll?7.39:10.59)/camera.aspect))
      renderer.render(scene,camera)
    }
    function draw(ms:number){
      raf=0
      if(dead||paused||document.hidden)return
      const dt=prior?Math.min(.109,(ms-prior)*.001):.02
      prior=ms
      position+=Math.sign(setpoint-position)*Math.min(Math.abs(setpoint-position),dt*(roll?4.8:14))
      if(reduced.matches||Math.abs(setpoint-position)<.001)position=setpoint
      try{paint()}catch{lost();return}
      if(setpoint!==position)refresh()
      else prior=0
    }
    canvas.addEventListener('webglcontextlost',lost,{signal})
    signal.addEventListener('abort',dispose,{once:true})
    window.addEventListener('resize',refresh,{signal})
    document.addEventListener('visibilitychange',refresh,{signal})
    paint()
    return {
      dispose,phase(n){setpoint=clamp(n,0,roll?2:10);refresh()},act(){refresh()},
      aim(x,y){
        yaw=clamp(yaw+x,roll?-.72:-1.18,roll?.72:1.18)
        pitch=clamp(pitch+y,roll?-.5:.06,roll?.5:.84)
        refresh()
      },
      pause(value){
        paused=value
        if(value){cancelAnimationFrame(raf);raf=prior=0}
        else refresh()
      }
    }
  }catch(e){dispose();throw e}
}
