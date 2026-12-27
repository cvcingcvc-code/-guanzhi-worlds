import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const pkg=await build({stdin:{contents:['curation/schema','curation/sample','curation/session','places','navigation','archive/knowledge','progress','route','path-memory'].map(f=>'export * from "./'+f+'"').join(';'),resolveDir},write:false,bundle:true,format:'esm'})
const {water,one,sheet,Itinerary,knowledge,Walker,mechanics,Progress,SnowBell,PathMemory,recording,heritage}=await import('data:text/javascript;base64,'+Buffer.from(pkg.outputFiles[0].contents).toString('base64'))
let paths=0
for(const k of knowledge)for(const task of Object.keys(mechanics))for(const first of ['a','b']){
  const d=one(k);d.stops[0].task=task
  const tour=new Itinerary(sheet(d)),pin=tour.pin,w=new Walker(pin.land)
  assert(!tour.reached(w))
  assert(w.go(pin.pos,pin))
  let frames=0
  while(w.route.length&&frames++<750){assert(!tour.reached(w));w.update(1/30,0,0)}
  assert(tour.reached(w))
  assert(!tour.reached({...w,land:pin.land==='river'?'snow':'river'}))
  assert(!tour.reached({...w,x:pin.pos.x+pin.reach+.03}))
  assert(!tour.record(false))
  const next=first==='a'?'b':'a'
  tour.select(first)
  const order=['order','reverse'].includes(task),open=task==='open'
  if(order){
    assert(!tour.record(false))
    tour.select(first)
    assert(!tour.record(false))
    tour.select(next)
  }
  assert.equal(tour.trial,first)
  const correct=open||(['first','order'].includes(task)?first==='a':first==='b')
  assert.equal(tour.valid,correct)
  assert.equal(tour.record(false),correct)
  if(!correct){
    assert.equal(tour.answers.length,0)
    tour.retry();tour.select(next);if(order)tour.select(first)
    assert(tour.record(false))
  }
  assert.deepEqual(tour.answers,[{first:correct?first:next,paper:false}])
  assert(tour.done&&!tour.record(true)&&!tour.reached(w))
  tour.reset()
  assert(!tour.done&&tour.reached(w));paths++
}
const sample=new Itinerary(water())
for(const s of ['a','b','a']){
  sample.select(s)
  if(sample.order)sample.select('b')
  assert(sample.record(sample.index===1))
}
assert.deepEqual(sample.answers.map(a=>a.paper),[false,true,false])
let storage=0
Object.defineProperty(globalThis,'localStorage',{get(){storage++;throw Error('no session storage')}})
const p=new Progress(true),route=new SnowBell(p)
p.checkpoint('river',new Walker('river').pose())
route.start();route.clear();p.clear();p.save()
for(const profile of [recording,heritage]){
  const privateRoute=new PathMemory(profile,p);privateRoute.resume(false);privateRoute.clear()
}
assert.equal(storage,0)
console.log('OK',paths,'journeys via authored stations, five mechanics, wrong answers, order, reach and isolated progress')
