import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const source="export * from './encounter';export * from './resident';export * from './navigation';export * from './places'"
const bundle=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {Resident,Walker,meet,distance,direct,landmarks,lands,walkable}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const land=process.env.LAND||'river'
const destinations=[lands[land].spawn,...landmarks[land].map(l=>l.pos)]
let cases=0,miss=0
for(const start of destinations){
  for(const quiet of [false,true]){
    const w=new Walker(land),c=new Resident(land)
    for(let sec=0;sec<64;sec+=2){
      Object.assign(w,start)
      for(let n=0;n<20;n++)c.update(.1,w)
      assert(walkable(land,w.x,w.z))
      const pos={x:c.x,z:c.z}
      const mark=meet(w,c)
      assert(mark&&direct(land,mark.pos,c))
      assert(w.go(mark.pos,mark))
      c.invited=true
      let gap=Infinity
      for(let i=0;i<1400&&(w.turning||w.route.length);i++){
        const dt=.05
        w.update(dt,0,0)
        c.update(dt,w,quiet)
        gap=Math.min(gap,distance(w,c))
      }
      c.invited=false
      assert.equal(w.arrived,mark)
      if(distance(w,c)>2.7||gap<.73||!direct(land,c,w)){
        if(miss<4)console.log('miss',start,sec,pos,mark.pos,[c.x,c.z],distance(w,c),gap)
        miss++
      }
      cases++
    }
  }
}
console.log('Meet on foot',land,{cases,miss})
assert.equal(miss,0)
