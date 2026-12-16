import * as T from 'three'

/** One measured S85 mesh, 12 paired wing poses, five independent rigs, a single draw. */
export function flight(data:ArrayBuffer) {
  const magic=new TextDecoder().decode(new Uint8Array(data,0,4))
  const [n,body,count,phases,birds,frames]=new Uint32Array(data,4,6)
  const span=3+7*frames
  const coords=3*(n+phases*(n-body))
  const length=28+4*(frames+birds*span)+2*coords+3*n+2*count
  if(magic!=='GZF1'||n!==1206||body!==822||phases!==12||birds!==5||frames!==58||
       count!==5496||length!==data.byteLength)throw new Error('Invalid flock')
  const keys=new Float32Array(data,28,frames)
  const track=new Float32Array(data,28+4*frames,birds*span)
  const start=28+4*(frames+birds*span)
  const values=new Int16Array(data,start,coords)
  const colours=new Uint8Array(data,start+2*coords,n*3)
  const triangles=new Uint16Array(data,start+2*coords+3*n,count)
  const base=Float32Array.from(values.subarray(0,n*3),x=>x/32767)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(base,3))
  geometry.setAttribute('color',new T.BufferAttribute(colours,3,true))
  geometry.setIndex(new T.BufferAttribute(triangles,1))
  geometry.morphAttributes.position=Array.from({length:phases},(_,i)=>{
    const vec=base.slice()
    const source=3*(n+i*(n-body))
    for(let j=0;j<3*(n-body);++j)vec[3*body+j]=values[source+j]/32767
    return new T.BufferAttribute(vec,3)
  })
  geometry.morphTargetsRelative=false
  const mat=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(.203,.203,.267),side:T.DoubleSide})
  const flock=new T.InstancedMesh(geometry,mat,birds)
  flock.name='雁行'
  flock.rotation.x=-Math.PI/2
  flock.frustumCulled=false
  flock.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const proxy=new T.Mesh(geometry,mat)
  const place=new T.Vector3(),next=new T.Vector3(),size=new T.Vector3()
  const orientation=new T.Quaternion(),toward=new T.Quaternion()
  const result=new T.Matrix4()
  const weights=proxy.morphTargetInfluences!
  function position(seconds:number) {
    // Natural speed inside the saved take. Continue tangent motion until all five birds are out of frame.
    const t=((seconds+9)%29+29)%29-9
    flock.visible=Math.abs(t)<8
    if(!flock.visible)return
    const f=84+t*24
    let k=0
    while(k<frames-2&&keys[k+1]<f)k++
    const mix=(f-keys[k])/(keys[k+1]-keys[k])
    for(let i=0;i<birds;i++){
      const offset=i*span
      const at=offset+3+7*k
      place.fromArray(track,at).lerp(next.fromArray(track,at+7),mix)
      orientation.fromArray(track,at+3).slerp(toward.fromArray(track,at+10),T.MathUtils.clamp(mix,0,1))
      size.setScalar(track[offset+2])
      flock.setMatrixAt(i,result.compose(place,orientation,size))
      const beat=T.MathUtils.euclideanModulo(track[offset]+(f-1)*track[offset+1]/24,1)*phases
      const phase=Math.floor(beat)
      weights.fill(0)
      weights[phase]=1-(beat-phase)
      weights[(phase+1)%phases]=beat-phase
      flock.setMorphAt(i,proxy)
    }
    flock.instanceMatrix.needsUpdate=true
    flock.morphTexture!.needsUpdate=true
  }
  position(0)
  return {
    flock, position,
    dispose(){flock.removeFromParent();flock.dispose();geometry.dispose();mat.dispose()}
  }
}
