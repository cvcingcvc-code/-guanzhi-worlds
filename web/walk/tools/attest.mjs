// Rebuild in isolation and compare the WHOLE input to the rehearsal kit.
// This is a local accounting check, never a signature, release or legal verdict.
import {mkdir,mkdtemp,readFile,writeFile,rm,readdir,lstat,link,unlink} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join,resolve,posix} from 'node:path'
import assert from 'node:assert/strict'
import {transform} from 'esbuild'
import {assemble} from './assemble.mjs'
import {sha,artworks,dependencyChecks,rights} from '../field/rights.mjs'
import {worksheet,html} from '../field/ledger.mjs'

const target=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist/',import.meta.url)))
const out=resolve(process.env.OUT||fileURLToPath(new URL('../../.artifacts/ledger/',import.meta.url)))
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const order=(a,b)=>a<b?-1:a>b?1:0
async function regular(file){
  const info=await lstat(file)
  assert(info.isFile()&&info.size>0,'Expected regular file '+file)
  return readFile(file)
}
async function scan(dir,sub=''){
  if(!sub)assert((await lstat(dir)).isDirectory(),'Game directory required')
  const names=[]
  for(const entry of await readdir(join(dir,sub),{withFileTypes:true})){
    const p=sub+entry.name
    if(p==='art'&&entry.isDirectory())names.push(...await scan(dir,'art/'))
    else{assert(entry.isFile(),'Unexpected path '+p);names.push(p)}
  }
  return names.sort(order)
}
async function inspect(temp){
  const meta=await assemble(temp)
  const inventory=await scan(temp),candidate=await scan(target)
  assert.deepEqual(candidate,inventory,'Unexpected or missing game files')
  const art=[],files=[],modules=[],included=new Set(),sources=new Set()
  for(const [id,name,source,record,target] of artworks){
    const original=await regular(source)
    const data=JSON.parse(await regular('../'+record))
    const proof=data.files?.poster??data
    assert.equal(sha(original),proof.sha256,'Source differs from original '+id)
    assert.equal(original.length,proof.bytes,id)
    const copy=await regular(join(temp,target))
    if(target.endsWith('.webp'))assert(original.equals(copy),id)
    else assert.equal(copy.toString('ascii',0,4),'GWZ1')
    art.push({id,name,source,record,target,original:proof.sha256,bytes:copy.length,sha256:sha(copy)})
  }
  for(const path of inventory){
    const actual=await regular(join(target,path))
    assert(actual.equals(await regular(join(temp,path))),'Game differs from proof build '+path)
    files.push({path:'app/'+path,bytes:actual.length,sha256:sha(actual)})
    const output=meta.outputs[posix.join(temp,path)]
    let inputs
    if(output){
      inputs=Object.keys(output.inputs)
      assert.equal(output.bytes,actual.length)
      for(const p of inputs){
        assert(/^(?:node_modules\/(?:three|fflate)\/|walk\/src\/)[\w./-]+$/.test(p)&&!p.split('/').includes('..'),'Unclassified module '+p)
        if(p.startsWith('node_modules/'))included.add(p.split('/')[1])
      }
      assert(output.imports.every(x=>!x.external&&inventory.includes(x.path.slice(temp.length+1))),'External module '+path)
    }else if(path==='NOTICE.md')inputs=['THIRD_PARTY.md']
    else if(path==='index.html')inputs=['walk/index.html','walk/seal.svg','walk/tools/assemble.mjs']
    else if(path==='walk.css'){
      // The final bytes must match both the clean build above and an
      // independent whitespace-only transform of the tracked stylesheet.
      inputs=['walk/walk.css','walk/tools/assemble.mjs']
      const styled=await transform(await regular(inputs[0]),{
        loader:'css',charset:'utf8',sourcefile:inputs[0],minifyWhitespace:true,legalComments:'eof'
      })
      assert.equal(styled.warnings.length,0,'Unreviewed CSS warnings')
      assert(actual.equals(Buffer.from(styled.code)),'Unexpected transformation of '+path)
    }else if(path.startsWith('art/')){
      const item=art.find(m=>m.target===path)
      assert(item,'Art without source '+path)
      inputs=[item.source]
      if(path.endsWith('.bin'))inputs.push('walk/tools/models.mjs')
    }else{
      assert(/^[a-z-]+\.(css|html|svg)$/.test(path),'Review new asset '+path)
      inputs=['walk/'+path]
      assert(actual.equals(await regular(inputs[0])),path)
    }
    if(path.endsWith('md'))assert(actual.equals(await regular(inputs[0])),'Notice mismatch')
    inputs.forEach(p=>sources.add(p))
    modules.push({path,inputs:inputs.sort(order)})
  }
  assert(files.some(f=>f.path==='app/NOTICE.md'))
  const {licenseFiles,items}=await dependencyChecks(included)
  const entries=await rights(art,items)
  const inputs=[]
  for(const path of [...sources,'package-lock.json'].sort(order)){
    const buf=await regular(path)
    inputs.push({path,bytes:buf.length,sha256:sha(buf)})
  }
  const identity=sha(JSON.stringify(files))
  return {schema:1,identity,bytes:files.reduce((n,f)=>n+f.bytes,0),files,modules,inputs,art,
    uses:['修改','公开展示','商业使用','再次分发'],licenseFiles,entries}
}
await mkdir('.artifacts',{recursive:true})
const temp=await mkdtemp('.artifacts/proof-')
let report
try{report=await inspect(temp)}finally{await rm(temp,{recursive:true,force:true})}
const data=JSON.stringify(report,null,2)+'\n',csv=worksheet(report),screen=html(report,csv)
const name='Rights-'+report.identity.slice(0,12)+'-'+sha(screen+data+csv).slice(0,8)
await mkdir(out,{recursive:true})
const writing=await mkdtemp(join(out,'.proof-'))
try{
  for(const [ext,bytes] of [['csv',csv],['json',data],['html',screen]]){
    const src=join(writing,ext),dest=join(out,name+'.'+ext)
    await writeFile(src,bytes,{flag:'wx'})
    try{await link(src,dest)}catch(e){
      if(e.code!=='EEXIST'||!(await regular(dest)).equals(Buffer.from(bytes)))throw e
    }
    await unlink(src)
  }
}finally{await rm(writing,{recursive:true,force:true})}
console.log(JSON.stringify({name,dir:out,identity:report.identity,files:report.files.length,bytes:report.bytes,art:report.art.length,
  records:report.entries.length,sourceFiles:report.inputs.length,toolAndRuntime:report.licenseFiles.length}))
