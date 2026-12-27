import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Vector3,type Material} from 'three'
import {Kit,glaze,robe,tint,wood,stone} from './kit'
import {TAU,bank} from './places'
import {at,type Placement,type Rail} from './rice-place'

// A temporary table beside the existing basket. The screen's horizontal
// runs along the bank. It does not alter the river's collision map.
const tea=0x795639,edge=0x43271d,grain=0xf9eaca
function board(k:Kit){
  for(const side of [-1,1]){
    for(const z of [-.225,.225]){
      const x=.61*side
      k.box(x,-.191,z,.071,.278,.069,tea,wood)
      k.box(x,-.303,z,.078,.039,.076,edge,wood)
    }
    k.box(.61*side,-.197,0,.049,.034,.482,tea,wood)
    k.box(0,-.083,.236*side,1.30,.055,.039,edge,wood)
    k.box(0,-.06,.25*side,1.34,.023,.028,tea,wood)
  }
  k.box(0,-.032,0,1.508,.044,.671,edge,wood)
  k.box(0,-.021,0,1.517,.012,.679,0xbf8950,wood)
  k.box(0,-.012,0,1.51,.012,.673,0x642d20,wood)
  for(let i=0;i<41;i++){
    const x=(i-20)*.035
    k.slab(x,-.004,0,.0346,.633,tint(0xcb9054,.86+.23*k.random()),wood)
  }
  for(const side of [-1,1]){
    k.slab(0,-.003,.294*side,1.444,.016,0x793929,robe)
    k.slab(0,-.002,.279*side,1.444,.007,0xe5bc72,robe)
    k.slab(.706*side,-.002,0,.024,.639,0xe5bc72,robe)
  }
  // An indigo runner. The two short ends are selvages with a row
  // of small lozenges. Its length gives the visitor a spatial choice.
  k.slab(0,-.001,0,1.505,.392,0x274744,robe)
  for(const side of [-1,1]){
    k.slab(0,.0001,.18*side,1.504,.006,0xdbba78,robe)
    k.slab(0,.0001,.16*side,1.504,.014,0x5f897e,robe)
    const x=.697*side
    k.quad([.755*side,-.001,-.195],[.755*side,-.001,.195],[.761*side,-.139,.19],[.761*side,-.139,-.193],0x305e58,robe)
    for(let i=-3;i<=3;i++){
      const z=i*.043
      k.quad([x-.012,.001,z],[x,.001,z+.017],[x+.012,.001,z],[x,.001,z-.017],0xe1bb6d,robe)
    }
  }
}
function basin(k:Kit,full:boolean){
  const glazeBody=full?0xa2c7a8:0x844736,inside=full?0xe6e5bc:0xeec78d
  const trim=full?0x174947:0x642c25
  // Painted contact shade under the raised foot.
  k.lathe(0,0,0,[[.002,.123],[.0024,.093],[.0025,0]],0x1c312d,robe,32,.91)
  k.turned([[.0026,.061],[.014,.063],[.019,.072]],0x935b38,stone,32)
  k.turned([[.016,.063],[.024,.083],[.043,.109],[.072,.13],[.108,.143],[.122,.145]],glazeBody,glaze,40)
  k.turned([[.088,.137],[.098,.141]],trim,glaze,40)
  k.turned([[.099,.141],[.104,.143]],0xe3b361,glaze,40)
  k.turned([[.118,.145],[.124,.146],[.128,.143],[.126,.136],[.119,.135]],trim,glaze,40)
  k.turned([[.12,.136],[.101,.132],[.061,.115],[.045,.091],[.036,.065],[.036,0]],inside,glaze,40)
  if(!full){
    k.turned([[.04,.066],[.04,.058]],trim,glaze,32)
    for(let i=0;i<6;i++)k.at(0,0,0,i*TAU/6,()=>k.ball(.027,.039,0,.016,.002,.007,0xbc7141,glaze,8,3))
    return
  }
  k.ball(0,.103,0,.133,.052,.133,grain,stone,28,8)
  // Keep a continuous mound under the irregular individual grains.
  for(let i=0;i<105;i++){
    const r=Math.sqrt(k.random())*.118,a=i*2.39996
    const h=.103+.053*Math.sqrt(1-(r/.133)**2)
    k.at(r*Math.cos(a),h,r*Math.sin(a),TAU*k.random(),()=>k.ball(0,0,0,.011,.0068,.0064,tint(grain,.915+.18*k.random()),stone,6,3))
  }
}
function chopsticks(k:Kit,colour:number){
  for(const sign of [-1,1]){
    const x=sign*.017
    k.bar([-.153,.011,x*.62],[.153,.011,x],.005,colour,wood,9,.0095)
    for(const off of [.1,.113])k.bar([off,.011,x],[off+.006,.011,x],.011,0xe3bc69,wood,9)
  }
}
function lidded(k:Kit){
  k.turned([[.124,.145],[.131,.153],[.143,.152],[.159,.133],[.171,.092],[.178,.05],[.178,0]],0xd39b5c,wood,40)
  k.turned([[.133,.154],[.142,.154]],0x783819,wood,40)
  k.turned([[.178,.035],[.188,.025],[.199,.031],[.211,.028],[.214,0]],0x893d21,wood,24)
  for(let i=0;i<12;i++)k.at(0,0,0,i*TAU/12,()=>k.bar([.034,.178,0],[.133,.16,0],.002,0x9b5d34,wood,5))
}

