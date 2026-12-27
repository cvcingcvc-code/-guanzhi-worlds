import {Raycaster,Vector2,Vector3,type PerspectiveCamera,BoxGeometry,CanvasTexture,CylinderGeometry,DoubleSide,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace,type Material} from 'three'
import {propView} from './prop-view'
import {seeded} from './kit'
import type {Site} from './family'
import {clamp} from './places'

export type Arrangement={lid:number;gift:number;order:number[];look:number;paired:boolean}
const mark=['雨','梅','舟']
const ink=['#253e50','#325349','#783c32']
const gold=0xcaa059
const finish=(color:number|string,metalness=0)=>new MeshStandardMaterial({color,metalness,roughness:metalness?.37:.79})
function group(root:Group,x=0,y=0,z=0){
  const set=new Group()
  set.position.set(x,y,z)
  root.add(set)
  return set
}
function box(root:Group,m:Material,w:number,h:number,d:number,x=0,y=0,z=0){
  const mesh=new Mesh(new BoxGeometry(w,h,d),m)
  root.add(mesh)
  mesh.position.set(x,y,z)
  return mesh
}
function knob(root:Group,m:Material,r:number,h:number,x:number,y:number,z:number){
  const mesh=new Mesh(new CylinderGeometry(r,r,h,20),m)
  mesh.position.set(x,y,z)
  root.add(mesh)
  return mesh
}
/** Created for the exercise. No facsimiles or third-party textures. */
function card(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  // Drawn once, then uploaded as a texture. No on-screen 2D animation.
  const ctx=c.getContext('2d',{willReadFrequently:true})!
  paint(ctx)
  const map=new CanvasTexture(c)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return new MeshStandardMaterial({map,side:DoubleSide,roughness:.88})
}
function plane(root:Group,m:Material,w:number,h:number,x:number,y:number,z:number,up=true){
  const sheet=new Mesh(new PlaneGeometry(w,h),m)
  sheet.position.set(x,y,z);sheet.rotation.x=(up?-1:1)*Math.PI/2
  root.add(sheet)
  return sheet
}
function ground(root:Group,x:number,y:number,z:number,w:number,d:number){
  const {map}=card(128,128,c=>{
    const rad=c.createRadialGradient(64,64,0,64,64,64)
    rad.addColorStop(0,'#100700bb');rad.addColorStop(.71,'#0b090650');rad.addColorStop(1,'#0a100900')
    c.fillStyle=rad;c.fillRect(0,0,128,128)
  })
  return plane(root,new MeshBasicMaterial({map,transparent:true,depthWrite:false}),w,d,x,y,z)
}
function wood(){
  return card(1024,512,c=>{
    const r=seeded(65)
    c.fillStyle='#783e20';c.fillRect(0,0,1024,512)
    for(let i=0;i<720;i++){
      const y=r()*512
      c.strokeStyle=r()>.5?'#bd7b4822':'#33180a25'
      c.lineWidth=.4+r()*2
      c.beginPath();c.moveTo(0,y)
      c.bezierCurveTo(260,y+r()*39-20,655,y+r()*32-16,1024,y)
      c.stroke()
    }
  })
}
function cover(i:number,paper=false){
  return card(378,540,c=>{
    const r=seeded(175+i)
    c.fillStyle=paper?'#f6e4b7':ink[i];c.fillRect(0,0,378,540)
    for(let n=0;n<8000;n++){
      c.fillStyle=r()>.5?'#8c61211f':'#fff4da15'
      c.fillRect(r()*378,r()*540,.5+r()*6,1.6)
    }
    const line=paper?'#886340':'#dbbb7d'
    c.strokeStyle=line;c.lineWidth=3
    c.strokeRect(52,22,301,493);c.strokeRect(62,31,281,475)
    c.textAlign='center';c.textBaseline='middle'
    if(!paper){
      c.fillStyle='#ffebbc';c.fillRect(85,56,117,249)
      c.strokeStyle='#734831';c.strokeRect(91,62,105,237)
      c.fillStyle='#192e31';c.font='600 77px "Noto Serif CJK SC",serif'
      c.fillText(mark[i],144,144);c.fillText('册',144,231)
    }else{
      c.fillStyle='#152021';c.font='800 95px "Noto Serif CJK SC",serif'
      c.fillText('一二三'[i],202,101);c.fillText('年',202,211)
      c.strokeStyle='#9e3830';c.strokeRect(146,300,118,118)
      c.fillStyle='#a23e30';c.fillText(mark[i],205,366)
    }
    c.fillStyle='#b14d33';c.fillRect(255,412,58,58)
    c.strokeStyle='#ffa987';c.strokeRect(263,419,42,44)
    c.fillStyle='#fff0bf';c.font='26px "Noto Serif CJK SC",serif';c.fillText('习',285,442)
  })
}
function volume(root:Group,i:number,leaf=false){
  const set=group(root)
  const pages=finish(0xeed496),cloth=finish(leaf?0xf1d79d:ink[i])
  const thick=leaf?.04:.142
  box(set,pages,.728,thick,1.058)
  if(!leaf){
    box(set,cloth,.754,.024,1.09,0,-.08)
    box(set,cloth,.754,.024,1.09,0,.08)
    const binding=finish(0xe9ce91)
    box(set,binding,.01,.012,.87,-.298,.109)
    for(const z of [-.431,-.161,.161,.431]){
      box(set,binding,.09,.013,.013,-.339,.108,z)
      box(set,binding,.013,.203,.013,-.381,0,z)
      knob(set,binding,.016,.013,-.298,.11,z)
    }
    const shadow=finish(0xbfa170)
    for(let j=0;j<4;j++)box(set,shadow,.73,.006,.009,0,-.055+j*.032,.529)
  }
  const binding=cover(i,leaf)
  const surface=leaf?new MeshBasicMaterial({map:binding.map,side:DoubleSide,toneMapped:false}):binding
  if(leaf)binding.dispose()
  plane(set,surface,.754,1.09,0,leaf?.023:.095,0)
  return set
}

