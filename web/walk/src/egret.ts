import {Group,type Material,type PerspectiveCamera,Vector3,CatmullRomCurve3,type Mesh} from 'three'
import {complexion,robe,tint,type Kit,type V} from './kit'
import {puppet} from './puppet'
import {Egret,type BirdPose} from './egret-path'
import {clamp,TAU,type Point} from './places'

const snow=0xe2e5df,pearl=0xc7d2d3,slate=0x2a3538,gold=0xc99a3c
// Reserved vertex paint. White plumage picks up cool light above the canal.
const white=254
// A tapered, shallow V along the rachis. The two vanes meet at a raised rib.
function plume(k:Kit,root:V,tip:V,span:V,shade:number){
  const [x,y,z]=root,[u,v,w]=tip
  const p=(t:number,s:number,h:number):V=>[x+(u-x)*t+span[0]*s,y+(v-y)*t+span[1]*s+h,z+(w-z)*t+span[2]*s]
  const l=p(.53,-1,0),mid=p(.55,0,.006),r=p(.53,1,0)
  k.quad(root,l,p(.876,-.54,-.008),mid,shade,white)
  k.tri(p(.876,-.54,-.008),tip,mid,shade,white)
  k.quad(root,mid,p(.876,.54,-.008),r,tint(shade,.947),white)
  k.tri(p(.876,.54,-.008),mid,tip,tint(shade,.932),white)
}

