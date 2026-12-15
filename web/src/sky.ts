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
        if(inside(p)&&textureLod(uZ,p,0.).r>0.9999998)
          gl_FragColor=vec4(textureLod(uPlate,p,0.).rgb,1.);
        else if(inside(q)&&textureLod(uBackZ,q,0.).r>0.9999998)
          gl_FragColor=vec4(textureLod(uBack,q,0.).rgb,1.);
        else discard;
        #include <colorspace_fragment>
      }`
  })
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  screen.frustumCulled=false
  screen.renderOrder=4
  return {screen,dispose(){screen.removeFromParent();screen.geometry.dispose();mat.dispose()}}
}
