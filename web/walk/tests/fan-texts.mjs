// Machine collation checks public transcriptions. It is not expert review.
// FAMILY_TEXTS may point to a local collection of pinned repository snapshots.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
const buildResult=await build({stdin:{contents:"export * from './archive/close-reading';export * from './archive/fan';export * from './archive/editions'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {study,studyOrder,citations,volumes,fanSources}=await import('data:text/javascript;base64,'+Buffer.from(buildResult.outputFiles[0].contents).toString('base64'))
assert.equal(Object.keys(volumes).length,7)
assert.equal(Object.keys(citations).length,15)
assert.equal(fanSources.length,15)
assert.deepEqual(studyOrder().map(item=>item.id).sort(),Object.keys(citations).sort())
const loaded=new Map()
for(const item of fanSources){
  const {bits,target,peer,prompt,question}=study(item.id)
  assert.equal(bits.map(b=>b.word).join(''),item.quote)
  assert.equal(bits.filter(b=>b.word===target).length,1)
  assert(prompt&&question&&bits.every(b=>b.word&&b.gloss))
  assert(peer.id!==item.id&&peer.quote)
  const {key,quote,leaf,revision,lines:[start,end],url}=item
  assert(item.enKind&&item.en&&item.kind&&item.title&&item.citation&&item.claim&&item.limit)
  assert(/^[0-9a-f]{40}$/.test(revision))
  const work=key.split('_')[0],file=key+'.txt'
  assert.equal(url,'https://github.com/kanripo/'+work+'/blob/'+revision+'/'+file+'#L'+start+'-L'+end)
  assert(/^[0-9]+[ab]$/.test(leaf))
  if(!process.env.FAMILY_TEXTS&&!process.env.CHECK_REMOTE)continue
  let text=loaded.get(key)
  if(!text){
    const bytes=process.env.FAMILY_TEXTS?await readFile(join(process.env.FAMILY_TEXTS,work,file)):await remote(work,file,revision)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256)
    text=bytes.toString('utf8').split('\n')
    loaded.set(key,text)
  }
  const slice=text.slice(start-1,end).join('').replace(/\s+|¶|<pb:[^>]+>/g,'')
  assert(slice.includes(quote),item.id+' '+quote)
}
assert(citations['fan.gossip'].quote.startsWith('吾聞'))
assert(citations['fan.letter'].citation.includes('王世贞'))
assert(citations['fan.link'].citation.includes('钱大昕'))
assert.notEqual(citations['fan.wenyuan'].citation,citations['fan.imitation'].citation)
if(process.env.FAMILY_TEXTS||process.env.CHECK_REMOTE)assert.equal(loaded.size,7)
console.log('OK 15 bilingual entries, 7 volume locators.',loaded.size?'Hashes and quotations checked against '+loaded.size+' volumes.':'Metadata only. Set FAMILY_TEXTS or CHECK_REMOTE=1 for source verification.')
async function remote(work,file,revision){
  const response=await fetch('https://raw.githubusercontent.com/kanripo/'+work+'/'+revision+'/'+file,{redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!response.ok)throw Error('Unable to fetch '+file+' ('+response.status+')')
  return Buffer.from(await response.arrayBuffer())
}