function chest(root:Group,state:Arrangement){
  const veneer=wood(),dark=finish(0x412015),brass=finish(gold,.62)
  const base=group(root,0,-.384)
  box(base,dark,2.91,.088,1.57)
  ground(base,0,-.094,0,4.44,2.52)
  box(base,veneer,2.83,.07,1.52,0,.078)
  for(const d of [-1,1]){
    box(base,veneer,2.84,.256,.073,0,.22,d*.716)
    box(base,veneer,.061,.256,1.38,d*1.385,.22)
    for(const j of [-1,1]){
      box(base,brass,.14,.23,.026,d*1.315,.2,j*.757)
      box(base,brass,.026,.23,.14,d*1.422,.2,j*.674)
      box(base,dark,.19,.069,.183,d*1.204,-.066,j*.565)
    }
  }
  const hinge=group(base,0,.36,-.75)
  box(hinge,veneer,2.862,.122,1.513,0,.073,.75)
  const fabric=finish(0x2c564c)
  box(hinge,fabric,2.475,.013,1.227,0,.137,.75)
  box(hinge,dark,2.62,.012,1.331,0,.001,.75)
  for(const d of [-1,1]){
    box(hinge,brass,.022,.159,1.52,d*1.264,.074,.75)
    box(hinge,brass,.13,.058,1.535,d*1.31,.108,.75)
    box(hinge,brass,2.49,.015,.02,0,.145,.75+d*.624)
    box(hinge,brass,2.43,.02,.014,0,-.015,.75+d*.572)
  }
  const title=card(638,208,c=>{
    c.fillStyle='#ead2a1';c.fillRect(0,0,638,208)
    c.strokeStyle='#8a5329';c.lineWidth=5;c.strokeRect(14,14,610,180)
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#33261b';c.font='600 100px "Noto Serif CJK SC",serif'
    c.fillText('家 藏 三 册',319,110)
  })
  plane(hinge,title,1.48,.477,0,.151,.75)
  plane(hinge,title,1.23,.39,0,-.019,.98,false)
  box(hinge,brass,.31,.17,.033,0,.062,1.526)
  box(base,brass,.276,.194,.039,0,.237,.769)
  const lock=knob(base,dark,.062,.1,0,.227,.796)
  lock.rotation.x=Math.PI*.5
  const books=[0,1,2].map(i=>volume(base,i))
  const strip=box(base,finish(0x9e3520),2.56,.012,.09,0,.368,.096)
  const nameplate=box(base,brass,.398,.02,.175,0,.377,.096)
  return (v:number)=>{
    const opened=clamp(v,0,1)
    hinge.rotation.x=-opened*1.93
    strip.visible=nameplate.visible=opened>.86&&state.gift===0
    for(const [i,item] of books.entries()){
      const separate=state.gift===1,shared=state.gift===2,fan=separate?1.09:shared?.94:.852
      item.position.set((i-1)*fan,.219+(separate?.332:shared?.24:0),separate&&i!==1?.28:0)
      item.rotation.y=(1-i)*(separate?.25:shared?.12:0)
    }
  }
}

