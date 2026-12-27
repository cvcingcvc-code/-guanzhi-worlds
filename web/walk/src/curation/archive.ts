import {sheet,type Sheet,Invalid} from './schema'

const dbName='wenjing.local-curation.v1'
const failure='本机版本库暂时不可用。请先导出备份，检查存储权限和剩余空间。'
export type Label={id:string;rev:number;title:string;state:Sheet['state'];date:number}
export type Edition={id:string;rev:number;data:Sheet;date:number}
export function reference(id:string,rev:number){
  if(!/^[a-f0-9]{24}$/.test(id)||!Number.isSafeInteger(rev)||rev<1||rev>999999)throw new Invalid('版本号无效')
  return id+'.'+rev
}
export function parseRef(key:string){
  const [id,s]=key.split('.'),rev=Number(s)
  if(reference(id,rev)!==key)throw new Invalid('版本地址不完整')
  return {id,rev}
}
function book(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    let finished=false
    const fail=()=>{finished=true;clearTimeout(timer);reject(new Invalid(failure))}
    const timer=setTimeout(fail,4500)
    try{
      const request=indexedDB.open(dbName,1)
      request.onblocked=request.onerror=fail
      request.onupgradeneeded=()=>{
        const db=request.result
        db.createObjectStore('heads')
        db.createObjectStore('revisions')
        db.createObjectStore('labels')
      }
      request.onsuccess=()=>{
        clearTimeout(timer)
        const db=request.result
        if(finished){db.close();return}
        db.onversionchange=()=>db.close()
        resolve(db)
      }
    }catch{fail()}
  })
}
async function transact<T>(write:boolean,run:(tx:IDBTransaction,done:(t:T)=>void,stop:()=>void)=>void):Promise<T>{
  const db=await book()
  try{
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction(['heads','labels','revisions'],write?'readwrite':'readonly')
      let result:T
      tx.oncomplete=()=>resolve(result)
      tx.onabort=()=>reject(new Invalid(failure))
      run(tx,x=>{result=x},()=>{
        reject(new Invalid('另一页已保存新版本。请另存副本，或在版本库打开最新稿。'))
        tx.abort()
      })
    })
  }finally{db.close()}
}
export function save(raw:Sheet,parent?:{id:string;rev:number}){
  const data=sheet(raw)
  const id=parent?.id??Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
  const prev=parent?.rev??0
  const rev=prev+1,date=Date.now(),key=reference(id,rev)
  return transact<Edition>(true,(tx,done,stop)=>{
    const heads=tx.objectStore('heads'),request=heads.get(id)
    request.onsuccess=()=>{
      if((request.result?.rev??0)!==prev)return stop()
      const label:Label={id,rev,title:data.title,state:data.state,date}
      const record={id,rev,data,date}
      tx.objectStore('revisions').add(record,key)
      tx.objectStore('labels').add(label,[id,rev])
      heads.put(label,id)
      done(record)
    }
  })
}
export async function read(id:string,rev:number):Promise<Edition>{
  const key=reference(id,rev)
  const record=await transact<Edition>(false,(tx,done)=>{
    const result=tx.objectStore('revisions').get(key)
    result.onsuccess=()=>done(result.result)
  })
  if(!record||record.id!==id||record.rev!==rev||!Number.isFinite(record.date))throw new Invalid('这台设备找不到指定版本。请从备份恢复，或返回工作台选稿。')
  return {id,rev,date:record.date,data:sheet(record.data)}
}
export async function list(id?:string){
  if(id)reference(id,1)
  const labels=await transact<Label[]>(false,(tx,done)=>{
    const q=id?tx.objectStore('labels').getAll(IDBKeyRange.bound([id,1],[id,999999])):tx.objectStore('heads').getAll()
    q.onsuccess=()=>done(q.result)
  })
  return labels.filter(r=>r&&typeof r.title==='string'&&typeof r.id==='string'&&/^[a-f0-9]{24}$/.test(r.id)&&Number.isSafeInteger(r.rev)&&r.rev>0&&Number.isFinite(r.date))
    .sort((a,b)=>id?b.rev-a.rev:b.date-a.date)
}
