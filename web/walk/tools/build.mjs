import {build} from 'esbuild'
import {mkdir,rm,copyFile,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {cook} from './models.mjs'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const out='walk-dist'
if(!process.argv.includes('--quick'))await rm(out,{recursive:true,force:true})
await mkdir(out+'/art',{recursive:true})
for(const name of ['boat','bay']){
  const dest=out+'/art/'+name+'.bin'
  if(!await stat(dest).catch(()=>false))await cook(name,dest)
}
for(const name of ['river/arch','river/stern','river/tea','snow/axis','snow/gallery','snow/lantern']){
  await copyFile('assets/'+name+'.webp',out+'/art/'+name.split('/')[1]+'.webp')
}
await copyFile('THIRD_PARTY.md',out+'/NOTICE.md')
for(const file of ['index.html','walk.css','seal.svg','embed.html']){
  await copyFile('walk/'+file,out+'/'+file)
}
await build({
  entryPoints:['walk/src/main.ts','walk/src/embed.ts','walk/src/example.ts'],
  format:'esm',bundle:true,splitting:true,chunkNames:'chunk-[hash]',
  target:['es2022','safari16'],outdir:out,minify:true,legalComments:'eof',logLevel:'info'
})
