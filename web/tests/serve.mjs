import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname,resolve,sep} from 'node:path'
import {chromium} from 'playwright'

export const base=fileURLToPath(new URL('../dist',import.meta.url))
const mime={'.css':'text/css','.html':'text/html; charset=utf-8','.js':'application/javascript',
  '.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary',
  '.bin':'application/octet-stream','.mp4':'video/mp4','.json':'application/json','.md':'text/plain; charset=utf-8',
  '.woff':'font/woff','.woff2':'font/woff2'}
export async function local(options={}) {
  const requests=[],missing=new Set()
  const directory=options.directory??base
  const server=createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://127.0.0.1')
      const path=decodeURIComponent(url.pathname)
      if(!['GET','HEAD'].includes(req.method))throw Error('Method')
      const file=resolve(directory,'.'+(path.endsWith('/')?path+'index.html':path))
      if(!file.startsWith(directory+sep))throw Error('Invalid path')
      const cross=options.origin&&req.headers.origin===options.origin
      if(cross){
        res.setHeader('Access-Control-Allow-Origin',options.origin)
        res.setHeader('Timing-Allow-Origin',options.origin)
        res.setHeader('Vary','Origin')
      }
      if(options.csp)res.setHeader('Content-Security-Policy',options.csp)
      res.setHeader('X-Content-Type-Options','nosniff')
      const type=extname(file)
      if(missing.has(path))throw Error('Deliberately missing')
      if(!Object.hasOwn(mime,type))throw Error('Unknown extension')
      let body=options.files?.get(path)
      if(body===undefined)body=await readFile(file)
      body=Buffer.from(body)
      const size=body.length
      requests.push({path,size,cross:!!cross})
      // Optional test fixture for a response held open mid-body. The
      // ordinary page, routing and MIME-type checks above still apply.
      const stream=options.streams?.get(path)
      if(stream){stream(body,res,type);return}
      res.setHeader('Content-Type',mime[type])
      res.setHeader('Cache-Control',path.startsWith('/assets/')?'public, max-age=3600':'no-cache')
      res.setHeader('Accept-Ranges','bytes')
      const match=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
      if(match){
        const start=Number(match[1]),end=match[2]?Math.min(Number(match[2]),size-1):size-1
        if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
        res.statusCode=206
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
        body=body.subarray(start,end+1)
      }
      res.setHeader('Content-Length',body.length)
      res.end(req.method==='HEAD'?undefined:body)
    }catch{
      requests.push({path:req.url,status:404})
      res.writeHead(404,{'Cache-Control':'no-store'})
      res.end()
    }
  })
  await new Promise((done,reject)=>{server.on('error',reject);server.listen(0,'127.0.0.1',done)})
  return {origin:'http://127.0.0.1:'+server.address().port,requests,missing,
          close(){server.closeAllConnections();server.close()}}
}
export function launch(){return chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info']})}
export function diagnostics(page) {
  page.setDefaultTimeout(100000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,900))})
  return errors
}

export const fixture=(host='')=>new Map([
  ['/probe.html','<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="'+host+'/viewer.css"><title>测试</title></head><body class="gz-embed"><main id="world"></main><aside id="next"></aside></body></html>']
])
export async function open(page,origin,options={},host=origin){
  await page.goto(origin+'/probe.html')
  return await page.evaluate(async({options,host})=>{
    const start=performance.now()
    const {initialize}=await import(host+'/index.js')
    window.errors=[]
    window.world.addEventListener('gz:error',e=>window.errors.push(String(e.detail.error)))
    window.player=initialize(window.world,options)
    const ok=await player.ready
    return {ok,elapsed:performance.now()-start,...player.getState(),errors:window.errors}
  },{options,host})
}
