import {Euler,Quaternion,Vector3} from 'three'

// Model space, metres. The stern boards top out at 1.143–1.145 on the
// compacted hull. The axis in bodyVertex is the pivot on the gunwale.
export const stern=[.176,1.146,1.167] as const
export const quarter=.244
export const upper=.283,lower=.259
const yAxis=new Vector3(0,1,0)
const hip=new Vector3(0,.863,0)
const anchor=new Vector3(-.209,1.368,0)

/** Reuse three vectors for the elbow construction. Both bones keep their
 * length all the way to the end of the sweep. The cuff can bend over the hand. */
export function rigScull(){
  const body=new Vector3(),rotation=new Quaternion(),angles=new Euler()
  const palm=new Vector3(),shaft=new Vector3(),elbow=new Vector3(),forearm=new Vector3()
  const line=new Vector3(),across=new Vector3(),invert=new Quaternion()
  function solve(t:number,stroke:number,power:number){
    const swing=stroke/.19,c=Math.cos(stroke),s=Math.sin(stroke)
    const fall=.004*Math.sin(t*2)-.033-.013*swing*swing
    rotation.setFromEuler(angles.set(-.044-.023*power,-.023+.103*swing,-.061*swing))
    // Revolve about the pelvis. Both shod feet remain planted.
    body.copy(hip).applyQuaternion(rotation).multiplyScalar(-1).add(hip)
    body.x+=swing*.034;body.y+=fall
    invert.copy(rotation).invert()
    palm.set(-.15-.096*c+.927*s,2.226,1.76-.096*s-.927*c)
    palm.x-=stern[0];palm.y-=stern[1];palm.z-=stern[2]
    palm.applyAxisAngle(yAxis,-quarter).sub(body).applyQuaternion(invert)
    shaft.set(.105*c-s,-.69,.105*s+c).normalize().applyAxisAngle(yAxis,-quarter).applyQuaternion(invert)
    line.copy(palm).sub(anchor)
    const reach=line.length()
    line.multiplyScalar(1/reach)
    const along=(upper*upper-lower*lower+reach*reach)/(2*reach)
    const height=Math.sqrt(Math.max(0,upper*upper-along*along))
    across.set(-.83,-1,.15)
    across.addScaledVector(line,-across.dot(line)).normalize()
    elbow.copy(anchor).addScaledVector(line,along).addScaledVector(across,height)
    forearm.copy(palm).sub(elbow)
    return .863+fall
  }
  return {solve,body,rotation,palm,shaft,elbow,forearm,anchor}
}
