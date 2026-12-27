// Inspect the real task after a choice, at the top and after scrolling.
// A synthetic notch and 125% computed text exercise the tightest fit.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'

export async function compactStage(page,id,out){
  const original=page.viewportSize(),rows=[]
  const client=await page.context().newCDPSession(page)
  const insets=(side,bottom)=>client.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:side,right:side,top:0,bottom}})
  const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  const setType=large=>page.evaluate(large=>{
    const nodes=[...document.querySelectorAll('.h-stage,.h-stage :not(svg,svg *)')]
    for(const el of nodes)el.style.removeProperty('font-size')
    if(!large)return
    const sizes=nodes.map(el=>parseFloat(getComputedStyle(el).fontSize))
    nodes.forEach((el,i)=>el.style.setProperty('font-size',1.25*sizes[i]+'px','important'))
  },large)
  const cases=[[568,320,0,0,false],[490,317,0,0,false],[640,360,0,0,false],
    [568,320,36,18,false],[568,320,36,18,true],[568,320,0,0,true]]
  try{
    for(const [width,height,side,bottom,big] of cases){
      await setType(false)
      await page.setViewportSize({width,height});await insets(side,bottom)
      await frame()
      if(big)await setType(true)
      const top=[]
      for(const low of [false,true]){
        await page.locator('#sheet').evaluate((s,low)=>{s.scrollTop=low?s.scrollHeight:0},low)
        await frame()
        const sample=await page.evaluate(({side,bottom,first})=>{
          const rect=el=>el.getBoundingClientRect(),select=s=>document.querySelector(s)
          const sheet=select('#sheet'),box=rect(sheet),art=select('.h-stage-art')
          const obj=rect(select('.h-object')),panel=rect(art),x=select('#sheet .close'),close=rect(x)
          const body=rect(select('.h-console')),bad=[]
          const hit=(node,r)=>node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
          if(body.left<panel.right-1)bad.push('not split')
          if(first){
            const action=select('.h-tools button')
            if(!hit(action,rect(action)))bad.push('first action not visible')
          }
          if(close.width<44||close.height<44||!hit(x,close))bad.push('close')
          if(box.left<side-1||box.right>innerWidth-side+1||box.bottom>innerHeight-bottom+1)bad.push('unsafe inset')
          if(obj.height<90||!hit(select('.h-object'),obj))bad.push('model')
          if(panel.top<box.top-1||panel.bottom>box.bottom+1)bad.push('scroll')
          if(art.scrollHeight>art.clientHeight+1||art.scrollWidth>art.clientWidth+1||sheet.scrollWidth>sheet.clientWidth+1)bad.push('overflow')
          for(const el of art.querySelectorAll('p,.h-motion,.h-paper,.f-paper b')){
            const range=document.createRange()
            range.selectNodeContents(el)
            for(const r of range.getClientRects()){
              if(r.right>close.left&&r.left<close.right&&r.bottom>close.top&&r.top<close.bottom)bad.push('covered')
              if(r.width&&r.height&&(r.top<box.top-1||r.bottom>box.bottom+1))bad.push('cut text')
            }
          }
          for(const el of sheet.querySelectorAll('.h-stage button,.h-stage input')){
            const r=rect(el)
            if(r.width&&(r.height<43.9||r.width<43.9||r.right>box.right+1||r.left<box.left-1))bad.push('small or outside')
            if(r.width&&r.y>=box.y&&r.bottom<=box.bottom&&!hit(el,r))bad.push('covered control')
          }
          return {objectHeight:Math.round(obj.height),objectY:obj.top,extra:sheet.scrollHeight-sheet.clientHeight,bad}
        },{side,bottom,first:width===568&&!side&&!big&&!low})
        const name=[id,width,side,big?'large':'normal',low?'end':'start'].join('-')
        if(!low||big&&side)await page.screenshot({path:out+'/'+name+'.jpg',quality:93})
        if(low&&Math.abs(top[0]-sample.objectY)>1)sample.bad.push('lost model on scroll')
        top.push(sample.objectY)
        rows.push({name,width,height,side,bottom,big,...sample})
      }
      if(width===490){await page.setViewportSize({width:375,height:812});await frame()}
    }
  }finally{
    await writeFile(out+'/'+id+'-compact.json',JSON.stringify(rows)+'\n')
    await setType(false)
    await insets(0,0);await client.detach()
    await page.setViewportSize(original)
    await page.locator('#sheet').evaluate(s=>{s.scrollTop=0})
    await frame()
  }
  assert.deepEqual(rows.filter(r=>r.bad.length),[])
}
