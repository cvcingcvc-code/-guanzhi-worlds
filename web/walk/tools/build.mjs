import {mkdir,rm,mkdtemp,rename,lstat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {assemble} from './assemble.mjs'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))

// Publish only after all art, the module graph and its preload manifest
// are present. A failed build leaves the previously served files intact.
await mkdir('.artifacts',{recursive:true})
const scratch=await mkdtemp('.artifacts/walk-')
const live='walk-dist',pending=scratch+'/next',prior=scratch+'/current'
let recover=false
try{
  await assemble(pending,process.argv.includes('--quick'))
  const previous=await lstat(live).catch(error=>{
    if(error.code!=='ENOENT')throw error
  })
  if(previous){
    if(!previous.isDirectory())throw Error('Refusing to replace a non-directory walk-dist')
    await rename(live,prior)
    recover=true
  }
  try{await rename(pending,live);recover=false}
  catch(error){
    if(recover){await rename(prior,live);recover=false}
    throw error
  }
}finally{
  if(!recover)await rm(scratch,{recursive:true,force:true})
  else console.error('Keep the previous build at '+prior)
}
