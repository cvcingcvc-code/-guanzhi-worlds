/** Package just the two orbitable studies. No CDN, external requests or SDK changes. */
import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('..',import.meta.url))
const sha=data=>createHash('sha256').update(data).digest('hex')
const read=name=>readFile(join(root,name))
const proof=async name=>JSON.parse(await read('../evidence/web/'+name+'.json'))
export async function assemble(directory){
  const out=resolve(directory)
  await mkdir(join(out,'assets'),{recursive:true})
  const files={}
  async function put(name,data,expected){
    const entry={sha256:sha(data),bytes:data.length}
    if(expected)assert.equal(entry.sha256,expected.sha256,'Unexpected changes to '+name)
    if(files[name])throw Error('Duplicate '+name)
    await writeFile(join(out,name),data)
    files[name]=entry
  }
  const result=await build({entryPoints:[join(root,'parts/main.js')],outdir:out,bundle:true,
    format:'esm',splitting:true,loader:{'.wasm':'base64'},chunkNames:'studio',minify:true,legalComments:'none',target:'es2022',write:false})
  for(const item of result.outputFiles){
    const name=item.path.slice(out.length+1)
    assert(['main.js','studio.js'].includes(name))
    await put(name,item.contents)
  }
  assert(files['main.js']&&files['studio.js'])
  for(const file of ['index.html','parts.css'])await put(file,await read('parts/'+file))
  await put('mark.svg',await read('site/mark.svg'))
  const plates=await proof('plates')
  for(const image of ['skiff.webp','joinery.webp'])await put(image,await read('plates/'+image),plates.files[image])
  await put('title.woff',await read('plates/title.woff'),await proof('lettering'))
  await put('THIRD_PARTY.md',await read('THIRD_PARTY.md'))
  await put('assets/studio.bin',await read('parts/assets/studio.bin'),await proof('parts/G10/studio'))
  for(const key of ['bay','boat']){
    const name='assets/'+key+'.glb'
    await put(name,await read('parts/'+name),await proof('parts/'+(key==='bay'?'G20/':'G05/')+key))
  }
  return Object.fromEntries(Object.entries(files).sort(([a],[b])=>a.localeCompare(b,'en')))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [, ,dir,inventory]=process.argv
  const files=await assemble(dir)
  if(inventory)await writeFile(inventory,JSON.stringify(files,null,2)+'\n')
  console.log(Object.keys(files).length,'files',Object.values(files).reduce((total,f)=>total+f.bytes,0),'bytes')
}
