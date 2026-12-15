/** Pair saved cache tests with the same lighting, geometry, viewport and browser. */
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

const [oldPath,newPath]=process.argv.slice(2)
const read=async file=>JSON.parse(await readFile(file,'utf8'))
const compare=async(a,b)=>{
  const [old,now]=await Promise.all([read(a),read(b)])
  for(const key of ['manifest','shot','quality','width','browser'])assert.equal(old[key],now[key],key)
  const pairs=[]
  for(const i of old.poses.keys())for(const key in old.poses[i])pairs.push([old.poses[i][key],now.poses[i][key]])
  for(const i of old.performance.keys())pairs.push([old.performance[i].last,now.performance[i].last])
  for(const key in old.resize)pairs.push([old.resize[key],now.resize[key]])
  assert.equal(pairs.length,25)
  for(const [first,second] of pairs){
    for(const k of ['time','pose','w','h','hash'])assert.deepEqual(first[k],second[k],k)
    for(const key of ['weatherPixels','primary','neighbours','back','unlit']){
      assert.equal(first.raster[key],second.raster[key],key)
    }
    const extra=second.raster.rasterBytes-first.raster.rasterBytes
    if(now.shot==='axis')assert.ok(extra>=0&&extra<=4*now.width*now.width*9/16+65536)
    else if(['tea','arch','stern'].includes(now.shot))assert.ok(extra>=0&&extra<=8*now.width*now.width*9/16+65536)
    else assert.equal(extra,0)
  }
  console.log(now.shot,now.quality,pairs.length,'matches')
}
if(oldPath||newPath)await compare(oldPath,newPath)
else for(const shot of ['gallery','lamp'])await compare(...[40,41].map(n=>join('evidence/web/hold','W'+n+shot+'.json')))
