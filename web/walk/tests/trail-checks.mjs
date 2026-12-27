// Exercise two public reading choices through the same game. The original
// intent is private. Only a title from the fixed collection may leave the guide.
import assert from 'node:assert/strict'
export const trail=process.env.TRAIL
const step=trail==='step'
const title=step?'再出发':'何为抵达'
const other=step?'distance':'step'
const first=step?'bow':'far'
const from=step?'船边':'桥外'
const direction=step?'由近及远':'由远到近'
const bad=[]
export async function fromQuestion(page,tap,capture,out){
  const here=new URL(page.url()).origin
  const q=step?'创业失败后，我想知道怎样重新开始':'没有达到目的，走这一趟还有意义吗'
  page.on('request',r=>{
    if(new URL(r.url()).origin!==here||r.method()!=='GET'||/创业|怎样重新|没有达到|Q741/.test(decodeURI(r.url())))bad.push('request')
  })
  await tap('.more-routes a[href^="./guide"]')
  await page.fill('#note',q+'，Q741')
  await tap('#send')
  await tap('[data-confirm]')
  await page.waitForSelector('[data-start]')
  const link=await page.getAttribute('[data-start]','href')
  assert.equal(link.split('#')[1],'trail='+trail)
  assert.match(await page.innerText('body'),new RegExp('三站读法 · '+title))
  await page.screenshot({path:out+'/00-guide.jpg',quality:94})
  await tap('[data-start]')
  await page.waitForSelector('.overture')
  assert.equal(new URL(page.url()).hash,'')
  assert.equal(await page.inputValue('#poem-trail'),trail)
  const firstPlan=await page.innerText('.route-stops')
  await capture('00-offer')
  await page.selectOption('#poem-trail',other)
  assert.notEqual(await page.innerText('.route-stops'),firstPlan)
  await capture('00-switch')
  await page.selectOption('#poem-trail',trail)
  assert.equal(await page.innerText('.route-stops'),firstPlan)
  await privateOnly(page)
}
export async function privateOnly(page){
  assert.deepEqual(bad,[])
  assert(!await page.evaluate(()=>/创业|怎样重新|没有达到目的|Q741/.test(JSON.stringify([localStorage,sessionStorage,history.state,decodeURI(location.href)]))))
}
export async function checkReading(page,where){
  if(where==='boat')assert.match(await page.innerText('.trail-hint'),step?/下一步/:/走到哪儿/)
  if(where==='read')assert.match(await page.innerText('.thought-options'),step?/换一种走法/:/记住过桥/)
  if(where==='ear'){
    assert.match(await page.innerText('#echo-foot p'),new RegExp('从'+from))
  }
  if(where==='wind')assert.match(await page.innerText('.trail-hint'),step?/再出发/:/落下的地方/)
  if(where==='end'){
    const hint=await page.innerText('.trail-note')
    for(const word of [title,from+' → 水上',direction])assert(hint.includes(word),word)
    await privateOnly(page)
  }
}
export const origin=first
