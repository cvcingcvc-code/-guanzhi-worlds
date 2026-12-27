import {build,transform} from 'esbuild'
import {mkdir,copyFile,stat,readFile,writeFile} from 'node:fs/promises'
import {cook} from './models.mjs'

// The proof build must always recook both models. Only the development
// command can opt into reusing art from the previous build.
export async function assemble(out,quick=false){
  await mkdir(out+'/art',{recursive:true})
  for(const name of ['boat','bay']){
    const dest=out+'/art/'+name+'.bin'
    const current='walk-dist/art/'+name+'.bin'
    if(quick&&await stat(current).catch(()=>false))await copyFile(current,dest)
    else await cook(name,dest)
  }
  for(const name of ['river/arch','river/stern','river/tea','snow/axis','snow/gallery','snow/lantern']){
    await copyFile('assets/'+name+'.webp',out+'/art/'+name.split('/')[1]+'.webp')
  }
  await copyFile('THIRD_PARTY.md',out+'/NOTICE.md')
  // Only the game's blocking stylesheet. Whitespace compression leaves
  // the order and values of its rules intact, checked by styles.mjs.
  const sheet=await transform(await readFile('walk/walk.css','utf8'),{
    loader:'css',charset:'utf8',minifyWhitespace:true,legalComments:'eof',sourcefile:'walk/walk.css'
  })
  if(sheet.warnings.length)throw Error(sheet.warnings.map(w=>w.text).join('\n'))
  await writeFile(out+'/walk.css',sheet.code)
  for(const file of ['curate.css','curate.html','exhibit.css','packet.html','packet.css','observe.html','observe.css','host.css','paths.css','reading.css','graph.css','graph.html','guide.html','guide.css','folios.svg','library.html','library.css','seal.svg','embed.html','diagnostics.html','diagnostics.css']){
    await copyFile('walk/'+file,out+'/'+file)
  }
  // Keep canonical module paths when the dependency directory is linked
  // into an isolated build. Otherwise esbuild salts chunk names with its
  // relative location, even when every source and emitted instruction matches.
  const {metafile}=await build({metafile:true,preserveSymlinks:true,
    entryPoints:['walk/src/main.ts','walk/src/embed.ts','walk/src/example.ts','walk/src/library.ts','walk/src/graph.ts','walk/src/guide.ts','walk/src/curate.ts','walk/src/packet.ts','walk/src/observe.ts'],
    format:'esm',bundle:true,splitting:true,chunkNames:'chunk-[hash]',
    target:['es2022','safari16'],outdir:out,charset:'utf8',minify:true,legalComments:'eof',logLevel:'info'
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
  const link=path=>`<link rel="modulepreload" href="./${path.slice(out.length+1)}">`
  const eager=new Set(seen)
  const renderer=Object.entries(metafile.outputs).find(([,meta])=>meta.entryPoint==='walk/src/renderer.ts')?.[0]
  if(!renderer)throw Error('Could not find the game renderer')
  imports(renderer)
  // A template is inert until the first 3-D visit. Start Three and the
  // other renderer imports before the loader fetches and parses its entry.
  const engine=[...seen].filter(path=>!eager.has(path)).map(link).join('\n')
  const page=await readFile('walk/index.html','utf8')
  // Browsers can fetch the icon independently of the image cache. Keep
  // the tiny mark in the document and reuse its original path for the UI.
  const seal=(await readFile('walk/seal.svg')).toString('base64')
  await writeFile(out+'/index.html',page
    .replace('rel="icon" href="./seal.svg"','rel="icon" href="data:image/svg+xml;base64,'+seal+'"')
    .replace('</head>',[...eager].map(link).join('\n')+'\n</head>')
    .replace('<body>','<body>\n<template id="engine-files">'+engine+'</template>'))
  return metafile
}
