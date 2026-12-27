// The ledger describes a single game build. An artifact's provenance and a
// grant to exploit it are deliberately independent. No action here grants rights.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'

export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const project='项目发起人确定方向，Codex 辅助制作。具体署名及权利人待确认'
const keep='核对实际贡献、权利主体及校方协议，留存范围、地域、期限、署名和转授权证明'
const internal='当前仅按项目任务制作及私下演练，未核到整套作品对外许可'
const check=['待核','待核','待核','待核']
const restricted=['未授权','未授权','未授权','未授权']
const conditional=['依许可','依许可','依许可','依许可']
const work=(id,name,type,scope,source,note,more={})=>({
  id,name,type,scope,source,holder:project,license:internal,
  uses:check,credit:'是，分列实际贡献和 AI 辅助',next:keep,note,links:[],...more
})
const pics=[
  ['river','arch','J134','临河门洞'],['river','stern','J133','船尾'],['river','tea','J83','茶桌'],
  ['snow','axis','S85','雪中中轴'],['snow','gallery','S55','红廊'],['snow','lantern','S82','灯下']
]
export const artworks=[
  ...pics.map(([scene,key,code,name])=>[key,name,'assets/'+scene+'/'+key+'.webp','evidence/web/geometry/'+code+'/poster.json','art/'+key+'.webp']),
  ...[['bay','G20','明间'],['boat','G05','乌篷船']].map(([key,code,name])=>
    [key,name,'parts/assets/'+key+'.glb','evidence/web/parts/'+code+'/'+key+'.json','art/'+key+'.bin'])
]

