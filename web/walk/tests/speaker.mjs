import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {Vector3,MeshBasicMaterial,PerspectiveCamera} from 'three'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const src=fileURLToPath(new URL('../src/',import.meta.url))
const source=['navigation','places','directions','encounter','neighbour','speaker-view'].map(s=>"export * from './"+s+"'").join(';')
const bundle=await build({stdin:{contents:source,resolveDir:src},format:'esm',bundle:true,write:false})
const {Walker,neighbour,heading,meet,directions,frameSpeaker,direct,distance}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const sizes=['320x568','360x740','375x667','390x844','430x932','768x1024','1024x768','1280x800','1440x900','1920x1080','568x320','667x375','844x390','540x520','960x521','800x600']
const windows=sizes.map(s=>{
  const [w,h]=s.split('x').map(Number)
  // In CSS a wide dialog has a 6vw right margin. On phones reserve the
  // full two-line reply and both buttons, including their bottom margin.
  const right=w>=540&&h<=520?w-16-Math.min(390,.49*w):w>=960&&w/h>=1.25?w-Math.min(422,.36*w)-.06*w:w
  return {w,h,right,bottom:right===w?h-(w<350?277:254):h,margin:Infinity,samples:0,smallestFace:Infinity}
})
const report={stops:0,stances:0,poses:0,checks:0,vertices:0,windows}
const v=new Vector3()
for(const land of ['river','snow']){
  const snow=land==='snow',npc=neighbour(new MeshBasicMaterial(),land),a=npc.actor
  a.settle(new Walker(land))
  for(const stop of a.stops){
    report.stops++
    Object.assign(a,{x:stop.x,z:stop.z,working:0,activity:'talk'})
    const w=new Walker(land),mark=meet(w,a)
    assert(mark)
    const d=distance(a,mark.pos)
    for(const dist of [d,1.381,2.309]){
      const q={x:a.x+(mark.pos.x-a.x)*dist/d,z:a.z+(mark.pos.z-a.z)*dist/d}
      if(!direct(land,a,q)){assert.notEqual(d,dist);continue}
      Object.assign(w,q,{eyes:true})
      assert(distance(meet(w,a).pos,q)<.001)
      a.face=heading(a,w)
      report.stances++
      const lenses=windows.map(r=>{
        const {w:width,h:height}=r
        const lens=new PerspectiveCamera(width/height<.78?67:59,width/height,.05,120)
        lens.zoom=2.3
        lens.position.set(w.x,w.y+1.596,w.z)
        lens.rotation.set(-.119,-heading(w,a),0,'YXZ')
        lens.updateMatrixWorld()
        const pose=lens.matrixWorld.clone()
        frameSpeaker(lens,new Vector3(a.x,a.y+1.36,a.z),width,height)
        lens.updateMatrixWorld()
        assert(pose.equals(lens.matrixWorld))
        return lens
      })
      for(const id of snow?['drum','catkin']:['tea','bell']){
        const way=directions(w,id)
        assert(way)
        for(const amount of [0,.29,.51,.75,1]){
          report.poses++
          npc.show(lenses[0],w,true,{way,amount})
          assert(npc.group.visible)
          npc.group.updateMatrixWorld()
          const mesh=npc.group.children.find(o=>o.visible&&o.geometry.attributes.ink)
          const {position,ink}=mesh.geometry.attributes,colour=ink.array
          const points=[]
          // Select the winter gloves (exclude boots), bare hands and face
          // from the animated, merged costume. No proxy joint coordinates.
          let face=0,hands=0
          for(let i=0;i<position.count;i++){
            const rgb=colour[i*4]*65536+colour[i*4+1]*256+colour[i*4+2]
            const y=position.getY(i)
            if(y<.5||!(snow?(rgb===0x33272a||rgb===0xc38961):rgb===0xe3af88))continue
            const head=y>1.45&&Math.abs(position.getX(i))<.19
            if(head)face++
            else hands++
            points.push({p:new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld),head})
          }
          assert(face>25&&hands>50,[id,face,hands])
          for(const [i,lens] of lenses.entries()){
            const r=windows[i]
            let minY=Infinity,maxY=-Infinity
            for(const {p,head} of points){
              v.copy(p).project(lens)
              assert(v.z>-1&&v.z<1)
              const x=(v.x+1)*.5*r.w,y=(1-v.y)*.5*r.h
              r.margin=Math.min(r.margin,x,y,r.right-x,r.bottom-y)
              if(head){minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
            }
            r.smallestFace=Math.min(r.smallestFace,maxY-minY)
            report.vertices+=points.length
            report.checks++;r.samples++
          }
        }
      }
    }
  }
}
assert.equal(report.stops,13)
assert(report.stances>=26)
console.table(windows)
for(const r of windows){
  assert(r.margin>=4,JSON.stringify(r))
  assert(r.smallestFace>=14,JSON.stringify(r))
}
const out=resolve(process.env.OUT||'.artifacts/walk/speaker')
await mkdir(out,{recursive:true})
await writeFile(out+'/speaker.json',JSON.stringify(report))
console.log('OK first-person replies',report.stances,report.checks,report.vertices)