// Sweep one continuous skin through the four cervical joints. Keep the
// transverse axis close to local X, including when the bird looks down.
function throat(joints:Group[],sides:number,levels:number){
  const points=joints.map(()=>new Vector3()),line=new CatmullRomCurve3(points,false,'catmullrom',.475)
  const wide=new Vector3(),deep=new Vector3(),v=new Vector3(),u=new Vector3(),n=new Vector3()
  const normal=new Vector3(),cross=new Vector3(1,0,0)
  const rings=Array.from({length:sides},(_,i)=>({s:Math.sin(TAU*i/sides),c:-Math.cos(TAU*i/sides)}))
  return (m:Mesh)=>{
    const {position,normal:direction}=m.geometry.attributes
    joints.forEach((joint,i)=>points[i].setFromMatrixPosition(joint.matrixWorld))
    for(let i=0;i<levels;i++){
      const t=i/(levels-1)
      line.getPoint(t,v)
      line.getPoint(Math.min(1,t+.005),n)
      line.getPoint(Math.max(0,t-.005),u)
      n.sub(u).normalize()
      deep.crossVectors(cross,n).normalize()
      wide.crossVectors(n,deep)
      const r=.025+.044*(1-t)**3+.006*Math.exp(-((t-.31)**2)/.013)+.006*t**6
      for(let j=0;j<sides;j++){
        normal.copy(wide).multiplyScalar(rings[j].s).addScaledVector(deep,rings[j].c)
        u.copy(v).addScaledVector(normal,r)
        const q=i*sides+j
        position.setXYZ(q,u.x,u.y,u.z)
        normal.addScaledVector(n,.23*(1-t)**2-.052*t).normalize()
        direction.setXYZ(q,normal.x,normal.y,normal.z)
      }
    }
  }
}
export function heron(material:Material,near:boolean){
  const {rig,joint,bind}=puppet(material)
  const n=near?16:8,levels=near?19:10
  // The continuous neck occupies the first ring range of the same puppet.
  joint(rig,[0,0,0],k=>k.rings(n,levels,white,(j,i)=>{
    const theta=i*TAU/n
    return [[.03*Math.sin(theta),.017*j,-.03*Math.cos(theta)],tint(snow,.854+.146*j/(levels-1))]
  }))
  const body=joint(rig,[0,0,0],k=>{
    const sections=[
      [-.209,.052,.009,.012],[-.199,.052,.041,.041],[-.171,.047,.066,.076],
      [-.131,.044,.077,.095],[-.092,.04,.082,.102],[-.03,.035,.085,.099],
      [.047,.034,.081,.085],[.104,.038,.069,.069],[.156,.043,.052,.043],
      [.207,.036,.03,.019],[.221,.032,.004,.004]
    ]
    k.rings(n,sections.length,white,(j,i)=>{
      const [z,y,x,h]=sections[j],a=TAU*i/n
      return [[x*Math.sin(a),y+h*Math.cos(a),z],tint(pearl,1+.067*Math.cos(a))]
    })
    for(let i=-2;i<=2;i++){
      plume(k,[i*.019,.069,.04],[i*.024,.012,.243-.008*Math.abs(i)],[.031,0,0],i%2===0?pearl:0xcbd7da)
    }
  })
  const breast=joint(body,[0,.073,-.109])
  const crook=joint(breast,[0,.122,0])
  const nape=joint(crook,[0,.124,0])
  const head=joint(nape,[0,.091,0],k=>{
    const skull=[
      [-.083,.003,.005,.006],[-.069,.005,.018,.019],[-.05,.007,.034,.032],[-.026,.009,.039,.04],
      [.003,.009,.04,.042],[.027,.007,.032,.032],[.047,.005,.019,.023],[.06,0,.004,.004]]
    k.rings(n,skull.length,white,(j,i)=>{
      const [z,y,r,h]=skull[j],a=TAU*i/n
      return [[r*Math.sin(a),y+h*Math.cos(a),z],snow]
    })
    k.bar([0,.002,-.046],[0,-.017,-.182],.017,slate,robe,near?8:4,.0016)
    if(!near)return
    k.bar([0,-.004,-.062],[0,-.017,-.169],.0078,0x686446,complexion,6,.002)
    for(const s of [1,-1]){
      k.bar([s*.03,.009,-.029],[s*.009,.009,-.086],.009,0xac974e,complexion,7,.003)
      k.ball(s*.035,.011,-.029,.0064,.008,.008,0xe8be5c,complexion,10,5)
      k.ball(s*.038,.012,-.031,.0046,.0054,.0054,0x151c21,robe,8,5)
      k.ball(s*.042,.014,-.033,.0016,.0015,.0016,snow,white,6,3)
      let root:V=[s*.004,.028,.015]
      for(let i=1;i<=5;i++){
        const t=i/5
        const tip:V=[s*(.004+.018*t),.028+t*.014-.073*t*t,.015+t*(.134+.017*s)]
        k.bar(root,tip,.0042-.0036*(t-.2),snow,white,5,.0042-.0036*t)
        root=tip
      }
    }
  })
  const leg=(s:number)=>{
    const size=.14
    function bone(parent:Group,p:V,r:number,rr:number){
      return joint(parent,p,k=>{
        k.bar([0,0,0],[0,-size,0],r,slate,robe,near?7:4,rr)
        k.ball(0,-size,0,rr*1.28,rr*1.47,rr*1.28,slate,robe,near?6:4,3)
      })
    }
    const shin=bone(rig,[s*.03,0,.016],.0095,.0069),ankle=bone(shin,[0,-size,0],.007,.0049)
    const toes=joint(ankle,[0,-size,0],k=>{
      if(near)k.ball(0,.0004,-.002,.0078,.0049,.0085,gold,complexion,6,3)
      k.bar([0,0,0],[0,-.003,.036],.0043,0x806437,robe,5,.0015)
      for(const b of [-1,0,1]){
        const x=.02*b,z=b?-.043:-.063
        k.bar([0,0,0],[x,-.003,z],.0049,gold,complexion,5,.0025)
        if(near)k.bar([x,-.003,z],[x+.001,-.009,z-.005],.0024,slate,robe,4,.0008)
      }
    })
    return (p:BirdPose)=>{
      const reach=p.airborne
      const z=.257*reach-.016,y=(p.hips-.007)*(1-reach)+.052*reach
      const a=Math.atan2(-z,y),b=Math.acos(clamp(Math.hypot(y,z)/(2*size),0,1))
      shin.position.y=p.hips
      shin.rotation.x=a-b
      ankle.rotation.x=2*b
      toes.rotation.x=-a-b-2.3*reach
    }
  }
  function arm(s:number){
    const wing=joint(body,[s*.049,.087,-.071],k=>{
      const joints=[[-.041,.005],[-.027,.031],[.01,.046],[.049,.043],[.112,.028],[.154,.014],[.164,.003]]
      const sides=near?12:7
      k.rings(sides,joints.length,white,(i,j)=>{
        const [x,r]=joints[i],a=j*TAU/sides
        return [[s*x,Math.cos(a)*r-.013,Math.sin(a)*r*1.37+.012],tint(snow,.962+.032*Math.cos(a))]
      })
    })
    const inner=joint(wing,[0,0,0],k=>{
      k.quad([0,0,-.031],[s*.143,0,-.03],[s*.155,0,.093],[0,.01,.134],pearl,white,snow)
      for(let i=0;i<5;i++){
        const x=s*i*.032
        plume(k,[x,.016,0],[x+s*.041,-.018,.121+.02*Math.sin(i*.62)],[s*.04,0,.003],i%2?snow:pearl)
      }
    })
    const arm=joint(wing,[.137*s,0,0],k=>{
      k.bar([0,0,0],[.153*s,0,0],.0255,snow,white,near?9:5,.017)
    })
    const secondary=joint(arm,[0,0,0],k=>{
      k.quad([0,0,-.024],[s*.162,0,-.013],[s*.159,.006,.078],[0,.005,.069],snow,white,pearl)
    })
    const quills=near?10:5
    const forearm=Array.from({length:quills},(_,i)=>{
      const d=i/quills
      return joint(secondary,[s*.158*d,0,0],k=>{
        plume(k,[0,.011,0],[s*.023,-.02-d*.017,.16-.032*d],[s*.31/quills,0,0],i%2?pearl:0xd8e2e5)
        if(near)plume(k,[0,.022,0],[-s*.046,-.004,.094-.011*d],[s*.022,0,0],i%2?snow:pearl)
      })
    })
    const tip=joint(arm,[s*.153,0,0])
    // As the wrist folds, fan the primaries into one tapered stack.
    const primary=joint(tip,[0,0,0],k=>k.ball(.042*s,.007,.017,.07,.018,.042,pearl,white,8,4))
    const count=near?11:7
    const feathers=Array.from({length:count},(_,i)=>{
      const f=i/(count-1),a=1.316*f-.074
      return joint(primary,[0,0,0],k=>{
        const length=.28-.101*f*f
        plume(k,[s*.019*(1-f),.014-.01*f,-.012],[s*length*Math.cos(a),-.032+.014*f,length*Math.sin(a)],[s*.31/count*Math.sin(a),0,-.31/count*Math.cos(a)],i%2?pearl:0xd2dfe4)
        if(near)plume(k,[s*.013,.019,.006],[s*length*.61*Math.cos(a),-.011,length*.66*Math.sin(a)],[s*.023*Math.sin(a),0,-.023*Math.cos(a)],i%2?snow:pearl)
      })
    })
    return (p:BirdPose)=>{
      const f=1-p.opened
      wing.rotation.set(0,-s*(1.526*f+.22*p.opened),s*p.lift,'ZYX')
      arm.rotation.set(0,s*(2.972*f+.49*p.opened),s*(.08*p.opened-.028*f),'XYZ')
      tip.rotation.set(0,-s*(3.079*f+.49*p.opened),s*(.13*Math.sin(p.phase-.83)-.12)*p.opened,'XYZ')
      inner.rotation.x=1.143*f
      secondary.rotation.x=1.37*f
      forearm.forEach((shaft,i)=>shaft.rotation.y=-s*f*(1.24-.533*i/quills))
      primary.rotation.x=1.535*f
      feathers.forEach((shaft,i)=>shaft.rotation.y=s*f*(.911*i/(count-1)-.024))
    }
  }
  const left=arm(-1),right=arm(1),port=leg(-1),starboard=leg(1)
  const {mesh,sync}=bind()
  const curve=throat([breast,crook,nape,head],n,levels)
  mesh.geometry.boundingSphere!.center.set(0,.34,0)
  mesh.geometry.boundingSphere!.radius=.93
  function pose(p:BirdPose){
    mesh.position.set(p.x,p.y,p.z)
    mesh.rotation.y=p.yaw
    body.position.y=p.hips
    body.rotation.set(p.pitch,0,p.roll)
    const fold=p.airborne
    breast.rotation.set(-.93-.28*p.study-.56*fold+.115*p.alert,p.turn*.36,0,'YXZ')
    crook.rotation.x=.825-.145*p.study+.608*fold
    nape.rotation.x=-.905-.28*p.study-.526*fold+p.wind
    const pitch=body.rotation.x+breast.rotation.x+crook.rotation.x+nape.rotation.x
    head.rotation.set(-pitch-.14-.51*p.study+.091*fold,p.turn*.66,-.06*p.turn,'XYZ')
    left(p);right(p);port(p);starboard(p)
    sync();curve(mesh)
  }
  return {mesh,pose}
}

export function egret(material:Material){
  const bird=new Egret(),group=new Group()
  const models:ReturnType<typeof heron>[]=[]
  let detail=0
  function show(camera:PerspectiveCamera,who:Point&{speed:number},rowing:boolean,dt:number,reduced:boolean){
    const p=bird.update(dt,who,rowing,reduced)
    const range=camera.position.distanceToSquared(p)
    group.visible=range<22*22&&range>.55*.55
    if(!group.visible)return
    detail=range<(detail?8.8:7.5)**2?1:0
    if(!models[detail]){
      models[detail]=heron(material,!!detail)
      group.add(models[detail].mesh)
    }
    for(const model of models)if(model)model.mesh.visible=model===models[detail]
    models[detail].pose(p)
  }
  return {group,show,bird}
}