// Soft contact in the unbaked study. The ribbon and the shadow share
// one transparent material. On a static table neither needs a clock.
function tableLight(table:Group){
  const mat=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,transparent:true,depthWrite:false})
  mat.forceSinglePass=true
  let p:number[]=[],col:number[]=[],idx:number[]=[]
  const sheet=(rows:number,cols:number,light:boolean,point:(i:number,j:number)=>[number,number,number,number])=>{
    const start=p.length/3
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const [x,y,z,alpha]=point(i,j)
      p.push(x,y,z)
      if(light)col.push(1,.914,.777,alpha)
      else col.push(.006,.004,.002,alpha)
      if(!i||!j)continue
      const d=start+(cols+1)*i+j
      idx.push(d-cols-2,d-cols-1,d,d,d-1,d-cols-2)
    }
  }
  function gather(){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(p,3))
    g.setAttribute('color',new Float32BufferAttribute(col,4));g.setIndex(idx)
    const m=new Mesh(g,mat)
    table.add(m);p=[];col=[];idx=[]
    return m
  }
  sheet(19,32,false,(i,j)=>{
    const x=-.965+j*.06,z=-.47+i*.052
    const edge=Math.hypot(Math.max(0,Math.abs(x)-.59),Math.max(0,Math.abs(z)-.21))
    const feet=Math.exp(-385*((Math.abs(x)-.61)**2+(Math.abs(z)-.225)**2))
    return [x,-.313,z,.39*Math.max(0,1-edge/.249)+feet*.35]
  })
  gather()
  for(let r=-1;r<=1;r++)sheet(17,4,true,(i,j)=>{
    const t=i/17,w=.011+.027*t
    const x=r*.051-.037*t+.021*Math.cos(7.23*t+3*r)+w*(j-2)*.65
    const alpha=.171*(1-Math.abs(j-2)*.5)*Math.sin(t*Math.PI)*(1-t)
    return [x,.148+.329*t,-.036+.037*r+.025*Math.sin(r*2+t*5),alpha]
  })
  return {steam:gather(),dispose:()=>mat.dispose()}
}

export function setOut(material:Material){
  const camera=new PerspectiveCamera(47,1,.036,144)
  const table=new Group()
  table.name='riverside-guest'
  table.position.set(5.743,bank+.328,6.15)
  table.rotation.y=Math.PI/2
  const make=(draw:(k:Kit)=>void)=>{
    const k=new Kit(material,732)
    draw(k);k.finish()
    table.add(k.group)
    return k.group
  }
  make(k=>{
    board(k)
    k.at(-.551,0,0,0,()=>basin(k,false))
  })
  const lightFall=tableLight(table)
  const bowl=make(k=>basin(k,true))
  bowl.name='hot-rice'
  const lid=make(lidded)
  const dark=make(k=>chopsticks(k,0x592419))
  const light=make(k=>chopsticks(k,0x9d542b))
  const rail:Rail={left:0,top:0,right:0}
  const station=(u:number)=>table.localToWorld(new Vector3(at(u),.107,0)).project(camera)
  function aim(width:number,height:number,above:number,below:number){
    camera.clearViewOffset()
    camera.aspect=width/height
    camera.position.copy(table.position).add(new Vector3(1.337,1.48,0))
    camera.lookAt(table.position)
    camera.updateMatrixWorld()
    const half=Math.tan(camera.fov*Math.PI/360)
    const space=Math.max(.32*height,height-above-below)
    const scale=Math.min(width/1.79,space/1.061,height/1.086)
    camera.zoom=scale*2*1.993*half/height
    camera.setViewOffset(width,height,0,(below-above)*.5,width,height)
    const left=station(0),right=station(1)
    rail.left=width*(left.x+1)*.5
    rail.top=height*(1-left.y)*.5
    rail.right=width*(right.x+1)*.5
    return rail
  }
  function place({u,rest}:Placement){
    const x=at(u)
    lightFall.steam.visible=rest!=='apart'
    lightFall.steam.position.x=bowl.position.x=x
    lid.position.x=x;lid.visible=rest==='apart'
    dark.visible=rest==='beside'||rest==='between'
    dark.position.set(-.491,0,.232)
    dark.rotation.y=-.11
    light.visible=rest==='between'
    light.position.set(Math.max(.139,x+.052),0,.234)
    light.rotation.y=Math.PI+.108
  }
  function dispose(){
    table.removeFromParent()
    table.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()})
    lightFall.dispose();table.clear()
  }
  return {camera,table,aim,place,dispose}
}
