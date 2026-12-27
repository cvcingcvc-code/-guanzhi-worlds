const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const quoted=value=>{
  const v=String(value).replace(/[\r\n]+/g,' ')
  return '"'+(/^[\s\uFEFF]*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"'
}
const asCSV=row=>row.map(quoted).join(',')
export function worksheet({entries,identity,uses}){
  const headings=['版本','编号','名称','类别','环节','来源','作者或相关方','许可依据',...uses,'署名及保留事项','还要确认','说明','来源链接',
    '授权依据编号','适用地域与期限','接收者与交付形式','复核岗位','复核日','结论与待办']
  const rows=entries.map(r=>[identity,r.id,r.name,r.type,r.scope,r.source,r.holder,r.license,...r.uses,r.credit,r.next,r.note,r.links.join(' | '),'','','','','',''])
  return '\ufeff'+[headings,...rows].map(asCSV).join('\r\n')+'\r\n'
}
const css=`
:root{color-scheme:light;--paper:#f7f4eb;--ink:#162f31;--red:#973e25;--shade:#506463;--line:#d8d6c8;--serif:"Noto Serif CJK SC","Songti SC",serif;background:var(--paper);color:var(--ink);font:16px/1.65 system-ui,sans-serif}
*{box-sizing:border-box}
html,body{margin:0}
main{max-width:78rem;margin:auto;padding:1.4rem clamp(1rem,4vw,3rem) 4rem}
nav,.ident,menu,.filters,section,header,footer,.terms{display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}
nav,header,section,footer{justify-content:space-between}
nav{border-bottom:1px solid var(--line);padding-bottom:1.25rem}
nav b{background:var(--red);font-family:var(--serif);font-size:1.19rem;color:white;line-height:1;display:inline-block;padding:.44rem;border-radius:2px}
.ident{letter-spacing:.06em}
small,label,dt{font-size:.85rem;color:var(--shade)}
menu,p,dl,dd,h1,h2,h3{margin:0;padding:0}
h1,h2,h3{font-family:var(--serif);font-weight:650;text-wrap:pretty;line-height:1.46}
h1{font-size:clamp(1.9rem,4vw,2.8rem);letter-spacing:.06em;margin:.22rem 0 .65rem}
h2{font-size:1.21rem}h3{font-size:1.04rem;margin:1rem 0 .3rem}
header{padding:2.2rem 0 1.6rem}
header>div{max-width:40rem}
header p,footer,summary{font-size:.95rem;color:var(--shade)}
header section{gap:1.35rem;text-align:center}
section b{display:block;font:600 1.8rem/1.3 var(--serif)}
em{font-style:normal;color:var(--red);font-size:.82rem;letter-spacing:.1em}
button,input,select{border:1px solid #babcb0;border-radius:6px;background:#fffdf7;color:var(--ink);padding:.6rem .9rem;min-height:45px;font:inherit;font-size:.96rem}
select,button,summary{cursor:pointer}
summary{min-height:45px;padding:.6rem 0}
input,select{display:block;width:100%;max-width:100%;margin-top:.2rem}
#save{color:#fff;background:var(--ink);border-color:var(--ink)}
a{color:#176361;text-decoration-thickness:1px;text-underline-offset:4px}
:focus-visible{outline:3px solid #bf6e25;outline-offset:3px}
.filters{align-items:flex-end;background:#ece9dc;padding:1rem;border-radius:10px}
.filters label{flex:1 1 8rem;min-width:0}
.filters label:first-child{flex:2 1 15rem}
#status{font-size:.91rem;padding:1.13rem 0 .76rem}
[hidden]{display:none!important}
article{background:#fffdf7;border:1px solid var(--line);border-radius:9px;margin-bottom:1rem;padding:1.32rem 1.5rem;overflow-wrap:anywhere;break-inside:avoid}
article p{font-size:.95rem}
article section{align-items:baseline;margin-bottom:.55rem}
article small{font-size:.84rem}
.terms{margin:1.12rem 0;border-block:1px solid var(--line);padding:.8rem 0;gap:0}
.terms span{flex:1 1 9rem;color:var(--shade);font-size:.87rem}
.terms strong{color:var(--red);padding-left:.7rem;font-size:.94rem}
[data-state=license] strong{color:var(--ink)}
dl{display:grid;grid-template-columns:7rem auto;gap:.35rem .5rem}
dd,article a{font-size:.92rem}dt{padding-top:.05rem}
article a{min-height:45px;display:inline-block;margin:.55rem 1rem 0 0;padding:.55rem 0}
details{border-top:1px solid var(--line);margin-top:1rem;padding-top:.8rem}
details p{margin:.6rem 0;color:var(--shade)}code{font-size:.85rem}
footer{border-top:1px solid var(--line);margin-top:1.75rem;padding-top:1rem;overflow-wrap:anywhere}
#empty{padding:2rem}
@media(max-width:54rem){
header{gap:1rem;padding:1.45rem 0}header section{text-align:left}
header section b{font-size:1.38rem}.terms{row-gap:.5rem}
.terms span{flex-basis:50%}.filters label:first-child{flex-basis:100%}
article{padding:1rem}dl{grid-template-columns:5.3rem 1fr}
}
@media(max-width:32rem){
main{padding:1rem .88rem 2rem}
nav{gap:.8rem}nav menu,.filters button{width:100%}
nav button{flex:auto}
header section{gap:1rem}
.filters{gap:.65rem}.filters label{flex:1 1 46%}
select{padding-inline:.47rem}
article{padding:.95rem .8rem}article section{display:block}
article section small{display:block;margin-top:.3rem}
.terms strong{padding-left:.4rem}
dd,article p{font-size:.91rem}dl{grid-template-columns:4.2rem 1fr}
}
@media screen and (max-width:32rem), screen and (max-height:28rem){
nav{padding-bottom:.6rem;gap:.4rem}nav menu{gap:.4rem}
main{padding-block:1rem}header{padding:.8rem 0;gap:.5rem}
header section b{font-size:1.05rem;display:inline;margin-right:.26rem}
header section{gap:.67rem}
header h1{font-size:1.56rem;margin:.22rem 0}
header p{font-size:.87rem;line-height:1.5}
header em{font-size:.73rem}
.filters{padding:.6rem .75rem}
article dl dd{overflow-wrap:anywhere}
}
@media screen and (min-width:55rem) and (min-height:34rem){
.filters{position:sticky;top:.4rem;z-index:1;box-shadow:0 0 0 7px var(--paper)}
}
@page{size:A4;margin:14mm 15mm 18mm;@bottom-left{content:"问境 · 观止山河　 /　材料复核";font:9pt sans-serif;color:#425856}@bottom-right{content:counter(page) "　/　" counter(pages);font:9pt sans-serif;color:#425856}}
@media print{
:root{font-size:12px;background:white;color:#161918}
main{padding:0}menu,.filters,details,#empty{display:none!important}
header{padding:1rem 0;gap:.8rem}footer{break-inside:avoid;padding-top:.5rem;margin-top:.5rem;gap:.4rem;font-size:.86rem}nav a,footer a{display:none!important}
article{padding:1.1rem;border:1px solid #999;background:none}
article a{min-height:0;display:block;margin:.35rem 0;padding:0;font-size:10px;text-decoration:none}
a:after{content:"  " attr(href);word-break:break-all}
.terms span{flex-basis:24%}.terms{margin:.65rem 0;padding:.5rem 0}
dd,article p{font-size:1rem}
dl{grid-template-columns:7rem 1fr}
}
`
const control=`
const get=id=>document.getElementById(id)
const items=Array.from(document.querySelectorAll('article'))
const rows=get('worksheet').content.textContent.trimEnd().split('\\r\\n')
const select=()=>{
  const text=get('term').value.trim().toLowerCase()
  for(const item of items){
    const group=get('group').value,state=get('permit').value
    item.hidden=!!((text&&!item.textContent.toLowerCase().includes(text))||
      (group&&item.dataset.group!==group)||(state&&item.dataset.state!==state))
  }
  const count=items.filter(x=>!x.hidden).length
  get('status').textContent='显示 '+count+' / '+items.length+' 条，导出与打印跟随当前筛选'
  get('empty').hidden=!!count
  get('save').disabled=get('print').disabled=!count
}
get('filters').addEventListener('input',select)
get('filters').addEventListener('submit',e=>e.preventDefault())
get('filters').addEventListener('reset',event=>{
  event.preventDefault()
  for(const id of ['term','group','permit'])get(id).value=''
  select()
})
get('print').onclick=()=>window.print()
get('save').onclick=()=>{
  const filtered=rows.filter((row,i)=>!i||!items[i-1].hidden)
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([filtered.join('\\r\\n')+'\\r\\n'],{type:'text/csv;charset=utf-8'}))
  link.download='rights-'+document.body.dataset.build+'-'+(filtered.length-1)+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
select()
`
function row(r,uses,item){
  const state=r.uses.includes('待核')?'review':r.uses.includes('未授权')?'hold':'license'
  const parts=[['来源',r.source],['署名主体',r.holder],['许可依据',r.license],['保留事项',r.credit],['复核动作',r.next]]
  const links=r.links.map((url,i)=>{
    const a=new URL(url)
    if(a.protocol!=='https:')throw Error('Review URL '+r.id)
    return `<a href="${esc(a.href)}" target="_blank" rel="noreferrer noopener">${r.type==='古籍'?'卷段':'查看来源'} ${i+1} ↗</a>`
  }).join('')
  return `<article data-group="${esc(r.type)}" data-state="${state}">
    <section><h2>${esc(r.name)}</h2><small>${esc(r.type)}　/　${esc(r.scope)}　·　${esc(r.id)}</small></section>
    <p>${esc(r.note)}</p>
    <div class="terms">${uses.map((k,i)=>`<span>${k}<strong>${esc(r.uses[i])}</strong></span>`).join('')}</div>
    <dl>${parts.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    ${links}
    ${item?`<details><summary>比对文件与摘要</summary><p>原件 · <code>${item.original}</code></p><p>${item.target} · ${item.bytes} B · <code>${item.sha256}</code></p></details>`:''}
  </article>`
}
export function html({entries,identity,art,files,uses},csv){
  const id=identity.slice(0,12)
  const groups=Array.from(new Set(entries.map(r=>r.type))).map(v=>`<option>${esc(v)}</option>`)
  // A numeric entity preserves CRLF through the HTML parser for CSV export.
  const safe=esc(csv).replaceAll('\r','&#13;')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <link rel="icon" href="data:,"><title>素材与授权复核 · 问境 · 观止山河</title><style>${css}</style></head>
  <body data-build="${id}"><main>
  <nav aria-label="当前记录" id="start"><div class="ident"><b>观</b>问境 · 观止山河</div>
  <menu><button id="print">打印所选</button><button id="save">导出复核表 ↓</button></menu></nav>
  <header><div><em>交付审查　/　${id}</em><h1>素材从哪里来</h1>
  <p>以本次游戏构建为准。文件一致只说明版本可复现。公开展示、参赛或商用前，请逐项核对权利、实际贡献和 AI 声明。</p></div>
  <section aria-label="核对范围"><small><b>${files.length}</b>包内文件</small><small><b>${art.length}</b>图与模型原件</small><small><b>${entries.filter(x=>x.type==='古籍').length}</b>古籍摘引组</small></section></header>
  <form class="filters" id="filters" autocomplete="off">
    <label>检索<input id="term" type="search" placeholder="试试 乌篷船、全祖望、AI"></label>
    <label>类别<select id="group"><option value="">全部类别</option>${groups.join('')}</select></label>
    <label>使用条件<select id="permit"><option value="">全部条件</option><option value="review">待核</option><option value="hold">未授权</option><option value="license">依许可</option></select></label>
    <button type="reset">重置</button>
  </form>
  <p role="status" id="status">共 ${entries.length} 条</p>
  <noscript><style>menu,.filters{display:none}</style>脚本未启用，可逐条查阅并由浏览器打印。</noscript>
  <div id="empty" hidden>没有匹配的记录，请重置后再查。</div>
  ${entries.map(r=>row(r,uses,art.find(a=>'art-'+a.id===r.id))).join('')}
  <footer><p>供项目内部审查。未授权表示尚未取得原材料使用授权。依许可的条目仍须遵守附带条件。</p>
  <p>复核表留有授权依据、范围与期限、接收方、复核岗位、日期和结论。请由实际负责人填写，本页面不收集文件或签名。</p>
  <code>SHA-256　${identity}</code><a href="#start" style="display:inline-flex;align-items:center;min-height:45px" class="back">返回检索 ↑</a></footer>
  </main><template id="worksheet">${safe}</template><script>${control}</script></body></html>`
}
