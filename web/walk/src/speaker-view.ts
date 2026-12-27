import type {PerspectiveCamera,Vector3} from 'three'

// During a first-person conversation the actor may be just 1.38 m away.
// Frame the arm span without stepping back through a wall or changing the
// traveller's saved zoom. This window stays the same for either answer.
export function frameSpeaker(camera:PerspectiveCamera,centre:Vector3,width:number,height:number,reserved=254){
  const narrow=reserved>254&&width>=404&&width<540&&height<=520&&width>height
  const short=narrow||width>=540&&height<=520
  const wide=width>=960&&height>520&&width>=1.25*height
  const left=short||wide
  // Leave the text side of the modal clear. SetViewOffset moves only
  // the principal point. It never changes the position or look direction.
  const space=narrow?.43-10/width:short?.51-16/width:wide?1-(Math.min(422,width*.36)+Math.max(30,Math.min(width*.06,144)))/width:1
  const top=left?1:Math.max(.35,1-reserved/height)
  const dx=space/2,dy=top*(left?.44:.46)
  const p=centre.applyMatrix4(camera.matrixWorldInverse)
  const depth=Math.max(.98,-p.z),lens=Math.tan(camera.fov*Math.PI/360)
  const aspect=width/height
  const r=.91
  // Perspective half-width of the tangent cone of a sphere around both
  // shoulders. The extra term accounts for an off-axis subject.
  const d2=depth*depth-r*r
  const span=(r*Math.sqrt(d2+p.x*p.x)+r*r*Math.abs(p.x)/depth)/d2
  const horizontal=space*aspect*lens*.895/span
  const vertical=top*lens*Math.max(.38,depth-.68)/.735
  camera.zoom=Math.min(1,horizontal,vertical)
  const x=.5+p.x*camera.zoom/(2*depth*aspect*lens)-dx
  const y=.5-p.y*camera.zoom/(2*depth*lens)-dy
  camera.setViewOffset(width,height,width*x,height*y,width,height)
}
// A returned conversation at a high zoom needs room for both heads.
// Solve horizontal separation in the view plane without changing the
// zoom, the walker, the meeting point or the camera's collision bounds.
export function pairBearing(reach:number,slope:number,gap:number,side:number,angle:number){
  const left=Math.min(.57*reach*slope,side)
  const k=.49*slope
  // gap * (sin(a) - k*cos(a)) <= left + k*reach
  const limit=Math.atan(k)+Math.asin(Math.min(1,(left+k*reach)/(Math.max(.01,gap)*Math.hypot(1,k))))
  return {inset:side-left,yaw:Math.max(0,angle-limit)}
}
