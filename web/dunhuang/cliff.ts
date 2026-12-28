import { MeshStandardMaterial, ShaderMaterial, Vector3, Vector4 } from 'three'

type RGB = [number,number,number]
type Ramp = [number,number,number,number][]
type Pigment = {axis:RGB,size:number,steps:Ramp}
type Dust = {near:number,rate:number,color:RGB}
type Daylight = {steps:Ramp,axis:RGB,color:RGB,frequency:number,threshold:number,contrast:number}

// Up to six authored colour stops. Repeating the final colour avoids creating a
// different GLSL program for every type of timber, ceramic and stone.
function ramp(entries:Ramp) {
  if (entries.length<2 || entries.length>6 || entries.some((s,i)=>i && s[0]<=entries[i-1][0]))
    throw Error('材质色阶无效')
  const result=entries.map(s=>new Vector4(...s))
  while(result.length<6) {
    const last=result[result.length-1].clone()
    last.x+=1
    result.push(last)
  }
  return result
}

const field=`
  uniform vec4 dhSteps[6];
  vec3 dhTone(float v) {
    vec3 colour = dhSteps[0].yzw;
    for(int i=1;i<6;i++) {
      float t = clamp((v-dhSteps[i-1].x)/(dhSteps[i].x-dhSteps[i-1].x),0.,1.);
      colour = mix(colour,dhSteps[i].yzw,t);
    }
    return colour;
  }
  float dhHash(vec3 p) {
    p = fract(p * vec3(.1031,.103,.0973));
    p += dot(p,p.zyx+31.32);
    return fract((p.x+p.y)*p.z);
  }
  float dhField(vec3 p) {
    vec3 k=floor(p), f=fract(p);
    f = f*f*(3.-2.*f);
    vec3 x=vec3(1,0,0), y=vec3(0,1,0), z=vec3(0,0,1);
    float bottom = mix(mix(dhHash(k),dhHash(k+x),f.x),mix(dhHash(k+y),dhHash(k+y+x),f.x),f.y);
    float top = mix(mix(dhHash(k+z),dhHash(k+z+x),f.x),mix(dhHash(k+z+y),dhHash(k+z+y+x),f.x),f.y);
    return mix(bottom,top,f.z);
  }
  float dhFractal(vec3 p) {
    return .55*dhField(p)+.268*dhField(p*2.19+2.73)+.126*dhField(p*4.37-1.9)+.056*dhField(p*8.97+1.15);
  }
`

export function paintCliff(mat:MeshStandardMaterial,pigment?:Pigment,veil?:Dust) {
  if (!pigment && !veil) return
  mat.customProgramCacheKey=()=>'cliff-'+!!pigment+'-'+!!veil
  mat.onBeforeCompile=shader=>{
    if (pigment) {
      shader.uniforms.dhSteps={value:ramp(pigment.steps)}
      shader.uniforms.dhAxis={value:new Vector3(...pigment.axis).multiplyScalar(pigment.size)}
      // Preserve the source metre scale and the direction of the grain. Use
      // filtered value noise in place of Cycles' procedural noise and pore bump.
      shader.fragmentShader='uniform vec3 dhAxis;\n'+field+shader.fragmentShader.replace(
        '#include <map_fragment>',`
          #include <map_fragment>
          vec3 dhPoint = cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          vec3 dhLocal = vec3(dhPoint.x,-dhPoint.z,dhPoint.y)*dhAxis;
          float gain = 1.-smoothstep(.25,2.,length(fwidth(dhLocal)));
          diffuseColor.rgb = mix(diffuseColor.rgb,dhTone(.5+.83*(dhFractal(dhLocal)-.5)),gain);
        `)
    }
    if (veil) {
      shader.uniforms.dhVeil={value:new Vector4(...veil.color,veil.near)}
      shader.uniforms.dhRate={value:veil.rate}
      shader.fragmentShader='uniform vec4 dhVeil; uniform float dhRate;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          outgoingLight = mix(outgoingLight,dhVeil.rgb,clamp((length(vViewPosition)-dhVeil.a)*dhRate,0.,1.));
          #include <opaque_fragment>
        `)
    }
  }
}

export function cliffSky(values:Daylight) {
  return new ShaderMaterial({
    depthWrite:false,
    uniforms:{
      dhSteps:{value:ramp(values.steps)},
      dhAxis:{value:new Vector3(...values.axis).multiplyScalar(values.frequency)},
      dhCloud:{value:new Vector3(...values.color)},
      dhLine:{value:values.threshold},dhContrast:{value:values.contrast}
    },
    vertexShader:`
      varying vec3 direction;
      void main() {
        vec4 p = modelMatrix*vec4(position,1.);
        direction = p.xyz-cameraPosition;
        gl_Position = projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:field+`
      uniform vec3 dhCloud,dhAxis;
      uniform float dhLine,dhContrast;
      varying vec3 direction;
      void main() {
        vec3 d = normalize(direction);
        vec3 p = vec3(-d.x,d.z,-d.y)*dhAxis;
        float coverage = clamp((dhFractal(p)-dhLine)*dhContrast,0.,1.);
        gl_FragColor = vec4(mix(dhTone(d.y),dhCloud,coverage),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}
