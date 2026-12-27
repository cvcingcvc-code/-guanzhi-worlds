import {type Box3,type Frustum,type PerspectiveCamera,Vector4} from 'three'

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

// Looking into a tea room, two different corners of the long canal box
// can satisfy opposite sides of the frustum. Clip one *shared* footprint
// at y=0 before paying for an offscreen render. Every plane is widened
// by the original box height, including grazing angles and rolled views.
export class WaterFootprint {
  // Clipping a convex quad by six half-spaces adds at most six vertices.
  private a=new Float64Array(20)
  private b=new Float64Array(20)
  enters(frustum:Frustum,box:Box3){
    if(!frustum.intersectsBox(box))return false
    const {min,max}=box
    const margin=Math.max(Math.abs(min.y),Math.abs(max.y))
    let input=this.a,output=this.b,count=8
    input[0]=min.x;input[1]=min.z
    input[2]=max.x;input[3]=min.z
    input[4]=max.x;input[5]=max.z
    input[6]=min.x;input[7]=max.z
    for(const plane of frustum.planes){
      const n=plane.normal,bias=plane.constant+margin*Math.abs(n.y)+1e-6
      let x=input[count-2],z=input[count-1],d=n.x*x+n.z*z+bias,next=0
      for(let i=0;i<count;i+=2){
        const u=input[i],v=input[i+1],e=n.x*u+n.z*v+bias
        if((e>=0)!==(d>=0)){
          const f=d/(d-e)
          output[next++]=x+f*(u-x)
          output[next++]=z+f*(v-z)
        }
        if(e>=0){output[next++]=u;output[next++]=v}
        d=e;x=u;z=v
      }
      if(!next)return false
      const temp=output
      output=input;input=temp;count=next
    }
    return true
  }
}
