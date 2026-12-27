import {BufferGeometry,DoubleSide,DynamicDrawUsage,Float32BufferAttribute,Mesh,ShaderMaterial} from 'three'
import {distance,floor,type Land,type Point} from './places'

// One short strip on the actual walkable surface. Phase is measured from the end of
// the route, so the inlaid marks stay fixed while the first segment gets shorter.
export function trail(land:Land){
  const capacity=128,geometry=new BufferGeometry()
  const positions=new Float32BufferAttribute(new Float32Array(capacity*6),3).setUsage(DynamicDrawUsage)
  const coords=new Float32BufferAttribute(new Float32Array(capacity*4),2).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position',positions);geometry.setAttribute('uv',coords)
  const index:number[]=[]
  for(let i=0;i<capacity-1;i++){
    const a=2*i
    index.push(a,a+1,a+2,a+1,a+3,a+2)
  }
  geometry.setIndex(index)
  const uniforms={remaining:{value:0},clock:{value:0}}
  const strip=new Mesh(geometry,new ShaderMaterial({
    side:DoubleSide,transparent:true,depthWrite:false,uniforms,forceSinglePass:true,
    vertexShader:`varying vec2 coord;
    void main(){
      coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 coord;
    uniform float remaining,clock;
    void main(){
      float s=coord.y, edge=abs(coord.x),d=remaining-s;
      float fade=smoothstep(.19,1.56,s)*(1.-smoothstep(9.,15.,s));
      float beat=.5+.5*cos(3.14*d+clock*3.3);
      float k=mod(d+.82,1.64)-.82;
      float aa=clamp(fwidth(s)+fwidth(coord.x)*.33,.03,.18);
      float nib=abs(k-.32*edge);
      float ink=(1.-smoothstep(.046,.046+aa,nib))*(1.-smoothstep(.36,.52,edge));
      float line=.50*(1.-smoothstep(.02,.05+aa,edge))*(1.-smoothstep(.38,.61,abs(k)));
      float mist=exp(-edge*5.8)*(.22+.17*beat)+exp(-4.5*nib-edge*3.3)*.4;
      float mask=max(ink,line);
      vec3 tint=mix(vec3(.98,.50,.065),vec3(1.,.94,.60),mask*(.68+.32*beat));
      gl_FragColor=vec4(tint,fade*clamp(mist+mask,0.,1.));
    }`
  }))
  strip.frustumCulled=false;strip.visible=false
  function follow(start:Point,route:Point[],clock:number){
    strip.visible=!!route.length
    if(!strip.visible)return
    let n=0,length=0,a=start
    for(const b of route){
      const len=distance(a,b)
      if(len<.00001){a=b;continue}
      const nx=(b.z-a.z)/len,nz=(a.x-b.x)/len
      const count=Math.ceil(len/.21)
      for(let i=0;i<=count&&n<capacity&&length+len*i/count<=15.5;i++){
        const f=i/count,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f
        const y=floor(land,x,z)+(land==='snow'?.145:.066)
        positions.setXYZ(2*n,x-.6*nx,y,z-.6*nz);coords.setXY(2*n,-1,length+len*f)
        positions.setXYZ(2*n+1,x+.6*nx,y,z+.6*nz);coords.setXY(2*n+1,1,length+len*f)
        n++
      }
      length+=len;a=b
    }
    uniforms.remaining.value=length;uniforms.clock.value=clock
    positions.needsUpdate=coords.needsUpdate=true
    geometry.setDrawRange(0,Math.max(0,n-1)*6)
  }
  return {strip,follow}
}
