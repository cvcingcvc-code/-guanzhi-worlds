import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const contents="export * from './boat';export * from './landing';export * from './gait';export * from './scull';export * from './places';export * from './navigation'"
const bundle=await build({stdin:{contents,resolveDir},bundle:true,write:false,format:'esm'})
const {Passage,transit,slip,stern,docks,headway,walkable,findPin,nearPin,path,boardTop,bend}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
let slides=0,frames=0,gap=-Infinity,stretch=0,penetration=0,contacts=0,largest=0
for(const port of ['boat','canal']){
  const end=slip(port)
  assert(walkable('river',end.x,end.z))
  assert.equal(nearPin('river',end)?.id,port)
  assert(path('river',findPin(port).pos,end).length)
  for(const aboard of [true,false])for(const bob of [-.024,0,.024]){
    const arm=new Passage(port,aboard,aboard?1.56:-.244)
    const board=stern[1]-.617+bob
    const a=transit(arm,board,stern[0],stern[2])
    let last=a,previous=new Map()
    for(let i=0;i<=480;i++){
      const p=transit(arm,board,stern[0],stern[2])
      const {hips,left,right}=p.gait,c=Math.cos(p.face),s=Math.sin(p.face)
      frames++
      assert(Math.abs(p.x-last.x)<.022)
      assert(Math.abs(p.y-last.y)<.019)
      assert(Math.abs(p.face-last.face)<.157)
      assert(!left.lift||!right.lift)
      for(const foot of [left,right]){
        const k=bend(hips,foot)
        stretch=Math.max(stretch,k.length-.431)
        const x=p.x+c*foot.x-s*foot.z
        const y=p.y+foot.y
        const deck=Math.abs(docks[port].x)+.521
        const surface=Math.abs(x)>5.34?.68:Math.abs(x)>deck?boardTop:board
        if(foot.lift<1e-8){
          gap=Math.max(gap,Math.abs(y-surface))
          contacts++
          const old=previous.get(foot.x)
          if(old&&old.i===i-1&&arm.t>.19&&arm.t<.82){
            slides++
            largest=Math.max(largest,Math.abs(x-old.x))
          }
          previous.set(foot.x,{x,i})
        }
        for(const offset of [0,.055,.145,.204,-.093]){
          const toe=Math.abs(x+s*offset)
          if(toe<5.34&&toe>deck)penetration=Math.max(penetration,boardTop-y)
        }
      }
      last=p
      arm.advance(headway/480)
    }
    assert(Math.abs(last.x-(aboard?docks[port].x+stern[0]:end.x))<.001)
    assert(Math.abs(last.y-(aboard?board:.68))<.001)
    assert.equal(arm.advance(0),true)
  }
}
console.log({frames,contacts,slides,largest,gap,stretch,penetration})
assert(largest<.001,'planted foot sliding')
assert(gap<.004,'stance foot off the plank')
assert(stretch<.0001,'shin stretched')
assert(penetration<.012,'swing foot crossed the plank')
