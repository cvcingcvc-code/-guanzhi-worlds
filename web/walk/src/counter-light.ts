import {DoubleSide,ShaderMaterial,type IUniform} from 'three'

// This actor stays behind a covered counter. Cloth, ceramics and the
// face use the room's shadow atlas and local lamps, but don't need river,
// paving, leaf or footprint effects. Evaluate lighting on the animated
// vertices, including the two sides of lapels and rims. Retain surface
// grain at pixel resolution, even while moving and in the photo view.
export function counterLight(uniforms:Record<string,IUniform>){
  const {shade,sunlight,hero,sun,haze,carried,motionSky,motionSun,motionLamps,field,night,morning,evening,grain}=uniforms
  return new ShaderMaterial({
    uniforms:{shade,sunlight,hero,sun,haze,carried,motionSky,motionSun,motionLamps,field,night,morning,evening,grain},
    side:DoubleSide,vertexShader:`
    attribute vec4 ink;
    uniform highp sampler2DShadow shade;
    uniform mat4 sunlight;
    uniform vec3 hero,sun,haze,carried,motionSky,motionSun,motionLamps;
    uniform sampler2D field;
    uniform float night,morning,evening;
    varying vec3 front,back,p;
    varying float textureWeight;

    vec3 colour(vec3 n,vec3 eye,float dist,float mat){
      vec3 q=(sunlight*vec4(p+.021*n,1.)).xyz*.5+.5;
      float light=texture(shade,vec3(q.xy,q.z-.0006));
      float facing=max(0.,dot(n,eye));
      float sky=.57+.43*n.y;
      float diffuse=max(0.,dot(n,sun));
      float edge=1.-facing;
      vec3 base=ink.rgb;
      if(mat==5.){
        sky=max(.52,sky);
        base+=vec3(.094,.082,.063)*edge*edge*edge;
      }
      vec4 room=texture2D(field,(p.xz+.12*n.xz)/64.+.5);
      float h=p.y-.68;
      float alcove=mix(mix(room.g,room.b,smoothstep(0.,1.78,h)),room.a,smoothstep(1.78,4.23,h));
      float contact=1.-room.r*.596*(1.-smoothstep(.12,1.38,h));
      vec3 hand=hero+carried-p;
      float r=dot(hand,hand);
      float self=(1.-smoothstep(.015,2.51,r))*(.15+.46*max(0.,dot(n,hand))*inversesqrt(.005+r));
      vec3 glow=motionLamps*(.74*alcove+self*(.68+.34*night));
      vec3 bounce=motionSky*(.714+.46*sky)+vec3(.066,.038,.026)*(1.-sky);
      if(mat==5.)bounce+=vec3(.034,.042,.044);
      if(mat==255.){
        glow*=.72;
        light*=.75;
        diffuse=.14+.76*diffuse;
        bounce+=vec3(.078,.054,.041);
      }
      vec3 key=motionSun*(.34+.66*diffuse)*light;
      vec3 paint=base*max(vec3(.06),glow+bounce+key)*contact;
      paint*=.9454+.1716*paint;
      paint+=vec3(.029,.05,.061)*max(0.,1.-dot(paint,vec3(.68)));
      float rim=mat==13.||mat==8.?.223:mat==255.?.012:.025;
      float spec=pow(max(0.,dot(reflect(-sun,n),eye)),38.);
      paint+=rim*(spec*light*vec3(1.,.775,.46)+pow(max(0.,edge),4.)*vec3(.69,.787,.85));
      if(mat==13.||mat==9.){
        vec3 refl=reflect(-eye,n);
        paint+=vec3(.33,.283,.208)*pow(max(0.,dot(refl,vec3(.13,.81,.57))),21.);
        paint+=vec3(.112,.127,.124)*smoothstep(.32,.93,refl.y);
      }
      float fog=1.-exp(-pow(max(dist-3.,0.)*.023,1.63));
      vec3 mist=mix(haze+vec3(.095,.063,.025)*smoothstep(1.,13.,p.y),vec3(.137,.246,.342),night);
      return mix(paint,mist,fog*(1.-.117*night+.151*morning));
    }
    void main(){
      vec4 pos=modelMatrix*vec4(position,1.);
      p=pos.xyz;
      vec3 n=normalize(mat3(modelMatrix)*normal);
      vec3 eye=cameraPosition-p;
      float dist=length(eye);
      float mat=floor(ink.a*255.+.5);
      textureWeight=mat==255.?.025:mat==13.?.074:.149;
      front=colour(n,eye/dist,dist,mat);
      back=colour(-n,eye/dist,dist,mat);
      gl_Position=projectionMatrix*viewMatrix*pos;
    }
  `,fragmentShader:`
    varying vec3 front,back,p;
    varying float textureWeight;
    uniform sampler2D grain;
    void main(){
      vec2 pore=texture2D(grain,vec2(p.z,p.y-.31*p.x)*1.41).rg;
      vec3 paint=gl_FrontFacing?front:back;
      gl_FragColor=vec4(paint*(1.+textureWeight*(pore.r+pore.g-1.)),1.);
    }
  `})
}
