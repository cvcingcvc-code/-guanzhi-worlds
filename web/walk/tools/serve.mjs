import {fileURLToPath} from 'node:url'
import {local} from '../../tests/serve.mjs'
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
console.log('观止 · 山河行记',server.origin+'/','| 嵌入示例',server.origin+'/embed.html')
process.on('SIGINT',()=>server.close())
