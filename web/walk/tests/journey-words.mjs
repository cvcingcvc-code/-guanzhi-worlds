import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'

const turnNames=['knock','wait','return','roam']
const starts=['门前飞雪','灯下微雪','篷边细雪','岸边轻雪']
const draft='隔水一舟听暮钟'
const oldLine='满天碎玉落满阶'
const original=['千片梨花','一群白蝶','满天碎玉','绕灯飞','落满阶','过朱门']
async function inspectSheet(page,take,out){
  const size=page.viewportSize(),rows=[]
  for(const pair of process.env.SIZES.split(' ')){
    const [width,height]=pair.split('x').map(Number)
    await page.setViewportSize({width,height})
    await page.evaluate(async()=>{
      document.querySelectorAll('#sheet,.poetry .bench').forEach(root=>root.scrollTop=0)
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    })
    const row=await page.evaluate(()=>{
      const area=document.querySelector('.poetry .bench')
      const bad=[],small=[],covered=[],outside=[]
      for(const item of document.querySelectorAll('.poetry button, #sheet .close')){
        const b=item.getBoundingClientRect()
        if(!b.width||!b.height||getComputedStyle(item).visibility==='hidden')continue
        const key=item.id||item.dataset.wind||item.textContent.trim()||item.className
        if(b.height<43.9||b.width<43.9)small.push(key)
        if(b.x<0||b.right>innerWidth||item.scrollWidth>item.clientWidth+2)bad.push(key)
        if(b.y<0||b.bottom>innerHeight)outside.push(key)
        const under=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)
        if(under&&!item.contains(under)&&under.closest('button,input,a'))covered.push(key)
      }
      const sheet=document.querySelector('#sheet')
      return {bad,small,covered,outside,outer:sheet.scrollHeight-sheet.clientHeight,scroll:area.scrollHeight-area.clientHeight}
    })
    rows.push({width,height,...row})
    await take('14-words-'+pair)
  }
  await page.setViewportSize(size)
  await writeFile(out+'/words.json',JSON.stringify(rows,null,2))
  for(const r of rows){
    assert.deepEqual(r.bad,[],r.width+' clipping')
    assert.deepEqual(r.covered,[],r.width+' occlusion')
    assert.deepEqual(r.small,[],r.width+' needs larger hit areas')
    assert.deepEqual(r.outside,[],r.width+' cannot see control')
  }
}
export async function writeJourney(page,tap,take,out,turn){
  const step=process.env.TRAIL==='step'
  const position=turnNames.indexOf(turn)
  assert.notEqual(position,-1)
  const image=starts[position]
  const motion=process.env.ECHO?'落清波':'过长桥'
  const pair=image+motion
  const id='path'+(step?'s':'d')+(position+1)+(process.env.ECHO?'2':'0')+'00'
  const pool=()=>page.locator('.compose [data-piece]').allTextContents()
  const line=()=>page.innerText('.compose .line')
  const choose=k=>tap('[data-piece="'+k+'"]')
  const switchWords=()=>tap('[data-wind=words]')
  const hand=()=>tap('[data-wind=hand]')
  const save='[data-wind=save]'
  assert.deepEqual(await pool(),[image,...(step?['一痕新月','两岸灯花']:['疏疏星影','数点渔灯']),motion,...(step?['伴归舟','照来程']:['也成诗','到谁家'])])
  await choose('00')
  assert(await page.isDisabled(save))
  await choose('10')
  assert.equal(await line(),pair)
  assert(await page.isEnabled(save))
  await take('14-pair')
  if(process.env.SIZES)await inspectSheet(page,take,out)
  await switchWords()
  assert(await page.isDisabled(save))
  assert.deepEqual(await pool(),original)
  await choose('02');await choose('11')
  assert.equal(await line(),oldLine)
  await take('14-old')
  await switchWords()
  assert.equal(await line(),pair)
  await hand()
  await page.fill('#my-verse',draft)
  await take('14-hand')
  await hand()
  assert.equal(await line(),pair)
  await switchWords()
  assert.equal(await line(),oldLine)
  if(process.env.PICK==='classic')return {id:'line21',text:oldLine}
  await switchWords()
  await hand()
  assert.equal(await page.inputValue('#my-verse'),draft)
  if(process.env.PICK==='ink')return {id:'ink:'+draft,text:draft}
  await hand()
  assert.equal(await line(),pair)
  return {id,text:pair}
}
