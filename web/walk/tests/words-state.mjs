import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({entryPoints:[dir+'verse.ts'],bundle:true,format:'esm',write:false})
const {line,creditFor,isInk,isPair,isLine,palette}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const images=['满江飞雪','门前飞雪','灯下微雪','篷边细雪','岸边轻雪']
const sounds=['过长桥','随钟来','落清波','入舟中']
const checked=new Set(),readings=new Set()
function check(bank){
  for(const i of [0,1,2])for(const j of [0,1,2]){
    const key=bank.id+i+j
    assert(isLine(key)&&isPair(key)&&!isInk(key))
    const text=line(key)
    assert.equal(creditFor(key),'玩家选配 · 当代拟句')
    assert.equal(text,bank.beginnings[i]+bank.endings[j])
    assert.equal(Array.from(text).length,7)
    if(bank.id!=='line'){
      for(const character of bank.beginnings[i]){
        assert(!bank.endings[j].includes(character),'duplicate across halves in '+text)
      }
    }
    assert(!checked.has(key))
    checked.add(key)
    readings.add(text)
    assert.deepEqual(palette(undefined,key),bank)
  }
}
check(palette())
assert.equal(line('line21'),'满天碎玉落满阶')
assert.equal(creditFor('ink:灯外一舟轻'),'玩家自题 · 当代拟句')
assert.equal(line('ink:灯外一舟轻'),'灯外一舟轻')
assert.equal(creditFor('ink:隔水一舟听暮钟'),'玩家自题 · 当代拟句')
assert.equal(line('ink:隔水一舟听暮钟'),'隔水一舟听暮钟')
assert.equal(line('ink:隔水一舟暮钟'),'')
for(const trail of ['step','distance']){
  for(const [ti,turn] of [undefined,'knock','wait','return','roam'].entries()){
    for(const [ri,reach] of [undefined,'far','crossing','bow'].entries()){
      const bank=palette({trail,turn,reach})
      assert.equal(bank.id,'path'+(trail==='step'?'s':'d')+ti+ri)
      assert.equal(bank.beginnings[0],images[ti])
      assert.equal(bank.endings[0],sounds[ri])
      check(bank)
    }
  }
}
for(const value of [null,undefined,{},1,NaN,[],['paths0011'],'paths00','pathx3111','paths5411','paths1422','pathd0003','paths0230','paths0011\n','paths0011<script>','constructor']){
  assert(!isLine(value))
  assert(!isPair(value))
  assert.equal(line(value),'')
}
assert.equal(checked.size,369)
console.log('OK',checked.size,'saved pair keys including 9 original,',readings.size,'distinct readings, 5 and 7 character attribution covered separately')
