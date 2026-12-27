import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:"export * from './route';export * from './progress';export * from './echo-bank';export * from './echo-lens';export * from './boat'",resolveDir:root},bundle:true,format:'esm',write:false})
const {SnowBell,Progress,Listening,Skiff,listeningLens,nameplates,reaches,journalKey,journeyKey}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const compare=new Listening()
for(const invalid of ['near','0','length','constructor','',null,{},['far'],true,'<svg>'])assert(!compare.pick(invalid))
assert(!compare.focus)
assert(compare.pick('far'))
assert(compare.pick('far'))
assert(!compare.kept)
assert(compare.pick('bow'))
assert.equal(compare.kept,'bow')
assert(compare.pick('far'))
assert.equal(compare.kept,'far')
const p=new Progress(),book=new SnowBell(p)
for(const id of ['boat','bell','catkin'])p.award(id)
p.completeStudy('catkin','line12')
for(const at of ['far','bow','crossing','far',undefined]){
  book.start()
  assert(!book.reach)
  assert(book.read('boat',1,false))
  assert(!book.listen('silent',true,at))
  assert(book.board('boat'))
  assert(!book.listen('silent',false,at))
  assert(!book.listen('exists',true,at))
  assert(!book.listen('sound',true,'__proto__'))
  assert(!book.read('bell',1,true))
  assert(book.listen('silent',true,at))
  if(at){assert(p.keepSound(at));assert.equal(new Progress().data.reach,at)}
  assert(book.listen('sound',true))
  assert.equal(new SnowBell(new Progress()).reach,at)
  assert(book.read('bell',1,true))
  assert(book.read('catkin',1,false))
  assert(book.finish('line12'))
  assert.equal(new SnowBell(new Progress()).editions[0].reach,at)
}
assert.equal(book.lines.length,1)
assert.deepEqual(book.editions.map(e=>e.reach),[undefined,'far','crossing','bow'])
const tamper=(k,fields)=>store.set(k,JSON.stringify({...JSON.parse(store.get(k)),...fields}))
tamper(journalKey,{reach:'<style>'})
tamper(journeyKey,{reach:{obj:true},works:[{verse:'line12',reach:'<iframe>'}]})
assert(!new Progress().data.reach)
const b=new SnowBell(new Progress())
assert(!b.reach)
assert.deepEqual(b.editions,[{verse:'line12'}])
new Progress().clear()
assert(!p.keepSound('far'))
assert(!new Progress().data.reach)
const devices=[[1920,1080],[1440,900],[1366,768],[1280,800],[768,1024],[430,932],[393,852],[390,844],[375,812],[360,740],[320,568],[844,390],[640,360],[568,320],[474,320],[390,346]]
let frames=0,min=Infinity
for(const z of [1.64,1,.3,-.05,-1,-3,-4.49,-4.51,-6,-8,-9.7,-10]){
  for(const steer of [-1,-.5,0,.5,1]){
    const boat=new Skiff('boat')
    boat.z=z
    for(let i=0;i<15;i++)boat.update(.04,steer,0)
    assert(boat.bell)
    const lens=listeningLens(boat)
    for(const [w,h] of devices){
      frames++
      lens.aim(w/h)
      const boxes=[],delta=nameplates(lens.marks,w)
      for(const key of reaches){
        const x=lens.marks[key].x*w+delta[key],y=lens.marks[key].y*h,bw=h<=520?68:76,bh=h<=520?45:53
        const ctx=[w,h,z,steer,key,Math.round(x),Math.round(y)].join(' ')
        assert(x>bw/2&&x<w-bw/2&&y>bh&&y<h-73,ctx)
        for(const other of boxes){
          const clearance=Math.max(Math.abs(other.x-x)-bw,Math.abs(other.y-y)-bh)
          if(clearance<min)min=clearance
          assert(clearance>=0,ctx+' vs '+JSON.stringify(other))
        }
        boxes.push({x,y})
      }
    }
    lens.dispose()
  }
}
console.log('OK three hearing positions, reload, concurrent reset, old poem and four editions,',frames,'poses, minimum gap',min.toFixed(2))
