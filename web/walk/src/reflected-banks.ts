import {type Box3,type PerspectiveCamera,Vector4} from 'three'

// Both the mirror and its rejection planes use the same canal width.
export const waterWidth=10.4

// Only the water at y=0 samples the mirrored view. The line along each
// bank and the reflected eye define a plane. A point beyond that plane
// cannot reflect into the canal unless the shader displaces its sample.
//
// Widen the plane in image space before rejecting anything. With the
// current waterFrag, grain contributes at most (.083,.129), the decaying
// rain rings <.016, and the oar plus wake <(.069,.094) at full power.
// The clamp of a reused projection is at most .116 while valid>0.
// .26 per UV axis also covers linear filtering on the smallest target.
// The world padding bounds tether, willow and petal movement.
const guardUV=.26,wind=.36

function edge(p:Vector4,camera:PerspectiveCamera,sign:1|-1){
  const view=camera.matrixWorld.elements,projection=camera.projectionMatrix.elements
  const x=view[12],y=view[13],z=view[14]
  const nx=-y*sign,ny=sign*x-waterWidth/2
  // World displacement per NDC unit at depth one, dotted with the normal.
  // One UV unit spans two NDC units. Off-centre projection offsets cancel.
  const dx=(nx*view[0]+ny*view[1])/projection[0]
  const dy=(nx*view[4]+ny*view[5])/projection[5]
  const padding=2*guardUV*(Math.abs(dx)+Math.abs(dy))
  const a=nx+view[8]*padding,b=ny+view[9]*padding,c=view[10]*padding
  p.set(a,b,c,a*x+b*y+c*z+wind*(Math.abs(a)+Math.abs(b)+Math.abs(c)))
}

function outside(p:Vector4,box:Box3){
  const {min,max}=box
  return p.x*(p.x>0?min.x:max.x)+p.y*(p.y>0?min.y:max.y)+p.z*(p.z>0?min.z:max.z)>p.w
}

export class ReflectedBanks {
  private west=new Vector4()
  private east=new Vector4()
  set(camera:PerspectiveCamera){
    if(!(camera.matrixWorld.elements[13]<0))return false
    edge(this.west,camera,-1)
    edge(this.east,camera,1)
    return true
  }
  excludes(box:Box3){return outside(this.west,box)||outside(this.east,box)}
}
