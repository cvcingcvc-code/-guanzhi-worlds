import {DataTexture,EquirectangularReflectionMapping,FloatType,RGBAFormat} from 'three'

// Two fabric frames and a long overhead light. This texture never leaves the browser.
export function studio(){
  const w=256,h=w/2,rgba=new Float32Array(w*h*4)
  for(let j=0;j<h;j++){
    const lat=((j+.5)/h-.5)*Math.PI,y=Math.sin(lat)
    for(let i=0;i<w;i++){
      const lon=((i+.5)/w-.5)*2*Math.PI
      const x=Math.cos(lon)*Math.cos(lat),z=Math.sin(lon)*Math.cos(lat)
      const floor=.045+.19*Math.max(0,y)
      const late=x>.36&&z>.38&&y>-.18&&y<.79?4.6:0
      const sky=y>.7&&z<-.12?1.9:0
      const cool=x<-.6&&z<.04&&z>-.52&&y>-.23?5.2:0
      rgba.set([floor+late+sky+.7*cool,floor+.94*late+sky+.86*cool,floor+.84*late+sky+cool,1],(j*w+i)*4)
    }
  }
  const map=new DataTexture(rgba,w,h,RGBAFormat,FloatType)
  map.mapping=EquirectangularReflectionMapping
  map.needsUpdate=true
  return map
}
