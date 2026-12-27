import {BufferAttribute,Box3,Sphere,type BufferGeometry} from 'three'

// The generated stages have one indexed, tightly packed position stream.
// Accumulate area-weighted normals in index order and compute the bounds
// while normalising. Both passes use the same 32-bit positions as the GPU.
// A distant model is a second index range, never part of the full normal.
export function frameMesh(g:BufferGeometry,vertices:Float32Array,indices:Uint16Array|Uint32Array){
  if(!vertices.length||vertices.length%3||indices.length%3)throw Error('Invalid indexed mesh')
  const n=new Float32Array(vertices.length)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
    const px=vertices[b],py=vertices[b+1],pz=vertices[b+2]
    const ux=vertices[c]-px,uy=vertices[c+1]-py,uz=vertices[c+2]-pz
    const vx=vertices[a]-px,vy=vertices[a+1]-py,vz=vertices[a+2]-pz
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
  }
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let i=0;i<n.length;i+=3){
    const a=n[i],b=n[i+1],c=n[i+2],inv=1/(Math.sqrt(a*a+b*b+c*c)||1)
    n[i]=a*inv;n[i+1]=b*inv;n[i+2]=c*inv
    const x=vertices[i],y=vertices[i+1],z=vertices[i+2]
    x0=Math.min(x0,x);x1=Math.max(x1,x)
    y0=Math.min(y0,y);y1=Math.max(y1,y)
    z0=Math.min(z0,z);z1=Math.max(z1,z)
  }
  const box=new Box3(),ball=new Sphere()
  box.min.set(x0,y0,z0);box.max.set(x1,y1,z1)
  const center=box.getCenter(ball.center)
  let radius2=0
  for(let i=0;i<n.length;i+=3){
    const x=vertices[i]-center.x,y=vertices[i+1]-center.y,z=vertices[i+2]-center.z
    radius2=Math.max(radius2,x*x+y*y+z*z)
  }
  ball.radius=Math.sqrt(radius2)
  g.boundingBox=box;g.boundingSphere=ball
  g.setAttribute('normal',new BufferAttribute(n,3))
}
