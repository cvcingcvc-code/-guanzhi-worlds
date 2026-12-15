import * as T from 'three'
import type { Level } from './scenes'

/** Precipitation occupies a volume fixed in the world around the reference dolly.
 * The reference optical basis is used only to seed it. The live camera sees real depth.
 */
export function precipitation(ref:T.PerspectiveCamera,rain:boolean,level:Level,focus:number) {
  let state=rain?102641:70351
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const n=(rain?2688:2860)*(level==='light'?.55:1)
  const count=Math.floor(n)
  const geom=new T.InstancedBufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
  geom.setIndex([0,1,2,1,3,2])
  const rows=new Float32Array(count*4),life=new Float32Array(count*4)
  const tangent=Math.tan(T.MathUtils.degToRad(ref.fov/2))
  const near=rain?Math.max(1.35,focus*.19):Math.max(1.2,focus*.024)
  const far=rain?Math.max(14,focus*2.64):Math.min(198,focus*1.26)
  const p=new T.Vector3()
  for(let i=0;i<count;i++){
    const z=near+(far-near)*Math.pow(random(),1.52)
    const hh=z*tangent
    p.set((random()*2-1)*hh*ref.aspect*1.54,0,-z).applyMatrix4(ref.matrixWorld)
    const height=Math.max(hh*3.46,rain?5:3)
    rows.set([p.x,p.y,p.z,height],4*i)
    life.set([random(),random(),random(),random()],4*i)
  }
  geom.setAttribute('cell',new T.InstancedBufferAttribute(rows,4))
  geom.setAttribute('life',new T.InstancedBufferAttribute(life,4))
  geom.instanceCount=count
  const uniforms={uClock:{value:0},uAmount:{value:1},uPixels:{value:1}}
  const material=new T.ShaderMaterial({
    uniforms,defines:{RAIN:rain?1:0},transparent:true,depthWrite:false,depthTest:true,side:T.FrontSide,
    vertexShader:`
      attribute vec4 cell,life;
      varying vec2 local;
      varying float density;
      uniform float uAmount,uClock,uPixels;
      void main(){
        float phase=life.y*6.283185;
        vec3 p=cell.xyz;
        #if RAIN == 1
        float speed=5.2+life.z*3.5;
        float drift=.238+.124*sin(uClock*.73+phase);
        #else
        float speed=.612+.687*life.z;
        float drift=.684+.41*cos(uClock*.57+phase);
        #endif
        float time=fract(life.x+uClock*speed/cell.w);
        p.y+=(.5-time)*cell.w;
        p.x+=(time-.5)*cell.w*drift/speed;
        #if RAIN == 0
        p.x+=.143*sin(phase+uClock*1.49);
        p.z+=.239*cos(phase+uClock*.83);
        #endif
        vec4 view=viewMatrix*vec4(p,1.);
        float px=max(.000001, -2.*view.z/(projectionMatrix[1][1]*uPixels));
        vec2 corner=position.xy;
        float opacity=smoothstep(0.,.065,time)*smoothstep(0.,.066,1.-time);
        #if RAIN == 1
        vec2 dir=normalize(mat3(viewMatrix)*vec3(drift,-speed,0.)).xy;
        view.xy+=vec2(dir.y,-dir.x)*corner.x*px*(.63+.49*life.w)
                  +dir*corner.y*clamp(.037*speed*.24,px*1.43,px*17.);
        opacity*=.108+.234*life.w;
        #else
        float size=clamp((.0033+.007*life.w)/px,.64,4.2);
        view.xy+=corner*px*size*vec2(1.,1.14);
        opacity*=.32+.47*life.w;
        #endif
        density=opacity*smoothstep(life.z*.93,life.z*.93+.07,uAmount);
        local=corner;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 local;
      varying float density;
      void main(){
        float r=dot(local,local);
        float a=(1.-smoothstep(.017,1.,r))*density;
        #if RAIN == 1
        gl_FragColor=vec4(.581,.723,.846,a);
        #else
        gl_FragColor=vec4(.871,.93,1.,a);
        #endif
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geom,material)
  mesh.name=rain?'余雨':'初雪'
  mesh.frustumCulled=false
  mesh.renderOrder=6
  return {
    mesh,
    update(clock:number,weather:number,pixels:number) {
      mesh.visible=weather>0
      uniforms.uClock.value=clock
      uniforms.uPixels.value=pixels
      uniforms.uAmount.value=weather
      // The prefix is itself uniformly distributed. Hide most instances in light weather.
      const n=Math.ceil(count*Math.pow(weather,.43))
      geom.instanceCount=Math.min(count,n)
    },
    dispose(){mesh.removeFromParent();material.dispose();geom.dispose()}
  }
}
