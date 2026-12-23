import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const result=await build({stdin:{contents:"export * from './navigation'; export * from './gait'",resolveDir},bundle:true,write:false,format:'esm'})
const {Walker,bend,stride,support}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
let tested=0,over=0,contact=0,still=0
for(const [land,x,z,face] of [['snow',0,9,0],['snow',0,-7.6,0],['snow',0,-13.2,Math.PI],['river',-5.47,-4.5,Math.PI/2],['river',5.47,19,-Math.PI/2]]){
  const w=new Walker(land)
  const s=Math.sin(face),c=Math.cos(face),last=new Map()
  const travel=land==='snow'?5.65:10.93
  for(let d=0;d<travel;d+=.013){
    Object.assign(w,{face,x:x+s*d,z:z-c*d,speed:3.15,steps:d})
    const {hips,left,right}=stride(w)
    let lowest=Infinity
    for(const p of [left,right]){
      const k=bend(hips,p)
      assert(Math.abs(k.y-(hips-k.length*(Math.cos(k.thigh)+Math.cos(k.calf))))<1e-6)
      assert(Math.abs(k.z+k.length*(Math.sin(k.thigh)+Math.sin(k.calf)))<1e-6)
      assert(k.thigh>=k.calf)
      const wx=w.x+p.x*c-p.z*s,wz=w.z+p.x*s+p.z*c
      over=Math.max(over,k.length/.431-1)
      const gap=w.y+p.y-support(land,wx,wz)
      lowest=Math.min(lowest,gap)
      if(z===9&&p.lift<1e-8){
        const prev=last.get(p.x)
        if(prev&&d-prev.d<.015){
          assert(Math.abs(wz-prev.wz)<1e-7,'planted sole must stay still')
          still++
        }
        last.set(p.x,{wz,d})
      }
      tested++
    }
    if(lowest<.018)contact++
    assert(lowest<.142,'two airborne feet')
  }
}
assert(still>350&&contact>tested*.38)
console.log('IK samples',tested,'frames with contact <18mm',contact,'fixed stance intervals',still,'max joint extension',over)
assert(over<.05)
