// Node standard library only. Only files that pass the local inventory
// are kept in memory and served. Nothing is written back to the kit.
import {createServer} from 'node:http'
import {readFile,lstat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {join,extname} from 'node:path'

const root=fileURLToPath(new URL('./',import.meta.url))
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const media={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.md':'text/plain; charset=utf-8','.jpg':'image/jpeg','.svg':'image/svg+xml','.bin':'application/octet-stream','.webp':'image/webp'}
const allowed=/^(?:(?:app\/(?:art\/)?|frames\/)?[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:bin|js|html|css|jpg|svg|webp|md)|run\.mjs|START\.txt)$/
async function check(){
  const raw=await readFile(join(root,'inventory.json'),'utf8')
  const list=JSON.parse(raw)
  if(list.format!==1||!Array.isArray(list.files)||!list.files.length||list.files.length>500)
    throw Error('清单格式不符')
  const records=new Map(),seen=new Set()
  for(const item of list.files){
    if(typeof item.path!=='string'||!allowed.test(item.path)||seen.has(item.path))throw Error('清单含未知项')
    seen.add(item.path)
    const parts=item.path.split('/')
    let p=root
    for(const part of parts){
      p=join(p,part)
      if((await lstat(p)).isSymbolicLink())throw Error('请使用原始包中的完整文件')
    }
    const stat=await lstat(p)
    if(!stat.isFile()||stat.size!==item.bytes||stat.size>16*1024*1024)throw Error('文件大小异常 '+item.path)
    const body=await readFile(p)
    if(hash(body)!==item.sha256)throw Error('内容校验失败 '+item.path)
    const type=media[extname(p)]
    if(type)records.set('/'+item.path,{body,type})
  }
  for(const path of ['index.html','desk.js','desk.css','explain.html','explain.css','explain.js','diagram-system.svg','diagram-guide.svg','diagram-play.svg','diagram-publish.svg','app/index.html','app/main.js','app/NOTICE.md','app/art/boat.bin','app/art/bay.bin','run.mjs','START.txt']){
    if(!seen.has(path))throw Error('缺少 '+path)
  }
  console.log('文件一致',seen.size,'项 | 构建',list.build.slice(0,12))
  return records
}
async function main(){
  const opt=process.argv.slice(2)
  if(opt.length>1||opt.length&&!/^(?:--check|--port=\d{1,5})$/.test(opt[0]))throw Error('参数可用 --check 或 --port=4191')
  const port=opt.length&&opt[0]!=='--check'?Number(opt[0].slice(7)):4190
  if(port!==0&&port<1024||port>65535)throw Error('请选择 1024 至 65535 的端口')
  const records=await check()
  if(opt[0]==='--check')return
  const server=createServer((req,res)=>{
    const deny=status=>{res.writeHead(status,{'Cache-Control':'no-store'});res.end()}
    if(req.headers.host!=='127.0.0.1:'+server.address().port||req.headers['sec-fetch-site']==='cross-site')return deny(403)
    if(req.method!=='GET'&&req.method!=='HEAD')return deny(405)
    const path=req.url.split('?')[0]
    const item=records.get(path==='/'||path==='/app/'?path+'index.html':path)
    if(!item)return deny(404)
    const {type,body}=item
    res.writeHead(200,{
      'Content-Type':type,'Content-Length':body.length,
      'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
      'X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN',
      'Cross-Origin-Resource-Policy':'same-origin',
      'Content-Security-Policy':"default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-src 'self'; frame-ancestors 'self'; worker-src 'self' blob:; base-uri 'none'; object-src 'none'; form-action 'self'",
      'Permissions-Policy':'microphone=(),camera=(),geolocation=()'
    })
    res.end(req.method==='HEAD'?undefined:body)
  })
  server.once('error',err=>{
    console.error(err.code==='EADDRINUSE'?'端口占用。用 node run.mjs --port=4191 改端口。新端口不共享旧存档。':'本地服务未能打开。')
    process.exitCode=1
  })
  server.listen(port,'127.0.0.1',()=>{
    console.log('问境 · 本机演练  http://127.0.0.1:'+server.address().port+'/')
    console.log('演示结束按 Ctrl+C 关闭。请勿在共享浏览器留下个人资料。')
  })
}
main().catch(error=>{
  console.error('未启动。请重新解压完整文件，或打开 index.html 查看静态备份。')
  console.error(error.code||error.message)
  process.exitCode=1
})
