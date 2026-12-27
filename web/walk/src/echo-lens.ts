import {AdditiveBlending,Mesh,PerspectiveCamera,PlaneGeometry,ShaderMaterial,Vector3} from 'three'
import {clamp} from './places'
import type {Skiff} from './boat'
import {reaches,type Ripple,type Reach,type WakeMarks} from './echo-bank'

// A listener leans over the gunwale or stern of the real skiff.
// Only the listener's gaze changes. The boat, camera settings, current
// voyage and in-world clock remain the player's when the sheet closes.
export function listeningLens(trip:Skiff){
  const camera=new PerspectiveCamera(66,1,.04,145)
  const step=trip.z>=-4.5?1:-1
  const seat=step>0?-.03:1.786,lean=step>0?-1.181:.396
  const co=Math.cos(trip.course),si=Math.sin(trip.course)
  camera.position.set(trip.x-si*seat+co*lean,1.383,trip.z+co*seat+si*lean)
  const bearing=step===1?.112:0
  camera.rotation.set(-.299,step===1?bearing:-Math.PI,0,'YXZ')
  camera.updateMatrixWorld()
  const material=new ShaderMaterial({
    uniforms:{seconds:{value:0},calm:{value:0}},
    transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`varying vec2 st;
      void main(){
        st=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 st;
      uniform float seconds;
      uniform float calm;
      void main(){
        // A visual metaphor for the sound. The relief is interrupted
        // by the hull and piers using the same depth buffer as the river.
        float r=length(st)+.008*sin(st.y*35.-seconds*5.)+.008*sin(st.x*28.+seconds);
        float v=0.;
        for(int j=0;j<3;j++){
          float t=seconds/2.36-.108*float(j);
          float a=mix(.1+.84*(1.-pow(max(0.,1.-clamp(t,0.,1.)),1.54)),.277+.238*float(j),calm);
          float d=abs(r-a);
          float light=1.-smoothstep(.006,.012+fwidth(r),d);
          float fade=mix(smoothstep(0.,.06,t)*(1.-smoothstep(.39,1.,t)),.68,calm);
          v+=(light*.94+.42*exp(-39.*d))*fade;
        }
        gl_FragColor=vec4(mix(vec3(1.,.68,.29),vec3(.55,.91,1.),r),min(.88,v));
      }`
  })
  const wave=new Mesh(new PlaneGeometry(2,2),material)
  wave.visible=false;wave.rotation.x=-Math.PI/2;wave.renderOrder=9
  const world={far:new Vector3(),crossing:new Vector3(),bow:new Vector3()}
  const marks={} as WakeMarks
  function aim(aspect:number){
    camera.aspect=aspect
    camera.fov=aspect<.85?67:58
    camera.updateProjectionMatrix()
    const half=Math.tan(camera.fov*Math.PI/360)
    for(const key of reaches){
      const [d,bias]=key==='far'?[8.06,-.31]:key==='bow'?[2.84,-.386]:[4.86,.417]
      // Wide screens may show the awning to the right. Keep the
      // sightline outside the hull, even at maximum lateral input.
      const slope=bias*half*aspect-bearing
      const free=step>0?Math.min(slope,si/co-.002):slope
      const x=clamp(camera.position.x+step*free*d,-3.55,2.54)
      const p=world[key].set(x,.017,camera.position.z-step*d).clone().project(camera)
      marks[key]={x:(1+p.x)/2,y:(1-p.y)/2}
    }
  }
  function place({seconds,focus,still}:Ripple){
    wave.visible=!!focus
    if(!focus)return
    material.uniforms.seconds.value=still?0:seconds
    material.uniforms.calm.value=Number(still)
    wave.position.copy(world[focus])
    const size:Record<Reach,number>={far:1.66,crossing:1.14,bow:.78}
    wave.scale.setScalar(size[focus])
  }
  function dispose(){wave.removeFromParent();wave.geometry.dispose();material.dispose()}
  return {camera,wave,marks,aim,place,dispose}
}