function desks(root:Group){
  const table=group(root,0,-.197)
  const veneer=wood()
  box(table,veneer,3.42,.097,1.82)
  ground(table,0,-.07,.019,4.27,2.51)
  const dark=finish(0x3e1912),brass=finish(gold,.73)
  box(table,dark,3.3,.09,1.71,0,-.072)
  for(const j of [-1,1]){
    box(table,brass,3.306,.009,.018,0,.05,j*.854)
    box(table,brass,.018,.009,1.722,1.649*j,.05)
  }
  return table
}
function tag(c:CanvasRenderingContext2D,txt:string,x:number,y:number,size:number,color:string){
  c.font='600 '+size+'px "Noto Serif CJK SC",serif';c.fillStyle=color
  c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,y)
}
function correspondence(root:Group,state:Arrangement,gap:number){
  const desk=desks(root),paper=finish(0xe8cda3),areas:Group[]=[],motion:number[]=[]
  function heading(s:string){
    return card(230,426,c=>{
      c.fillStyle='#284337';c.fillRect(0,0,230,426)
      c.strokeStyle='#e6c891';c.lineWidth=6;c.strokeRect(15,15,200,396)
      tag(c,s[0],115,150,99,'#ffecc2')
      tag(c,s[1],115,275,99,'#ffecc2')
    })
  }
  for(let i=0;i<2;i++){
    const x=i?.795:-.795
    box(desk,paper,1.505,.023,1.371,x,.061,0)
    plane(desk,heading(i?'来目':'家藏'),.41,.78,x-.47,.082,0)
    for(let j=0;j<3;j++){
      const item=group(desk,x+.228,.101,.432*(j-1)),empty=i===1&&j===gap
      const m=card(328,145,c=>{
        c.fillStyle=empty?'#c6a671':ink[j];c.fillRect(0,0,328,145)
        c.strokeStyle=empty?'#6b4a28':'#edce8f';c.lineWidth=4;c.strokeRect(10,10,308,125)
        tag(c,empty?'？':mark[j]+' 册',164,78,93,empty?'#382b21':'#ffefca')
      })
      const face=group(item)
      box(face,paper,.782,.025,.354)
      plane(face,m,.79,.36,0,.013,0)
      if(!i){face.userData.which=j;areas.push(face);motion.push(0)}
    }
  }
  const seal=group(desk,1.46,.178,.696)
  knob(seal,finish(0xa7381b),.117,.094,0,.004,0)
  knob(seal,finish(gold,.55),.071,.072,0,.075,0)
  const enclosure=volume(desk,gap)
  enclosure.scale.setScalar(.51)
  enclosure.position.set(.329,.239,.018)
  enclosure.rotation.y=-.086
  const cord=box(desk,finish(0x9a332a),.07,.021,1.47,.4,.183)
  return (v:number,dt:number)=>{
    let pending=false
    areas.forEach((item,i)=>{
      const aim=state.paired&&gap===i?1:state.look===i?.137:0
      const a=motion[i]=!dt?aim:motion[i]+clamp(aim-motion[i],-dt*1.87,dt*1.87)
      item.position.set(a*1.59,.05+a*.025+Math.sin(Math.PI*a)*.42,0)
      item.rotation.y=Math.sin(Math.PI*a)*.13
      if(aim!==a)pending=true
    })
    seal.visible=state.gift===0
    enclosure.visible=state.gift===1
    cord.visible=state.gift===2
    desk.rotation.y=-.056*(1-v)
    return pending
  }
}
function sequence(root:Group,state:Arrangement){
  const desk=desks(root)
  const slots:number[]=[]
  const pieces=[0,1,2].map(i=>{
    slots[i]=state.order.indexOf(i)
    const p=volume(desk,i,true)
    p.scale.setScalar(1.27)
    p.userData.which=i
    return p
  })
  const varnish=finish(0x322016)
  for(let i=-1;i<=1;i++)box(desk,varnish,.998,.037,1.43,i*1.052,.062)
  const seal=group(desk)
  const labels=['撰 者','来 处','索 引'].map(words=>card(300,122,c=>{
    c.fillStyle='#8b3022';c.fillRect(0,0,300,122)
    c.strokeStyle='#efcd8e';c.lineWidth=4;c.strokeRect(8,8,284,106)
    tag(c,words,150,68,82,'#fff2d9')
  }))
  const marks=labels.map(label=>plane(seal,label,.667,.285,0,0,.528))
  return (_:number,dt:number)=>{
    let pending=false
    for(const [i,p] of pieces.entries()){
      const target=state.order.indexOf(i)
      const old=slots[i]
      slots[i]=dt?old+clamp(target-old,-dt*3.77,dt*3.77):target
      const dx=slots[i]-target
      const lift=state.look===target?.144:0
      p.position.set((slots[i]-1)*1.052,.116+lift+(Math.abs(dx)>.01?(dx>0?.26:.069):0),0)
      p.rotation.y=state.look===target?-.075:0
      if(slots[i]!==target)pending=true
    }
    marks.forEach((m,i)=>m.visible=i===state.gift)
    seal.visible=state.gift>=0
    seal.position.set((state.gift-1)*1.052,.159,0)
    return pending
  }
}
export function familyModel(canvas:HTMLCanvasElement,signal:AbortSignal,broken:()=>void,id:Site,state:Arrangement,gap:number){
  const box=id==='tea'
  const ray=new Raycaster()
  let camera:PerspectiveCamera,world:Group
  const motion=propView(canvas,signal,broken,{
    register(object,eye){camera=eye;world=object},
    followBounds:true,yaw:box?.14:-.043,pitch:box?.72:id==='letter'?1.36:1.09,turn:.92,low:box?.23:.43,high:1.43,width:7.12,height:box?4.71:4.24,max:1,speed:1.57,
    pose:root=>box?chest(root,state):id==='letter'?correspondence(root,state,gap):sequence(root,state)
  })
  return {...motion,
    hit(x:number,y:number){
      const r=canvas.getBoundingClientRect()
      ray.setFromCamera(new Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera)
      const number=(n:number)=>id==='terrace'?state.order.indexOf(n):n
      for(const {object} of ray.intersectObject(world)){
        let visible=true,token:number|undefined
        for(let p=object;p;p=p.parent!){
          if(!p.visible){visible=false;break}
          if(typeof p.userData.which==='number')token=p.userData.which
        }
        if(!visible)continue
        if(token!==undefined)return number(token)
        if(object instanceof Mesh&&!object.material.transparent)break
      }
      // Perspective leaves thin gaps between the paper slips. Accept a
      // near miss within a fingertip of the nearest visible label centre.
      let near:number|undefined,dist=22
      const pt=new Vector3()
      world.traverseVisible(p=>{
        const n=p.userData.which
        if(typeof n!=='number')return
        pt.set(0,id==='terrace'?.023:.013,0).applyMatrix4(p.matrixWorld).project(camera)
        if(Math.abs(pt.z)>1)return
        const error=Math.hypot(x-r.left-(pt.x+1)*r.width*.5,y-r.top-(1-pt.y)*r.height*.5)
        if(error<dist){dist=error;near=number(n)}
      })
      return near
    }}
}
