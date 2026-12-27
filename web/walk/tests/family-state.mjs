import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('../src/',import.meta.url))
const r=await build({stdin:{contents:['family','path-memory','progress','night','prop-view'].map(k=>'export * from "./'+k+'"').join(';')+';export {Group,Mesh,BoxGeometry,PerspectiveCamera,Vector3} from "three"',resolveDir:dir},format:'esm',bundle:true,write:false})
const {Group,Mesh,BoxGeometry,PerspectiveCamera,Vector3,fitObject,heritage,recording,isLens,Progress,PathMemory,unpackPath,visits,chapters,topics,suggested,isThought,address}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].contents).toString('base64'))
const slots=new Map()
let deny=false
globalThis.localStorage={
  getItem:k=>slots.get(k)??null,removeItem:k=>slots.delete(k),
  setItem:(k,v)=>{if(deny)throw Error('quota');slots.set(k,v)}
}
const open=(spec=heritage)=>new PathMemory(spec,new Progress())
const seen=new Set(),notes=new Set()
for(const lens of topics){
  const itinerary=visits(lens)
  assert(isLens(lens))
  assert.equal(itinerary.length,3)
  assert.deepEqual([...itinerary].sort(),['letter','tea','terrace'])
  seen.add(itinerary.join('-'))
  for(const s of suggested[lens])assert(isThought(s))
  for(const id of itinerary){
    const card=chapters[id]
    assert.equal(card.source.stage.pin,id)
    assert(card.source.source.links[0].startsWith('https://github.com/'))
    assert.equal(card.actions.length,card.choice.length)
    assert.equal(card.actions.length,card.comment.length)
  }
  for(let n=0;n<27;n++){
    let book=open()
    assert(!book.resume(false))
    assert(book.resume(false,lens))
    const choices=[n%3,Math.floor(n/3)%3,Math.floor(n/9)]
    for(const [i,pick] of choices.entries()){
      assert.equal(book.pin,itinerary[i])
      assert(!book.seal(i,3,false))
      assert(!book.finish('未成稿'))
      assert(book.seal(i,2,false))
      assert(book.reconsider(i))
      assert(book.seal(i,pick,i===1))
      book.pause()
      book=open()
      assert.equal(book.draft.lens,lens)
      assert.equal(book.pending,pick)
      assert(!book.resume(false,topics.find(l=>l!==lens)))
      assert(book.resume(false))
      assert(book.accept(i))
      assert(!book.accept(i))
    }
    assert(book.complete)
    assert(!book.finish('<b>'))
    assert(!book.finish(''))
    assert(book.finish('请先听彼此说完'))
    const work=open().works[0]
    assert.deepEqual(work,{picks:choices,lens,paper:true,line:'请先听彼此说完'})
    notes.add(address(work))
  }
}
assert.equal(seen.size,5);assert.equal(notes.size,135)
assert.equal(open().works.length,135)
const first=open(),other=open()
assert(first.resume(true,'gift'))
assert(!other.resume(true,'practice'))
assert(other.resume(false))
assert(first.seal(0,2,true))
assert(!other.seal(0,1,false))
assert.equal(other.pending,2)
assert(other.resume(false,'freedom',true))
assert(!first.accept(0))
assert.equal(first.pin,'tea')
assert.equal(first.works.length,135)
const diary=open(recording)
assert(!diary.resume(true,'gift'))
assert(diary.resume(true))
assert(first.sync()===false)
assert(diary.seal(0,0,true))
assert.equal(first.pending,undefined)
new Progress().clear()
assert(first.sync()&&diary.sync())
assert.equal(first.works.length,0)
assert.equal(diary.pending,undefined)
for(const lens of ['toString','__proto__',null,'<a>',false,[],{},'','UNKNOWN']){
  assert(!isLens(lens))
  assert.throws(()=>unpackPath(JSON.stringify({version:1,draft:{picks:[1],paper:true,lens},works:[]}),undefined,heritage))
}
slots.set(first.key,'broken')
const broken=open()
assert(!broken.local&&broken.damaged)
assert(broken.resume(false,'gift'))
assert.equal(slots.get(first.key),'broken')
broken.clear()
deny=true
assert(broken.resume(true,'practice')&&!broken.local)
assert(broken.seal(0,0,true))
deny=false
assert(broken.accept(0))
assert.equal(open().index,1)
const root=new Group()
const box=new Mesh(new BoxGeometry(2.87,.127,1.53))
const hinge=new Group()
hinge.position.set(0,.16,-.75)
box.position.set(0,.07,.75)
hinge.add(box);root.add(hinge)
root.add(new Mesh(new BoxGeometry(2.86,.35,1.5)))
let checks=0,worst=0
for(const aspect of [1,1.25,1.75,2,2.3,3.16]){
  const camera=new PerspectiveCamera(30,aspect,.1,50)
  for(const angle of [-.92,-.46,.14,.46,.92])for(const pitch of [.23,.49,.72,1,1.43])for(let i=0;i<=10;i++){
    root.rotation.set(pitch,angle,0,'YXZ')
    hinge.rotation.x=-1.93*i/10
    fitObject(root,camera,Math.max(4.71,7.12/aspect))
    camera.updateMatrixWorld()
    root.traverse(item=>{
      if(!(item instanceof Mesh))return
      const points=item.geometry.attributes.position
      for(let k=0;k<points.count;k++){
        const v=new Vector3().fromBufferAttribute(points,k).applyMatrix4(item.matrixWorld).project(camera)
        worst=Math.max(worst,Math.abs(v.x),Math.abs(v.y))
        assert(v.z<1&&v.z>-1)
      }
    })
    checks++
  }
}
assert(worst<.91)
console.log('OK',seen.size,'perspectives',notes.size,'distinct letters, drafts, conflicts, separate stories, reset, quota, views',checks,'extent',worst)
