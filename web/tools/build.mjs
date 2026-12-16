import {build} from 'esbuild'
import {shots,confirmLayer} from './catalog.mjs'
import {cp,readFile,writeFile,mkdir,access,stat} from 'node:fs/promises'
import {dirname,resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const out=join(root,'dist')
const partial=process.argv.includes('--study')
const content=path=>readFile(join(root,path))
const json=async path=>JSON.parse(await content(path))
const checksum=data=>createHash('sha256').update(data).digest('hex')
const entries=new Map()
for(const [key,shot] of Object.entries(shots)){
  const id=shot.source,stem=shot.scene+'/'+key
  const get=name=>json('../evidence/web/geometry/'+id+'/'+name+'.json')
  if(partial&&!(await stat(join(root,'assets',stem+'.webp')).catch(()=>null)))continue
  const snapshot=await json('../docs/snapshots/'+id+'.json')
  for(const k of ['fine','light']){
    const mesh=await get(k)
    if(mesh.source!==snapshot.sha256||mesh.project!==id||mesh.quality!==k)throw new Error(id+' mesh')
    entries.set(stem+(k==='light'?'-light':'')+'.glb',mesh)
  }
  for(const k of ['front','back','poster',...(shot.detail?['detail']:[]),...(shot.clouds?['sky']:[])]){
    const map=await get(k)
    if(map.asset!==snapshot.sha256||map.project!==id||map.frame!==84)throw new Error(id+' texture')
    confirmLayer(shot,k,map)
    for(const key of ['poster','sky'].includes(k)?[k]:[k,k+'-light'])
      entries.set(stem+(key==='poster'?'':'-'+key)+'.webp',map.files[key.replace('detail','back')])
  }
}
entries.set('snow/flock.bin',await json('../evidence/web/flock/flock.json'))
const manifest={}
await mkdir(out,{recursive:true})
for(const [name,record] of entries){
  const buf=await content('assets/'+name)
  const sha256=checksum(buf)
  if(!record||sha256!==record.sha256||buf.length!==record.bytes)throw new Error('Incorrect asset '+name)
  manifest[name]={bytes:buf.length,sha256}
  await mkdir(dirname(join(out,'assets',name)),{recursive:true})
  await writeFile(join(out,'assets',name),buf)
}
await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
const result=await build({
  absWorkingDir:root,
  entryPoints:['src/index.ts','src/viewer.css'],
  loader:{'.wasm':'binary'},minify:true,format:'esm',platform:'browser',target:'es2022',bundle:true,
  legalComments:'eof',metafile:true,outdir:out
})
for(const [name,info] of Object.entries(result.metafile.outputs))console.log(name,info.bytes)
if(!partial)for(const stem of ['index','scenes']){
  const file=stem+'.d.ts'
  await cp(join(root,'.artifacts/types',file),join(out,file))
}
const files=['embed.html','embed.js','THIRD_PARTY.md','example.html','example.js','example.css']
for(const name of files)await cp(join(root,name),join(out,name))
await cp(join(root,'example.html'),join(out,'index.html'))
console.log(entries.size,'verified assets. Combined bytes',Object.values(manifest).reduce((n,f)=>n+f.bytes,0))