const deps={
  three:['three.js authors','MIT','LICENSE','运行库','三维绘制。构建处理也使用 Three.js','https://github.com/mrdoob/three.js/'],
  fflate:['Arjun Barrett','MIT','LICENSE','运行库','兼容解压。演练包另用其构建 ZIP','https://github.com/101arrowz/fflate'],
  meshoptimizer:['Arseny Kapoulkine','MIT','LICENSE.md','制作工具','构建阶段解码与简化，浏览器不下载工具'],
  esbuild:['Evan Wallace','MIT','LICENSE.md','制作工具','构建和依赖核对'],
  typescript:['Microsoft 与贡献者','Apache-2.0','LICENSE.txt','制作工具','类型检查'],
  '@types/three':['Microsoft Corporation','MIT','LICENSE','制作工具','开发用类型声明'],
  playwright:['Microsoft 与贡献者','Apache-2.0','LICENSE','制作工具','自动操作与实机截图'],
  'gltf-validator':['Khronos Group 与贡献者','Apache-2.0','LICENSE','制作工具','原工程格式验证']
}
const normalize=s=>s.replace(/\s+/g,' ').trim()
export async function dependencyChecks(included){
  const meta=JSON.parse(await readFile('package.json','utf8'))
  const pins=JSON.parse(await readFile('package-lock.json','utf8')).packages
  const notice=await readFile('THIRD_PARTY.md','utf8')
  const direct=Object.keys({...meta.dependencies,...meta.devDependencies})
  assert.deepEqual(direct.sort(),Object.keys(deps).sort(),'Unaccounted direct dependency')
  const licenseFiles=[],items=[]
  for(const [name,[holder,license,filename,scope,note,url]] of Object.entries(deps)){
    const mod='node_modules/'+name
    const info=JSON.parse(await readFile(mod+'/package.json','utf8'))
    const copy=await readFile(mod+'/'+filename,'utf8')
    assert.equal(info.version,pins[mod].version)
    assert.equal(info.version,meta.dependencies[name]??meta.devDependencies[name])
    assert.equal(info.license,license)
    assert.equal(included.has(name),scope==='运行库',name+' use scope')
    const retained=['运行库'].includes(scope)||name==='meshoptimizer'
    if(retained){
      assert(normalize(notice).includes(normalize(copy)),name+' full license missing')
      assert(notice.toLowerCase().includes(name.replace('three','three.js')+' '+info.version),name+' version')
    }
    const path=mod+'/'+filename
    licenseFiles.push({path,version:info.version,integrity:pins[mod].integrity,sha256:sha(copy),inNotice:retained})
    const credit=license==='MIT'?'副本或实质部分保留版权、许可及免责全文':'分发时附原许可、保留声明和适用 NOTICE，标注修改'
    items.push(work('npm-'+name,name+' '+info.version,'第三方',scope,'web/'+path+' · web/package-lock.json',note,{
      holder,license,uses:conditional,credit,next:retained?'核对接收包随附 NOTICE.md，另审整体材料权利':'工具未随游戏交付，打包依赖或工具链时另核',
      links:[url||'https://www.npmjs.com/package/'+name+'/v/'+info.version]
    }))
  }
  return {licenseFiles,items}
}
const owner={
  KR3l0002:'刘义庆编撰',KR3i0019:'陆羽',KR4h0140:'张继，清编《全唐诗》',
  KR2a0023:'魏征等撰《隋书》',KR2a0001:'司马迁',KR2k0044:'清修《浙江通志》编纂者',
  KR4f0025:'朱彝尊',KR4f0054:'全祖望',KR4e0201:'王世贞',KR4f0059:'钱大昕',KR4f0004:'弘历',
  KR3h0018:'郭熙述，郭思编'
}
async function books(){
  const compiled=await build({
    stdin:{contents:'export {knowledge} from "./archive/knowledge";export {mountainReading} from "./stories"',resolveDir:resolve('walk/src')},
    format:'esm',bundle:true,write:false
  })
  const {knowledge,mountainReading:m}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].contents).toString('base64'))
  assert(knowledge.length>=25)
  return [...knowledge,{id:'mountain',name:'画论对读',kind:'画论',stage:{name:'咏雪后独立对读'},limit:'另据宋人画论。不能替代东晋咏雪的依据。',
    source:{title:m.book,edition:'文渊阁四库全书 · WYG',format:'整理节录',links:[m.passage,m.authors]}}].map(({id,name,kind,stage,limit,source})=>{
    const {title,edition,links,format}=source
    assert(title&&edition&&links.length&&limit)
    const names=new Set()
    for(const url of links){
      const match=/^https:\/\/github\.com\/kanripo\/(KR\w{6})\/blob\/[0-9a-f]{40}\/\1_\d+\.txt#L(\d+)-L(\d+)$/.exec(url)
      assert(match&&owner[match[1]]&&Number(match[2])<=Number(match[3]),'Review source '+id)
      names.add(owner[match[1]])
    }
    return work('ref-'+id,name,'古籍',format,title+' · '+edition,kind+' · 借景于'+stage.name+'。'+limit,{
      links,holder:[...names].join('、')+'。电子录入及整理权利人待核',
      license:'古籍短引，Kanripo 电子版本、校录与现代解释分别确认',
      credit:'是，列作者、篇名、底本、卷段及编辑方式',
      next:'待文史与授权复核，核实适用引文规则、转简和节略。必要时更换可授权底本'
    })
  })
}
const refList=[
 ['R01','雪中河市与灰模','柒月陸 @julsix2333','references'],
 ['R02','乾清门','故宫博物院，刘鸿武','references'],
 ['R03','圆明园','数字生命卡兹克','new-references'],
 ['R04','清明上河图世界','数字生命卡兹克','new-references'],
 ['R05','风雪皇城','ZHULIN968','imperial-references'],
 ['R06','万重宫阙','TommyLS0720','imperial-references'],
 ['R07','建筑、桥与角楼','故宫博物院','imperial-references']
]
async function references(){
  return Promise.all(refList.map(async ([id,name,author,doc])=>{
    const source='docs/'+doc+'.md'
    const text=await readFile('../'+source,'utf8')
    const section=text.split('## '+id+' · ')[1]?.split('\n## ')[0]
    const links=Array.from(section?.matchAll(/\]\((https:\/\/(?:x\.com|www\.dpm\.org\.cn)\/[^)]+)\)/g)||[],m=>m[1])
    assert(links.length,id)
    return work(id,name,'外部参考','仅观察',source+' · '+id,'依据项目原参考卡。只留观察和转化说明，未取得原媒体使用许可。',{
      holder:author+'（原署名，最终权利人需核）',license:'未获转载或改编原媒体许可',uses:restricted,
      credit:'保留原作者与原帖出处，不能以署名代替授权',next:'不得把原图、音轨或视频放入演示包，复用须先取得授权',links
    })
  }))
}
export async function rights(art,items){
  const p=(key,name,what,src,note)=>work(key,name,what,'游戏','web/walk/'+src,note)
  const entries=[
    p('game','三维行走、寻路与接入','项目代码','src/main.ts · src/navigation.ts · src/contract.ts','自有分支实现。程序、设计稿及导出接口分开确认。'),
    p('stage','江南与京华环境','模型','src/river.ts · src/palace.ts · src/bridge.ts','程序几何及场景组合，参考传统建筑。借景与测绘复原分开。'),
    p('life','旅人、居民与白鹭','模型','src/puppet.ts · src/resident.ts · src/egret.ts','程序造型、步态和行为。不使用第三方游戏角色。'),
    p('props','任务器物、卷宗与书箱','模型','src/family-props.ts · src/history-models.ts · src/prop-view.ts','为玩法设计的近观与操作模型，未据文物实测。'),
    p('texture','接触阴影、灯光与材质','纹理','src/field.ts · src/kit.ts · src/light.ts','运行时生成纹理和着色，保留原构件的顶点信息，另核静帧和源模型。'),
    p('ui','印、三卷与功能图标','图片','seal.svg · folios.svg · src/icons.ts','项目中绘制的矢量路径，另核字形和题字。'),
    p('fx','风雨、钟鼓、脚步与划水','音效','src/sound.ts','Web Audio 程序合成，未随游戏交付录音。模拟声音不作历史复原。'),
    p('music','环境音符与提示短音','音乐','src/sound.ts','运行时合成。游戏包没有独立乐曲文件。外部录制、编曲和再使用需另核。'),
    p('culture','导读、活动与中英讲解','文化资料','src/archive/ · src/curation/ · src/verse.ts','含 Codex 辅助英注、虚构场景、当代拟句及活动样稿。场馆、外语、内容与出版审核未完成。'),
    p('ai','离线问答、排序和评测','AI 辅助','src/guide/ · tests/','Codex 参与开发、合成语料和测试。运行时规则与检索，未接商业大模型。复核样例代表性与赛道 AI 限制。'),
    work('process','程序制作与决策证据','AI 辅助','制作过程','README.md · docs/interview.md · docs/walk-iterations.md','项目发起人定选题、用途和审美标准。Codex 参与建模、渲染、代码、内容、交互、测试、材料与剪辑。不可代填学生或教师贡献。'),
    work('font','设备系统字体','字体','系统提供','web/walk/walk.css · web/walk/host.css','游戏使用设备可用字形。未打包字体，不代替对导出物、截图、视频和印刷物的复核。',{
      holder:'各设备字体权利人',license:'依设备、字体与使用方式分别核查',credit:'依各字体许可确认',next:'核查演示机和导出载体用字，另装或内嵌须留证'
    }),
    work('noto','Noto Serif CJK 与题额','字体','画面用字','docs/assets.md · web/THIRD_PARTY.md','模型画面中的字形与字体软件分列。原展厅标题子集 Guanzhi Title 未随游戏交付。',{
      holder:'Google、Adobe 及贡献者，详随附许可',license:'SIL OFL 1.1',uses:conditional,
      credit:'分发字体保留原版权与许可，衍生字体按条款命名和许可',next:'勿单独售卖字体。另核实际字库版本、保留名和衍生文件',
      links:['https://github.com/notofonts/noto-cjk']
    }),
    work('player','玩家自题、行记、录入稿与照片','参与者内容','不随包','web/walk/src/album.ts · src/curation/archive.ts','本机记录不进入制作台账。展示、征集或录屏前单独取得同意，未成年人另核监护、学校与退出流程。',{
      holder:'实际作者及相关权利人',license:'未取得用户内容二次使用许可',uses:restricted,
      credit:'按授权意愿署名，先脱敏',next:'仅用合成示例彩排，不公开真实来宾数据'
    }),
    ...art.map(({id,name,source,record,target})=>work('art-'+id,name,target.endsWith('.bin')?'模型':'图片','游戏','web/'+source+' · '+record,
      '产物 '+target+'。'+(target.endsWith('.bin')?'GLB 重新处理为近远网格，原始几何与烘焙另看构件记录。':'从原工程静帧导出，交付副本与 WebP 原件逐字节一致。'))),
    ...items,...await books(),...await references()
  ]
  assert.equal(entries.length,new Set(entries.map(r=>r.id)).size)
  return entries
}
