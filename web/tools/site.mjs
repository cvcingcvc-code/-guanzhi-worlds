/** Assemble the optional static exhibition beside the SDK. No network or hosting step. */
import {readFile,writeFile,cp,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {assemble} from './parts_site.mjs'
import {shots} from './catalog.mjs'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('..',import.meta.url))
const study=process.argv.includes('--study')
const target=join(root,study?'study':'exhibition')
const read=file=>readFile(join(root,file))
const json=async file=>JSON.parse(await read(file))
const digest=buf=>createHash('sha256').update(buf).digest('hex')
const manifest=await json('dist/manifest.json')
const plates=await json('../evidence/web/plates.json')
const font=await json('../evidence/web/lettering.json')
const artwork={},lenses={},films={},studies={},sizes={}
const copy=async(from,to,sha)=>{
  const buf=await read(from)
  assert.equal(digest(buf),sha,from)
  await writeFile(join(target,to),buf)
}
await mkdir(join(target,'plates'),{recursive:true})
await assemble(join(target,'parts'))
for(const file of ['index.js','viewer.css','manifest.json','THIRD_PARTY.md','embed.html','embed.js','example.html','example.js','example.css']){
  await cp(join(root,'dist',file),join(target,file))
}
for(const scene of ['snow','river'])await mkdir(join(target,'assets',scene),{recursive:true})
for(const [name,entry] of Object.entries(manifest))await copy('dist/assets/'+name,'assets/'+name,entry.sha256)
for(const [file,record] of Object.entries({...plates.files,'title.woff':font})){
  const path='plates/'+file
  await copy(path,path,record.sha256)
}
for(const pair of plates.alignment){
  const name=pair.key.split('-')[0]
  if(lenses[name]!==undefined)assert.equal(lenses[name],pair.lens)
  lenses[name]=pair.lens
}
for(const [id,entry] of Object.entries(shots)){
  const {name,description,scene}=entry
  const file=scene+'/'+id+'.webp'
  assert.ok(manifest[file],file)
  artwork[id]={name,scene,description,shot:true,src:'./assets/'+file}
}
for(const [id,name,description,scene] of [
  ['bend','水巷回望','从楼上回望，河边的橘筐、封火墙与远山围出一道弯水。','river'],
  ['landing','一橹近岸','蓝印花布垂在楼外。橹叶划开灯影，船正靠近石阶。','river'],
  ['sign','承霁殿','抬头看重檐下的一方匾额，朱柱与蓝绿彩画分出明暗。'],
  ['crown','引凤','近看檐脊上的引凤与走兽，沿釉面寻找残雪的边界。'],
  ['walking','御桥霏雪','青衣人撑伞过桥。飞雪里的一点朱红，与远处的宫墙相接。']
])artwork[id]={name,description,scene:scene??'snow',shot:false,src:'./plates/'+id+'.webp'}
for(const suffix of ['-light','']){
  const costs=Object.entries(shots).flatMap(([id,s])=>{
    const name=s.scene+'/'+id
    if(!artwork[id].shot)return []
    const parts=[['','glb'],['-front','webp'],['-back','webp']]
    if(s.detail)parts.push(['-detail','webp'])
    return parts.reduce((sum,[side,ext])=>
      sum+manifest[name+side+suffix+'.'+ext].bytes,(id==='axis'?manifest['snow/flock.bin'].bytes:0)+(s.clouds?manifest[name+'-sky.webp'].bytes:0))
  })
  assert.equal(costs.length,Object.keys(shots).length)
  sizes[suffix?'light':'standard']=[Math.min(...costs),Math.max(...costs)].map(n=>(n/1e6).toFixed(2)).join('–')+' MB'
}
async function movie(id,title,directory,collection=films){
  const record=await json(directory+'/check.json')
  const src=directory+'/'+record.video
  const dest='films/'+id+'.mp4'
  await copy(src,dest,record.sha256)
  const video=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',join(target,dest)]).toString())
  const audio=id==='reel'&&!study
  assert.deepEqual(video.streams.map(s=>s.codec_type),audio?['video','audio']:['video'])
  if(audio){
    const sound=video.streams[1]
    assert.deepEqual([sound.codec_name,sound.channels,Number(sound.sample_rate)],['aac',2,48000])
    assert.ok(Math.abs(Number(sound.start_time))<.001)
    assert.ok(Math.abs(Number(sound.duration)-record.count/record.fps)<.022)
    assert.equal(record.audio.codec_name,sound.codec_name)
  }
  const {width,height,nb_frames,codec_name,pix_fmt,avg_frame_rate}=video.streams[0]
  assert.deepEqual([codec_name,pix_fmt],['h264','yuv420p'])
  const [n,d]=avg_frame_rate.split('/').map(Number)
  assert.equal(record.count,Number(nb_frames))
  assert.equal(record.fps,n/d)
  collection[id]={title,width,height,audio,src:'./'+dest,frames:record.count,fps:record.fps,seconds:record.count/record.fps,sha256:record.sha256}
}
await mkdir(join(target,'films'),{recursive:true})
if(study)await movie('reel','雁过宫门 · 七秒试片','../evidence/motion/S70')
else{
  await movie('reel','观止·山河','../showcase/films/reel')
  for(const [key,id] of Object.entries({A:'axis',B:'gallery',C:'lantern',J90:'tea',J134:'arch',J133:'stern'})){
    await movie(id,artwork[id].name,'../showcase/films/'+key)
  }
}
for(const [id,title] of [['joinery','明间拆解'],['skiff','乌篷船拆解']]){
  const folder='../showcase/films/studies/'+id
  if(study){
    try{await read(folder+'/check.json')}catch(e){if(e.code==='ENOENT')continue;throw e}
  }
  await movie(id,title,folder,studies)
  assert.equal(studies[id].frames,48)
  assert.equal(studies[id].fps,24)
}
// This is a separate film with six frame-accurate chapters. Keep it out of the main reel.
const processDir=study?'../evidence/motion/making/E05/trial':'../showcase/films/making'
const processProof=await json(processDir+'/check.json')
const cuts=[0,96,192,288,384,480]
assert.deepEqual(processProof.chapter_starts,cuts)
assert.equal(processProof.study,study)
assert.equal(processProof.timestamps,'exact')
assert.equal(processProof.all_starts_keyframes,true)
assert.equal(processProof.plan,digest(await read(processDir+'/plan.json')))
await movie('process',study?'双景拆解 · 试剪':'双景拆解',processDir,studies)
const processFilm=studies.process
assert.deepEqual([processFilm.frames,processFilm.fps,processFilm.width,processFilm.height],[576,24,1280,720])
const titles=['京华灰模','明间构件','朱漆炉铜','江南灰模','乌篷构件','紫砂油篾']
processFilm.chapters=cuts.map((frame,i)=>({second:frame/processFilm.fps,label:titles[i]}))
const catalog={artwork,lenses,sizes,films,studies}
await writeFile(join(target,'catalogue.js'),Object.entries(catalog).map(
  ([name,value])=>'export const '+name+'='+JSON.stringify(value)+'\n').join(''))
for(const name of ['index.html','folio.css','folio.js','mark.svg'])await cp(join(root,'site',name),join(target,name))
console.log('Exhibition',study?'proof':'final',Object.keys(artwork).length,'prints',Object.keys(films).length,'films',sizes)
