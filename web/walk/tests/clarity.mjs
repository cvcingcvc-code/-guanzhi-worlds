// A still view should regain its detail after the adaptive renderer has had to drop pixels.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/clarity')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const width=Number(process.env.WIDTH||390),height=Number(process.env.HEIGHT||844)
try{
  await mkdir(out,{recursive:true})
  const touch=width<900,deviceScaleFactor=Number(process.env.DPR||1.5)
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor,
    reducedMotion:process.env.STILL?'reduce':'no-preference'})
  const errors=diagnostics(page)
  const shot=id=>page.screenshot({path:out+'/'+id+'.jpg',quality:94})
  const pixels=()=>page.locator('#vista').evaluate(c=>[c.width,c.height])
  const go=async pin=>{
    await page.goto(server.origin+'/?stop='+pin)
    await page.waitForSelector('#game[data-view="3d"]')
    await page.waitForSelector('#game[data-near='+pin+']')
  }
  await page.goto(server.origin+'/?scene=river')
  await page.waitForSelector('#game[data-view="3d"]')
  const expected=await pixels()
  await shot('initial')
  await page.click('#head [data-do=atlas]')
  await page.click('.map-row[data-go=bell]')
  await page.waitForSelector('#route')
  await page.waitForTimeout(1750)
  console.log('Moving',await pixels())
  await shot('steps')
  await page.waitForSelector('#game[data-near=bell]')
  await page.waitForTimeout(3600)
  if(!process.env.BUILD)await page.waitForFunction(([w,h])=>{
    const c=document.querySelector('#vista')
    return c.width===w&&c.height===h
  },expected,{timeout:15000})
  const stopped=await pixels()
  console.log('At rest',stopped,'initial',expected)
  await shot('bell')
  if(!process.env.BUILD)assert.deepEqual(stopped,expected)
  await page.reload()
  await page.waitForSelector('#game[data-near=bell]')
  await page.waitForTimeout(1000)
  await shot('return')
  await go('letter')
  await page.waitForTimeout(3000)
  await shot('letter')
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
