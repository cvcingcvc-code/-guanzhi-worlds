// Use the actual game entry. Check that each clue leads to an inspectable
// reference. No external site or game state is requested by this test.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/witness')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch(),proof=[]
await mkdir(out,{recursive:true})
try{
  const ctx=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true})
  const home=await ctx.newPage()
  const errors=diagnostics(home)
  await home.goto(server.origin+'/?mode=map')
  await home.tap('#head [data-do=atlas]')
  await home.tap('.theme-link')
  await home.screenshot({path:out+'/gate.jpg',quality:92})
  const [p]=await Promise.all([ctx.waitForEvent('page'),home.tap('.shelf')])
  const messages=diagnostics(p)
  p.setDefaultTimeout(12000)
  await p.waitForSelector('#question')
  assert.match(p.url(),/library\.html\?leaf=fan.gossip/)
  assert(await p.evaluate(()=>window.opener===null))
  const clues=['吾聞','鈔書','書目','互相借鈔','予訂之爲目','其所得之歲月','六世孫','去其重複者','俾後來有攷','而鑿池','取其閣式','文源閣之記','聚書','寧波','明嘉靖閒']
  for(const [i,word] of clues.entries()){
    await p.getByRole('button',{name:word,exact:true}).tap()
    await p.waitForSelector('.clue[aria-pressed=true]')
    await p.waitForSelector('#explain[open]')
    const source=await p.locator('.reading>.reference a').getAttribute('href')
    assert.match(source,/^https:\/\/github.com\/kanripo\/KR[a-z0-9]+\/blob\/[a-f0-9]{40}\/KR[a-z0-9]+_[0-9]+\.txt#L\d+-L\d+$/)
    await p.tap('.metadata summary')
    assert.match(await p.locator('.metadata').innerText(),/SHA-256 [a-f0-9]{64}/)
    assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))
    proof.push({word,source})
    if(i===2||i===3||i===9)await p.screenshot({path:out+'/'+i+'.jpg',quality:92})
    await p.tap('footer button:last-child')
  }
  await p.tap('#all')
  assert.match(await p.locator('#count').textContent(),/圈读 15 段/)
  await p.setViewportSize({width:1240,height:780})
  await p.waitForSelector('aside input')
  await p.fill('input','<img src=x onerror=alert(123)>')
  await p.waitForSelector('#topics .notice')
  assert(!await p.locator('#topics img').count())
  await p.setViewportSize({width:390,height:844})
  await p.tap('#all')
  assert.match(await p.inputValue('#index input'),/onerror/)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#index',{state:'hidden'})
  await p.goto(server.origin+'/library.html?leaf='+encodeURIComponent('<img src=x onerror=alert(123)>'))
  await p.waitForSelector('[role=alert]')
  await p.focus('[data-word="0"]')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#explain[open]')
  await p.tap('#home')
  await p.waitForSelector('#game')
  assert.deepEqual(errors.concat(messages),[])
  await writeFile(out+'/proof.json',JSON.stringify(proof))
  console.log('OK game link, 15 passages, references, resize, keyboard, unsafe search, unknown leaf, game return')
}finally{await browser.close();server.close()}
