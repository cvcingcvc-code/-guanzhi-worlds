// Only the compiled walk, an allowlisted set of captures and the
// rehearsal player enter this archive. No environment or browser data.
import {readFile,mkdir,writeFile,readdir,lstat,link,unlink,mkdtemp,rm} from 'node:fs/promises'
import {join,resolve,dirname,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {notes} from '../field/handout.mjs'
import {pages,plate,explain} from '../field/explain.mjs'
import {zipSync,unzipSync} from 'fflate'
import assert from 'node:assert/strict'
const web=fileURLToPath(new URL('../../',import.meta.url)),stage=join(web,'walk','field')
const source=resolve(process.env.BUILD||join(web,'walk-dist'))
const base=resolve(process.env.OUT||join(web,'.artifacts','field'))
const digest=data=>createHash('sha256').update(data).digest('hex')
const files=new Map()
const allowed=/^(?:chunk-[0-9A-Z]{8}\.js|(?:main|embed|example|library|graph|guide|curate|packet|observe)\.js|(?:index|curate|diagnostics|embed|library|graph|guide|packet|observe)\.html|(?:walk|curate|diagnostics|exhibit|graph|guide|host|library|observe|packet|paths|reading)\.css|(?:seal|folios)\.svg|NOTICE\.md|art\/(?:(?:boat|bay)\.bin|(?:arch|tea|stern|axis|lantern|gallery)\.webp))$/
async function regular(p){
  const s=await lstat(p)
  if(!s.isFile()||!s.size||s.size>16*1024*1024)throw Error('Missing or unexpected input '+p)
  return readFile(p)
}
async function gather(sub=''){
  for(const item of await readdir(join(source,sub),{withFileTypes:true})){
    const name=sub+item.name
    if(name==='art'&&item.isDirectory()){await gather('art/');continue}
    assert(item.isFile()&&allowed.test(name),'Unexpected game file '+name)
    files.set('app/'+name,await regular(join(source,name)))
  }
}
await gather()
const describe=()=>Array.from(files).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([path,item])=>({path,bytes:item.length,sha256:digest(item)}))
const bundle=describe(),identity=digest(JSON.stringify(bundle))
const token=identity.slice(0,12)
const exists=name=>assert(files.has('app/'+name),'Missing '+name)
for(const key of ['NOTICE.md','index.html','main.js','walk.css','seal.svg','folios.svg','art/boat.bin','art/bay.bin','embed.js','example.js'])exists(key)
for(const key of ['arch','stern','tea','gallery','axis','lantern'])exists('art/'+key+'.webp')
for(const [file,buf] of files){
  if(!['.js','.html','.css'].includes(extname(file)))continue
  const text=buf.toString()
  for(const m of text.matchAll(/["']\.\/((?:chunk-[0-9A-Z]+\.js)|[a-z-]+\.(?:js|css|svg))["']/g))exists(m[1])
}
const sourceText=async name=>(await regular(join(stage,name))).toString()
const data=JSON.parse(await sourceText('points.json'))
const durations={night:90,film:30,walk:180,tech:300,pilot:180}
for(const [,url] of Object.values(data.gateways)){
  assert(/^((\?route=|\?preview=)[a-z#=-]+|\.\/|[a-z]+\.html)$/.test(url),'Unexpected destination')
  if(url.endsWith('.html'))exists(url)
}
for(const [key,length] of Object.entries(durations)){
  const story=data.tracks[key]
  assert.equal(story.at(-1)[0],length)
  for(const [i,[end,title,say,doIt,photo,caption,target]] of story.entries()){
    assert(Number.isInteger(end)&&end>(story[i-1]?.[0]||0))
    assert(title&&say&&doIt&&caption&&Object.hasOwn(data.gateways,target))
    assert(/^[a-z0-9-]+$/.test(photo))
    const name=photo+'.jpg'
    const bytes=await regular(join(web,'..','evidence','walk',name))
    assert.equal(bytes.readUInt16BE(),0xffd8)
    files.set('frames/'+name,bytes)
  }
}
for(const [path,origin=path] of [['index.html'],['desk.css'],['desk.js'],['explain.css'],['explain.js'],['run.mjs','start.mjs'],['START.txt']]){
  const content=(await sourceText(origin)).replaceAll('__BUILD__',token).replace('__POINTS__',()=>JSON.stringify(data))
  files.set(path,Buffer.from(content))
}
files.set('notes.html',Buffer.from(notes(data,token)))
files.set('explain.html',Buffer.from(explain(token)))
for(const [i,page] of pages.entries()){
  assert(/^[a-z]+$/.test(page.id)&&/^(?:[a-z]+\.html|\?route=[a-z-]+)$/.test(page.href))
  if(page.href.endsWith('html'))exists(page.href)
  const name='diagram-'+page.id+'.svg'
  assert(!files.has(name))
  files.set(name,Buffer.from(plate(page,i)))
}
const inventory={format:1,build:identity,game:bundle.length,files:describe()}
files.set('inventory.json',Buffer.from(JSON.stringify(inventory,null,2)+'\n'))
const pack=Object.fromEntries([...files].sort(([a],[b])=>a<b?-1:a>b?1:0))
const bytes=zipSync(pack,{level:8,mtime:new Date(2020,0,1)})
const check=unzipSync(bytes)
assert.equal(Object.keys(check).length,files.size)
for(const [key,expected] of files)assert(expected.equals(check[key]),key)
const id=digest(bytes)
const dest=join(base,'Wenjing-Local-'+token+'-'+id.slice(0,8)+'.zip')
await mkdir(dirname(dest),{recursive:true})
const temp=await mkdtemp(join(base,'.preparing-'))
try{
  const item=join(temp,'checked.zip')
  await writeFile(item,bytes,{flag:'wx'})
  try{await link(item,dest)}catch(e){
    if(e.code!=='EEXIST'||digest(await regular(dest))!==id)throw e
  }
  await unlink(item)
}finally{await rm(temp,{force:true,recursive:true})}
console.log(JSON.stringify({dest,id,game:bundle.length,gameBytes:bundle.reduce((n,x)=>n+x.bytes,0),size:bytes.length,files:files.size}))
