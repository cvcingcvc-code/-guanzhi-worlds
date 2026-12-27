import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'

const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const photo=async page=>page.$eval('#edition .photo-paper img',i=>({w:i.naturalWidth,h:i.naturalHeight,desc:i.alt,src:i.src}))

export async function verifyEdition(page,{mode,tap,out,shot,blocked=false}){
  const original=await page.locator('#game').getAttribute('data-scene')
  const paper=mode==='map'
  await tap('[data-do=edition]')
  await page.waitForSelector('#edition img')
  let print=await photo(page)
  assert.deepEqual([print.w,print.h],[1080,1536])
  assert.match(print.desc,paper?/纸本配图/:/三维取景/)
  assert.match(print.desc,/当代拟句/)
  assert.match(print.desc,/乌篷渡、听雨桥、照雪梅/)
  if(!print.desc.includes('王子猷至门而返'))assert.match(print.desc,/张继《枫桥夜泊》.*姑苏城外寒山寺，夜半钟声到客船。/)
  const save=(title,p=print)=>writeFile(out+'/'+title+'.jpg',Buffer.from(p.src.split(',')[1],'base64'))
  await save('leaf')
  await shot('13-edition')
  assert.equal(await page.locator('[data-do=reframe]').count(),Number(!paper))
  if(!paper&&process.env.RETAKE){
    await tap('[data-do=reframe]')
    await page.waitForSelector('#finder:not([hidden])')
    await tap('[data-lens=grid]')
    await tap('[data-lens=plus]')
    await tap('[data-lens=plus]')
    await shot('14-finder')
    await tap('[data-lens=snap]')
    await page.waitForSelector('#edition img')
    const second=await photo(page)
    assert.notEqual(hash(second.src),hash(print.src))
    await save('framed',second);print=second
    await shot('15-edition')
  }
  const download=page.waitForEvent('download')
  await tap('#keep')
  const saved=await download
  assert.equal(saved.suggestedFilename(),'山河行记-三站纪念笺.jpg')
  assert.equal(hash(await readFile(await saved.path())),hash(Buffer.from(print.src.split(',')[1],'base64')))
  if(process.env.FILL){
    await page.evaluate(async()=>{
      const db=await new Promise((ok,fail)=>{
        const req=indexedDB.open('guanzhi.walk.photos.v1',1)
        req.onupgradeneeded=()=>{req.result.createObjectStore('index',{keyPath:'id',autoIncrement:true});req.result.createObjectStore('images')}
        req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)
      })
      const tx=db.transaction(['index','images'],'readwrite')
      const canvas=document.createElement('canvas')
      canvas.width=192;canvas.height=272
      canvas.getContext('2d').drawImage(document.querySelector('#edition img'),0,0,192,272)
      const thumb=canvas.toDataURL('image/jpeg')
      for(let i=1;i<=12;i++){
        tx.objectStore('index').add({id:i,thumb,place:'',land:'snow',caption:'plain'})
        tx.objectStore('images').add(thumb,i)
      }
      await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=fail})
      db.close()
    })
  }
  await tap('#bind')
  if(blocked){
    await page.getByText('暂时无法存入相册',{exact:false}).waitFor()
    assert(await page.isEnabled('#bind'))
    assert.equal(await page.getAttribute('#keep','href'),print.src)
    await shot('16-blocked')
    await tap('#sheet [data-do=journey]')
    await page.waitForSelector('.route-page[data-step=finished]')
    return
  }
  await page.waitForSelector('#bind[data-do=album]')
  const status=await page.innerText('#edition .photo-note')
  assert.match(status,process.env.FILL?/已满/:/已存入/)
  await tap('#bind')
  await page.waitForSelector('.prints')
  await shot('16-album')
  if(process.env.FILL){
    assert.equal(await page.locator('[data-photo]').count(),12)
    assert.doesNotMatch(await page.innerText('#prints'),/三站纪念笺/)
    await tap('.prints [data-photo="1"]')
    await page.waitForSelector('#album-entry #keep')
    assert.equal(await page.innerText('#album-entry #heading'),'雪落京华')
    await tap('#album-entry [data-do=album]')
    await page.waitForSelector('.prints')
    await tap('#sheet [data-do=close].primary')
    assert(!await page.isVisible('#sheet'))
    return
  }
  assert.equal(await page.locator('[data-photo]').count(),1)
  await page.goto(new URL('/?scene='+original+(paper?'&mode=map':''),page.url()).href)
  await page.waitForSelector('#game[data-view="'+mode+'"]')
  await tap('#book')
  await tap('.album-link')
  await tap('.prints [data-photo]')
  await page.waitForSelector('#album-entry #keep')
  assert.equal(await page.innerText('#album-entry #heading'),'三站纪念笺')
  assert.match(await page.innerText('#album-entry #verse'),paper?/纸本配图/:/三维留影/)
  assert.equal(hash(await page.getAttribute('#album-entry #keep','href')),hash(print.src))
  await shot('17-reopened')
  await tap('#sheet .close')
  assert.equal(await page.locator('#game').getAttribute('data-scene'),original)
  console.log('OK · retained JPEG identical after browser reload')
}
