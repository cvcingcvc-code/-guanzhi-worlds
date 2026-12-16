import * as T from 'three'
import type {projectBake} from './projection'

/** Only open rays see distant sky. Rotation changes their directions; translation has no parallax at infinity. */
export function skyLight(bake:ReturnType<typeof projectBake>,clouds?:T.Texture){
  if(clouds){clouds.colorSpace=T.SRGBColorSpace;clouds.needsUpdate=true}
  const mat=new T.ShaderMaterial({
    depthTest:true,depthWrite:false,depthFunc:T.LessEqualDepth,
    uniforms:clouds?{...bake.uniforms,uSky:{value:clouds}}:bake.uniforms,
    vertexShader:`
      uniform mat4 uVP;
      varying vec3 skyRay;
      void main(){
        vec3 d=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        vec3 ray=d*mat3(viewMatrix);
        skyRay=(uVP*vec4(ray,0.)).xyw;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:clouds?`
      uniform sampler2D uSky;
      uniform float uBackScale;
      varying vec3 skyRay;
      void main(){
        vec2 q=skyRay.xy/skyRay.z*(.5*uBackScale)+.5;
        gl_FragColor=vec4(texture2D(uSky,q).rgb,1.);
        #include <colorspace_fragment>
      }`:`
      uniform sampler2D uPlate,uZ,uBack,uBackZ;
      uniform float uBackScale;
      varying vec3 skyRay;
      bool inside(vec2 v){return all(greaterThanEqual(v,vec2(0.)))&&all(lessThanEqual(v,vec2(1.)));}
      bool openSky(sampler2D z,vec2 p){
        if(!inside(p))return false;
        ivec2 size=textureSize(z,0),q=min(ivec2(p*vec2(size)),size-ivec2(1));
        if(texelFetch(z,q,0).r<.9999998)return false;
        if(any(lessThan(q,ivec2(2)))||any(greaterThanEqual(q,size-ivec2(2))))return true;
        // Bilinear colour may contain a dark fringe just outside a depth silhouette.
        for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
          if(texelFetch(z,q+ivec2(2*i,2*j),0).r<.9999998||
             texelFetch(z,q+ivec2(i,j),0).r<.9999998)return false;
        }
        return true;
      }
      void main(){
        vec2 p=skyRay.xy/skyRay.z*.5+.5;
        vec2 q=(p-.5)*uBackScale+.5;
        bool hero=openSky(uZ,p);
        bool aux=openSky(uBackZ,q);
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
