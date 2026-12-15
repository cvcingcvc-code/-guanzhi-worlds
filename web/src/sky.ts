import * as T from 'three'
import type {projectBake} from './projection'

/** Only open rays see distant sky. Rotation changes their directions; translation has no parallax at infinity. */
export function skyLight(bake:ReturnType<typeof projectBake>){
  const mat=new T.ShaderMaterial({
    depthTest:true,depthWrite:false,depthFunc:T.LessEqualDepth,
    uniforms:bake.uniforms,
    vertexShader:`
      uniform mat4 uVP;
      varying vec3 skyRay;
      void main(){
        vec3 d=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        vec3 ray=d*mat3(viewMatrix);
        skyRay=(uVP*vec4(ray,0.)).xyw;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D uPlate,uZ,uBack,uBackZ;
      uniform float uBackScale;
      varying vec3 skyRay;
      bool inside(vec2 v){return all(greaterThanEqual(v,vec2(0.)))&&all(lessThanEqual(v,vec2(1.)));}
      void main(){
        vec2 p=skyRay.xy/skyRay.z*.5+.5;
        vec2 q=(p-.5)*uBackScale+.5;
        bool hero=inside(p)&&textureLod(uZ,p,0.).r>0.9999998;
        bool aux=inside(q)&&textureLod(uBackZ,q,0.).r>0.9999998;
        if(!hero&&!aux)discard;
        // Ease across the overlap of two genuine open rays. Never blend through a roof.
        vec2 e=min(p,1.-p);
        float blend=!hero?0.:!aux?1.:smoothstep(0.,.075,min(e.x,e.y));
        vec3 col=blend>0.?textureLod(uPlate,p,0.).rgb:vec3(0.);
        if(blend<1.)col=mix(textureLod(uBack,q,0.).rgb,col,blend);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  screen.frustumCulled=false
  screen.renderOrder=4
  return {screen,dispose(){screen.removeFromParent();screen.geometry.dispose();mat.dispose()}}
}
