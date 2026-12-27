// Compare moving and settled exposures on a common grid. The two
// images intentionally have different resolutions, mesh LODs and
// particle budgets. This measures discontinuities, not pixel identity.
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {launch} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/shade-passes')
const source=JSON.parse(await readFile(join(out,'passes.json'),'utf8'))
const image=async name=>'data:image/png;base64,'+(await readFile(join(out,name+'.png'))).toString('base64')
const browser=await launch()
try{
  const page=await browser.newPage()
  assert.equal(source.engine,browser.version())
  const w=Math.round(72*source.width/Math.min(source.width,source.height))
  const h=Math.round(72*source.height/Math.min(source.width,source.height))
  const rows=[]
  for(const {land,name,mode} of source.frames){
    if(mode!=='restored')continue
    const read=await page.evaluate(async({moving,rest,w,h})=>{
      const sample=async encoded=>{
        const pic=new Image();pic.src=encoded;await pic.decode()
        const canvas=document.createElement('canvas')
        canvas.width=w;canvas.height=h
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(pic,0,0,w,h)
        return ctx.getImageData(0,0,w,h).data
      }
      const a=await sample(moving),b=await sample(rest)
      const round=x=>Math.round(x*100)/100
      const rgb=[0,0,0],diff=[]
      for(let i=0;i<a.length;i+=4){
        let sum=0
        for(let j=0;j<3;j++){
          const v=a[i+j]-b[i+j]
          sum+=Math.abs(v);rgb[j]+=v
        }
        diff.push(sum/3)
      }
      diff.sort((x,y)=>x-y)
      const n=diff.length
      return {mae:round(diff.reduce((p,v)=>p+v)/n),p95:round(diff[Math.floor(n*.95)]),bias:rgb.map(x=>round(x/n))}
    },{w,h,moving:await image(name+'-moving'),rest:await image(name+'-restored')})
    console.log(name,read)
    rows.push({land,name,...read})
  }
  assert(rows.length>=7)
  const avg=key=>Math.round(rows.reduce((sum,row)=>sum+row[key],0)*100/rows.length)/100
  const report={width:source.width,height:source.height,w,h,rows,mae:avg('mae'),p95:avg('p95')}
  await writeFile(join(out,'tone.json'),JSON.stringify(report,null,2)+'\n')
  console.log('All poses',report.mae,report.p95)
  if(process.env.REFERENCE){
    const base=JSON.parse(await readFile(process.env.REFERENCE,'utf8'))
    assert.deepEqual([w,h,rows.map(row=>row.name)],[base.w,base.h,base.rows.map(row=>row.name)])
    for(const key of ['mae','p95'])assert(report[key]<base[key],'Overall '+key+' should improve')
    for(const focus of ['court','bridge','tea']){
      const get=data=>data.rows.find(row=>row.name===focus)
      assert(get(report).mae<get(base).mae,'Motion lighting should be closer at '+focus)
    }
  }
}finally{await browser.close()}
