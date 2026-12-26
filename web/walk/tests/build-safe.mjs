import {realpath,symlink,mkdir,mkdtemp,cp,readFile,readdir,rm,rename} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const web=fileURLToPath(new URL('../../',import.meta.url))
const host=resolve(web,'.artifacts')
await mkdir(host,{recursive:true})
const dir=await mkdtemp(resolve(host,'safe-build-'))
const run=(...flags)=>promisify(execFile)(process.execPath,['walk/tools/build.mjs',...flags],{cwd:dir})
async function snapshot(){
  const folder=resolve(dir,'walk-dist'),files={}
  for(const key of (await readdir(folder,{recursive:true})).sort()){
    if(key==='art')continue
    const data=await readFile(resolve(folder,key))
    files[key]=createHash('sha256').update(data).digest('hex')
  }
  return files
}
try{
  await cp(resolve(web,'walk'),resolve(dir,'walk'),{recursive:true})
  await cp(resolve(web,'THIRD_PARTY.md'),resolve(dir,'THIRD_PARTY.md'))
  for(const item of ['node_modules','assets','parts']){
    await symlink(await realpath(resolve(web,item)),resolve(dir,item),'dir')
  }
  await run()
  const first=await snapshot()
  assert(first['main.js']&&first['art/bay.bin']&&first['index.html'])
  await rename(resolve(dir,'walk/seal.svg'),resolve(dir,'walk/seal-moved.svg'))
  await assert.rejects(run('--quick'),/seal\.svg/)
  assert.deepEqual(await snapshot(),first)
  await rename(resolve(dir,'walk/seal-moved.svg'),resolve(dir,'walk/seal.svg'))
  await run('--quick')
  assert.deepEqual(await snapshot(),first)
  assert.deepEqual(await readdir(resolve(dir,'.artifacts')),[])
  console.log('OK',Object.keys(first).length,'files byte-identical on failure, reproducible on rebuild')
}finally{await rm(dir,{recursive:true,force:true})}
