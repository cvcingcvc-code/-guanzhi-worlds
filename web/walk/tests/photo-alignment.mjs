// Compare the recorded viewfinder and the original output at the same
// scale, ignoring the UI outline and subpixel antialiasing. This is offline
// analysis of user-level screenshots, not a second rendering of the world.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {launch} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/shutter')
const stats=JSON.parse(await readFile(out+'/shutter.json','utf8'))
const jpeg=async file=>'data:image/jpeg;base64,'+(await readFile(file)).toString('base64')
const browser=await launch()
try{
  const page=await browser.newPage()
  for(let i=0;i<stats.rows.length;i++){
    const current=await jpeg(out+'/photo-'+i+'.jpg')
    const before=await jpeg(out+'/before-'+i+'.jpg')
    const previous=process.env.COMPARE?await jpeg(resolve(process.env.COMPARE,'photo-'+i+'.jpg')):null
    const retakes=process.env.RECHECK&&i>0?await Promise.all(['retake','settled'].map(tag=>jpeg(out+'/'+tag+'-'+i+'.jpg'))):[]
    const original=retakes.length?await jpeg(out+'/photo-'+(i-1)+'.jpg'):null
    const results=await page.evaluate(async({current,before,previous,frame,dpr,original,retakes})=>{
      const w=60,h=Math.round(w*frame.height/frame.width)
      const draw=async(src,crop)=>{
        const picture=new Image();picture.src=src
        await picture.decode()
        const canvas=document.createElement('canvas')
        canvas.width=w;canvas.height=h
        const c=canvas.getContext('2d')
        c.imageSmoothingQuality='high'
        if(crop)c.drawImage(picture,...[frame.x,frame.y,frame.width,frame.height].map(a=>a*dpr),0,0,w,h)
        else c.drawImage(picture,0,0,w,h)
        return c.getImageData(0,0,w,h).data
      }
      let a=await draw(current,false)
      function compare(b){
        let total=0,different=0,count=0
        for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
          const j=(y*w+x)*4
          const delta=[0,1,2].reduce((n,k)=>n+Math.abs(a[j+k]-b[j+k]),0)/3
          total+=delta
          if(delta>25)different++
          count++
        }
        return {mae:total/count,severe:different/count,count}
      }
      const comparisons=[compare(await draw(before,true)),previous?compare(await draw(previous,false)):null]
      if(original){
        a=await draw(original,false)
        for(const frame of retakes)comparisons.push(compare(await draw(frame,true)))
      }
      return comparisons
    },{current,before,previous,frame:stats.opening,dpr:stats.dpr,retakes,original})
    for(const sample of results.slice(2))assert(sample.mae<7&&sample.severe<.035,'retake lost its preview')
    console.log('Frame',i,'viewfinder and previous print',results)
    assert(results[0].mae<7&&results[0].severe<.035,'crop diverged from preview')
    if(previous)assert(results[1].mae<6&&results[1].severe<.02,'compare the same build input and lens')
  }
}finally{await browser.close()}
