import {DoubleSide,LOD,ShaderMaterial,type Mesh,type BufferGeometry} from 'three'
import {Kit,type V,tint} from './kit'
import {TAU} from './places'
import {doorstep} from './night'

// Original eight-lobed casting on a fictional river house. Local X runs
// along the leaf, Y is up and +Z points out from the wood towards the lane.
const pivot=.344,drop=.082,shoulder=.32
const plate=1,hinged=2
export const doorHinge={x:9.971-pivot,y:1.628,z:doorstep-shoulder}
function body(k:Kit,x:number,part:number,near:boolean){
  // Eight soft cusps around a dark recess, a polished lip and a turned boss.
  // Slope changes carry different patinas. The back sinks into the timber.
  const disk=(y:number,r:number,points:number,levels:number[][],lobes=0)=>{
    if(!near){
      points=lobes?16:8
      levels=lobes?[levels[0],levels[1],levels[3],levels[5],levels.at(-1)!]:[levels[0],levels[2],levels.at(-1)!]
    }
    k.rings(points,levels.length,plate,(level,i)=>{
      const [height,radius,colour,flute=0]=levels[level]
      const a=i*TAU/points,fold=lobes?Math.cos(a*lobes):0
      const d=r*radius*(1+flute*fold)
      return [[x+d*Math.cos(a),y-d*Math.sin(a),height],tint(colour,1+fold*.11)]
    })
  }
  disk(.008,.101,40,[
    [.254,.979,0x31251c,.094],[.286,1,0x5f3f26,.096],
    [.296,.963,0xb1854e,.092],[.299,.894,0xdaa464,.081],
    [.303,.86,0x434334,.08],[.302,.797,0x263e37,.048],
    [.311,.57,0x927147,.109],[.307,.46,0x352817,.026],
    [.312,.36,0xc69453],[.313,.006,0x906532]
  ],8)
  // The lower band touches the central strike plate at the resting angle.
  disk(-drop*2,.039,20,[
    [.253,.992,0x442817],[.303,1,0x7e532d],[.31,.913,0xd09c55],
    [.313,.817,0x493323],[.323,.68,0xd69955],[.325,.008,0xdda561]
  ])
  if(near)for(let i=0;i<4;i++){
    const a=i*TAU/4
    k.ball(x+.068*Math.cos(a),.008+.068*Math.sin(a),.306,.0078,.0078,.0078,0xe0af73,plate,7,4)
  }
  // The top of the loose ring passes through a fixed horizontal eye.
  k.box(x,.01,.318,.055,.044,.04,0x87522a,plate)
  const spindle=(u:number):V=>[x+u,0,pivot]
  if(!near)k.bar(spindle(-.026),spindle(.026),.025,0xbe8d56,plate,7)
  else for(const side of [-1,1]){
    k.bar(spindle(0),spindle(.019*side),.025,0xbe8d56,plate,12,.023)
    k.bar(spindle(.019*side),spindle(.026*side),.026,0xf6c987,plate,12,.023)
    const lip=side*.026
    k.bar(spindle(lip),spindle(lip+side*.0025),.023,0x65462b,plate,12,.011)
  }
  // A weight under the fingers and two narrow chased bands at the waist.
  // The upper edge of the centre line is the hinge, not the circle centre.
  const n=near?40:20,rings=near?10:6
  k.rings(n,rings+1,part,(j,i)=>{
    const a=TAU*i/n,b=TAU*j/rings-Math.PI*.5,ca=Math.cos(a),sa=Math.sin(a)
    const collar=near&&(i===9||i===11||i===29||i===31)
    const weight=.5-.5*ca
    const thick=.01+.009*weight*weight+(collar?.0025:0)
    const edge=drop+Math.cos(b)*thick
    const hue=collar?0xe9b877:weight>.84?0xbe8e56:0xa4733b
    return [[x+sa*edge,ca*edge-drop,pivot+Math.sin(b)*thick],
      tint(hue,(.85+.15*Math.sin(b))*(.95+.045*Math.cos(a*7.)))]
  })
}

const vertex=`
attribute vec4 ink;
uniform float angle;
varying vec3 here,normalWorld,alloy;
varying float heat;
void main(){
  vec3 p=position,n=normal;
  if(ink.a*255.>1.5){
    mat2 lift=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
    p.yz=lift*(p.yz-vec2(0.,${pivot}))+vec2(0.,${pivot});
    n.yz=lift*n.yz;
  }
  vec4 w=modelMatrix*vec4(p,1.);
  here=w.xyz;
  normalWorld=normalize(mat3(modelMatrix)*n);
  alloy=ink.rgb;
  heat=smoothstep(-.215,-.149,p.y)*(1.-smoothstep(-.149,-.094,p.y));
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=`
varying vec3 here,normalWorld,alloy;
varying float heat;
uniform vec3 lamp;
void main(){
  vec3 n=normalize(normalWorld)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(cameraPosition-here),l=normalize(lamp-here);
  vec3 r=reflect(-v,n);
  float f=clamp(dot(v,n),0.,1.);
  float up=.5+.5*n.y;
  float stripe=smoothstep(.47,.97,dot(r,normalize(vec3(-1.,.72,.33))));
  float spec=pow(max(dot(n,normalize(l+v)),0.),22.);
  vec3 bounce=mix(vec3(.38,.226,.114),vec3(.65,.62,.711),up);
  vec3 key=vec3(1.,.697,.313)*(.085+.47*max(0.,dot(l,n)));
  vec3 lit=alloy*(bounce+key+vec3(.088,.068,.044)*heat);
  lit+=vec3(1.,.777,.409)*(.5*spec+.137*stripe);
  lit+=vec3(.062,.085,.121)*pow(1.-f,3.);
  gl_FragColor=vec4(lit,1.);
}`

export function knockers(){
  const swing={value:0}
  const metal=new ShaderMaterial({side:DoubleSide,vertexShader:vertex,fragmentShader:fragment,uniforms:{
    angle:swing,lamp:{value:[9.02,2.88,doorstep-.998]}
  }})
  const pair=new LOD()
  pair.name='Door knockers'
  pair.position.set(doorHinge.x,doorHinge.y,doorstep)
  pair.rotation.y=-Math.PI*.5
  for(const detail of [true,false]){
    const k=new Kit(metal)
    body(k,-shoulder,hinged,detail)
    body(k,shoulder,plate,detail)
    k.finish()
    k.group.position.z=-pivot
    const mesh=k.group.children[0] as Mesh<BufferGeometry>
    // Account for the maximum extension of the moving rim.
    mesh.geometry.boundingSphere!.radius+=.19
    mesh.geometry.boundingBox!.expandByScalar(.19)
    pair.addLevel(k.group,detail?0:2.9,.06)
  }
  return {pair,swing}
}
