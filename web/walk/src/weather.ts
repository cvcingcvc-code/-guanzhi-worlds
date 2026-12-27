import {BufferGeometry,Float32BufferAttribute,Points,ShaderMaterial} from 'three'
import {seeded} from './kit'

/** One deterministic cloud of points, in world space. The first quarter can be
 * rendered alone on light settings. A sheltered tea table stays dry. */
export function weather(){
  const g=new BufferGeometry(),r=seeded(53)
  const positions=Float32Array.from({length:2270*3},r)
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  const mat=new ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock:{value:0},snow:{value:1},scale:{value:1},shower:{value:0},court:{value:0}},
    vertexShader:`uniform float clock,snow,scale,shower,court;
    varying vec2 alpha;
    void main(){
      float t=clock,p=position.x*453.;
      vec3 v=position*vec3(37.,14.,47.)-vec3(18.5,0.,23.5);
      float brightness=.75,span=16.,streak=0.;
      if(shower>.5){
        // A few slow drops on the front edge of the lower eaves.
        float cycle=fract(position.y-t*(.71+.08*position.z));
        v.x*=.452;
        if(position.x<.12){
          v.x=(position.y>.5?1.:-1.)*(8.48+.14*fract(p));
          v.y=.684+3.01*cycle*(2.-cycle);
          brightness=.52*smoothstep(.017,.108,cycle);
        }else{
          v.y=.01+13.6*cycle;
          v.x+=.51*cycle+.051*sin(t+p);
          brightness=.24;
        }
        span=67.;streak=1.;
      }else if(snow>.5){
        v.x+=sin(t*.5+p)*.61+.24*sin(.45*v.y+t*.51);
        v.z+=sin(t*.83+p*1.27)*.35;
        v.y=mod(v.y-t*(.58+position.z*.88),14.);
        // Roofed galleries, houses and bridge soffits are sheltered.
        if(court>.5){
          if(abs(v.x)>14.51||v.z< -16.2||v.z>18.4)brightness=0.;
        }else if(abs(v.x)>8.61||(abs(v.z+4.5)<1.58||abs(v.z-19.)<1.58)&&abs(v.x)<5.28&&v.y<3.27)brightness=0.;
      }else{
        // Fireflies stay low at the water's edge on calm nights only.
        v.x=sign(v.x)*(3.92+.15*abs(v.x))+.28*sin(t*.63+p);
        v.y=v.y*.135+.191*sin(t+p)+.573;
        brightness=.37+.313*sin(t*1.86+p);
        span=21.;
      }
      vec4 q=viewMatrix*vec4(v,1.);
      gl_Position=projectionMatrix*q;
      float fade=smoothstep(.81,2.26,-q.z)*(1.-smoothstep(10.,25.,-q.z));
      alpha=vec2(fade*brightness,streak);
      gl_PointSize=clamp(span*scale/max(.3,-q.z),1.,streak>.5?16.:7.8);
    }`,
    fragmentShader:`varying vec2 alpha;uniform float snow;
    void main(){
      vec2 p=gl_PointCoord-.5;
      p.x+=alpha.y*.087*p.y;
      float d=length(p*vec2(1.+5.4*alpha.y,1.));
      vec3 col=mix(vec3(1.,.767,.321),vec3(.93,.965,1.),max(snow,alpha.y));
      gl_FragColor=vec4(col,alpha.x*(1.-smoothstep(.13,.49,d)));
    }`
  })
  const cloud=new Points(g,mat)
  cloud.frustumCulled=false
  return cloud
}
