/** Assemble the optional static exhibition beside the SDK. No network or hosting step. */
import {readFile,writeFile,cp,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'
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
const {outputFiles}=await build({entryPoints:[join(root,'src/scenes.ts')],format:'esm',write:false,bundle:true})
const {shots}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const artwork={},lenses={},films={},sizes={}
const copy=async(from,to,sha)=>{
  const buf=await read(from)
  assert.equal(digest(buf),sha,from)
  await writeFile(join(target,to),buf)
}
await mkdir(join(target,'plates'),{recursive:true})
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
  let shot=true
  if(study&&!manifest[file]&&id==='arch'){
    // Only used to test the page while the clean-light render is running.
    const rec=await json('../build/maps/J70/poster.json')
    await copy('../build/maps/J70/poster.webp','assets/'+file,rec.files.poster.sha256)
    shot=false
  }else assert.ok(manifest[file],file)
  artwork[id]={name,scene,description,shot,src:'./assets/'+file}
}
for(const [id,name,description] of [
  ['sign','承霁殿','抬头看重檐下的一方匾额，朱柱与蓝绿彩画分出明暗。'],
  ['crown','引凤','近看檐脊上的引凤与走兽，沿釉面寻找残雪的边界。'],
  ['walking','御桥霏雪','青衣人撑伞过桥。飞雪里的一点朱红，与远处的宫墙相接。']
])artwork[id]={name,description,scene:'snow',shot:false,src:'./plates/'+id+'.webp'}
for(const suffix of ['-light','']){
  const costs=Object.entries(shots).flatMap(([id,s])=>{
    const name=s.scene+'/'+id
    if(!artwork[id].shot)return []
    return [['','glb'],['-front','webp'],['-back','webp']].reduce((sum,[side,ext])=>
      sum+manifest[name+side+suffix+'.'+ext].bytes,id==='axis'?manifest['snow/flock.bin'].bytes:0)
  })
  assert.ok(costs.length===(study?Object.values(artwork).filter(p=>p.shot).length:6))
  sizes[suffix?'light':'standard']=[Math.min(...costs),Math.max(...costs)].map(n=>(n/1e6).toFixed(2)).join('–')+' MB'
}
async function movie(id,title,directory){
  const record=await json(directory+'/check.json')
  const src=directory+'/'+record.video
  const dest='films/'+id+'.mp4'
  await copy(src,dest,record.sha256)
  const video=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',join(target,dest)]).toString())
  assert.equal(video.streams.length,1)
  const {width,height,nb_frames,codec_name,pix_fmt,avg_frame_rate}=video.streams[0]
  assert.deepEqual([codec_name,pix_fmt],['h264','yuv420p'])
  const [n,d]=avg_frame_rate.split('/').map(Number)
  assert.equal(record.count,Number(nb_frames))
  assert.equal(record.fps,n/d)
  films[id]={title,width,height,src:'./'+dest,frames:record.count,fps:record.fps,seconds:record.count/record.fps,sha256:record.sha256}
}
await mkdir(join(target,'films'),{recursive:true})
if(study)await movie('reel','雁过宫门 · 七秒试片','../evidence/motion/S70')
else{
  await movie('reel','观止·山河','../showcase/films/reel')
  for(const [key,id] of Object.entries({A:'axis',B:'gallery',C:'lantern',J56:'stern',J82:'arch'})){
    await movie(id,artwork[id].name,'../showcase/films/'+key)
  }
}
const catalog={artwork,lenses,sizes,films}
await writeFile(join(target,'catalogue.js'),Object.entries(catalog).map(
  ([name,value])=>'export const '+name+'='+JSON.stringify(value)+'\n').join(''))
for(const name of ['index.html','folio.css','folio.js','mark.svg'])await cp(join(root,'site',name),join(target,name))
console.log('Exhibition',study?'proof':'final',Object.keys(artwork).length,'prints',Object.keys(films).length,'films',sizes)
