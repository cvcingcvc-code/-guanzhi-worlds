import {build} from 'esbuild'
import {mkdir,rm,copyFile,stat,readFile,writeFile} from 'node:fs/promises'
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
for(const file of ['index.html','walk.css','host.css','seal.svg','embed.html']){
  await copyFile('walk/'+file,out+'/'+file)
}
const {metafile}=await build({metafile:true,
  entryPoints:['walk/src/main.ts','walk/src/embed.ts','walk/src/example.ts'],
  format:'esm',bundle:true,splitting:true,chunkNames:'chunk-[hash]',
  target:['es2022','safari16'],outdir:out,minify:true,legalComments:'eof',logLevel:'info'
})
// Only preload static dependencies of the entry. Paper mode must stay free
// of the 3-D engine and neither stage should download the other stage's art.
const entry=out+'/main.js',seen=new Set([entry])
function imports(path){
  for(const file of metafile.outputs[path]?.imports||[]){
    if(file.external||file.kind!=='import-statement'||seen.has(file.path))continue
    seen.add(file.path);imports(file.path)
  }
}
imports(entry)
const preload=[...seen].map(path=>`<link rel="modulepreload" href="./${path.slice(out.length+1)}">`).join('\n')
const page=await readFile('walk/index.html','utf8')
await writeFile(out+'/index.html',page.replace('</head>',preload+'\n</head>'))
