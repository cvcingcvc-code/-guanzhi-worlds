// Operate real maps using touch and mouse. The marker and compass must
// leave the seal readable, including at the first stop and after resize.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const folder=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const out=resolve(process.env.OUT||'.artifacts/walk/cartography')
const server=await local({directory:folder}),browser=await launch()
const mode=process.env.PLAY||'map'
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390').split(' ').map(s=>s.split('x').map(Number))
const results=[],issues=[]
await mkdir(out,{recursive:true})
try{
  for(const mobile of [false,true]){
    const group=sizes.filter(([w])=>(w<=900)===mobile)
    if(!group.length)continue
    const page=await browser.newPage({viewport:{width:group[0][0],height:group[0][1]},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    page.setDefaultTimeout(70000)
    const press=s=>mobile?page.tap(s):page.click(s)
    const wait=s=>page.locator(s).waitFor({state:'visible'})
    const open=async()=>{await press('#head [data-do=atlas]');await wait('#sheet .atlas')}
    const close=async()=>{await press('#sheet .close');await page.locator('#sheet[open]').waitFor({state:'hidden'})}
    async function inspect(prefix,key){
      const atlas=page.locator(prefix+' .atlas')
      const report=await atlas.evaluate(el=>{
        const mark=el.querySelector('.walker')
        const r=mark.getBoundingClientRect(),o=el.getBoundingClientRect()
        const x=r.left+r.width/2,y=r.top+r.height/2
        const bad=[]
        const gap=[]
        const circles=[]
        if(document.documentElement.scrollWidth>innerWidth)bad.push('page overflow')
        for(const btn of el.querySelectorAll('button[data-go]')){
          const b=btn.getBoundingClientRect(),pin=btn.dataset.go
          const cx=b.left+b.width/2,cy=b.top+b.height/2
          const radius=b.width/2-parseFloat(getComputedStyle(btn,':before').left)
          const d=Math.hypot(cx-x,cy-y)-mark.offsetWidth/2-radius
          gap.push(+d.toFixed(1))
          if(d<.5)bad.push(pin+' covers position')
          if(Math.min(b.width,b.height)<44)bad.push(pin+' small hit area')
          if(!btn.hasAttribute('aria-label')||!btn.getAttribute('aria-label').includes('前往'))bad.push(pin+' label')
          for(const [ax,ay] of [[0,0],[19,0],[-19,0],[0,19],[0,-19]]){
            if(!btn.contains(document.elementFromPoint(cx+ax,cy+ay)))bad.push(pin+' blocked '+ax+'/'+ay)
          }
          for(const a of circles)if(Math.abs(cx-a.x)<43.99&&Math.abs(cy-a.y)<43.99)bad.push(pin+' overlaps '+a.name)
          const spot=btn.querySelector('.map-spot')
          if(!spot)bad.push(pin+' missing point')
          else{
            const u=spot.getBoundingClientRect()
            const atX=u.left+u.width/2,atY=u.top+u.height/2
            const chart=el.querySelector('svg')
            const ink=[...chart.querySelectorAll('.guide-ink')][circles.length]
            const pt=ink.getPointAtLength(ink.getTotalLength())
            const drift=Math.hypot(atX-o.left-pt.x*o.width/500,atY-o.top-pt.y*o.height/500)
            if(drift>.35)bad.push(pin+' point drift '+drift)
            if(!spot.contains(document.elementFromPoint(atX,atY)))bad.push(pin+' hidden endpoint')
          }
          circles.push({x:cx,y:cy,name:pin})
        }
        const svg=el.querySelector('svg')
        const boat=svg.querySelector('.map-boat')?.getAttribute('transform')
        const points=svg.querySelector('.trail').getAttribute('points')
        const hatch=colour=>[...svg.querySelectorAll('path[stroke="'+colour+'"]')].reduce((n,path)=>n+(path.getAttribute('d').match(/M/g)||[]).length,0)
        return {gap:Math.min(...gap),count:circles.length,size:Math.round(o.width),bad,
          diagram:{nodes:svg.querySelectorAll('*').length,bytes:new TextEncoder().encode(svg.outerHTML).length,
            tiles:hatch('#e6d7b6'),waves:hatch('#c1d9c1'),boat,points,
            position:mark.getAttribute('style'),stops:circles.map(p=>p.name)}}
      })
      assert.equal(report.count,5)
      assert(report.diagram.tiles>200)
      assert.equal(report.diagram.waves,key.includes('river')?36:0)
      if(process.env.PROOF){
        const bytes=await atlas.screenshot({path:out+'/'+key+'.png',animations:'disabled'})
        report.diagram.png=createHash('sha256').update(bytes).digest('hex')
      }
      results.push({key,...report})
      for(const item of report.bad)issues.push(key+' '+item)
      await page.screenshot({path:out+'/'+key+'.jpg',quality:93})
    }
    for(const land of ['river','snow']){
      await page.goto(server.origin+'/?mode='+mode+'&scene='+land)
      await wait('#game[data-scene='+land+'][data-view="'+mode+'"]')
      const stamp=land==='snow'?'law':'boat'
      await wait('#game[data-near="'+stamp+'"]')
      if(mode==='map')for(const [width,height] of group){
        await page.setViewportSize({width,height})
        await inspect('#flat','play-'+land+'-'+width+'x'+height)
      }
      await open()
      for(const [width,height] of group){
        await page.setViewportSize({width,height})
        await inspect('#sheet','sheet-'+land+'-'+width+'x'+height)
      }
      console.log('checked',land,group.length,'viewports')
      if(!process.env.ROUTE){await close();continue}
      const stops=land==='river'?['tea','bell','canal','rice','boat']:['drum','terrace','letter','catkin','law']
      for(const [i,id] of stops.entries()){
        const flat=mode==='map'&&i%2===1
        if(flat)await close()
        const target=(flat?'#flat':'#sheet')+' .atlas-pin[data-go='+id+']'
        const point=process.env.POINT?i%2===0:i%2===1
        await press(target+(point?' .map-spot':''))
        await wait('#game[data-near="'+id+'"]')
        await page.waitForSelector('#route',{state:'hidden'})
        await press('#act');await wait('#sheet .choices')
        await press('#sheet [data-choice="0"]');await wait('#sheet blockquote')
        await close()
        await open()
        await wait('#sheet .atlas-pin.collected[data-go='+id+']')
        await inspect('#sheet',land+'-'+id+(mobile?'-touch':'-pc'))
        console.log(id,'reached and read')
      }
      await close()
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('checked',results.length,'maps',issues.length,'issues',issues.slice(0,5))
  assert.equal(issues.length,0)
}finally{
  await writeFile(out+'/report.json',JSON.stringify({results,issues},null,2))
  await browser.close();server.close()
}
