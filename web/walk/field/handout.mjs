const text=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const programmes={
  night:['雪夜抉择','90 秒'],
  film:['数字艺术','30 秒'],
  walk:['三站成笺','3 分钟'],
  tech:['计算机设计','5 分钟'],
  pilot:['创新创业','3 分钟']
}
const two=n=>String(n).padStart(2,'0')
const tick=n=>two(Math.floor(n/60))+':'+two(n%60)
export function notes(data,build){
  const links=[],slides=[]
  for(const [chapter,[key,[name,duration]]] of Object.entries(programmes).entries()){
    const story=data.tracks[key]
    links.push(`<a href="#${key}"><span>${two(chapter+1)}</span>${name}<small>${duration}　 ·　 第 ${two(slides.length+2)} 页</small></a>`)
    for(const [i,[end,title,words,actions,shot,caption]] of story.entries()){
      const no=two(slides.length+2)
      slides.push(`<section ${i===0?'id="'+key+'"':''} class="slide">
        <header><a href="#top">问境　·　观止山河</a><span>${name}　/　${duration}</span></header>
        <div class="body">
          <figure><img src="frames/${text(shot)}.jpg" alt="${text(caption)}"><figcaption>实机截图　·　${text(caption)}</figcaption></figure>
          <article>
            <div class="cue"><b>${two(i+1)}　/　${two(story.length)}</b><span>${tick(story[i-1]?.[0]??0)} – ${tick(end)}</span></div>
            <h2>${text(title)}</h2>
            <p class="words">${text(words)}</p>
            <aside><b>手上动作</b><p>${text(actions)}</p></aside>
          </article>
        </div>
        <footer><span>内部演练　·　开发留图，非实时演示</span><span>${no}</span></footer>
      </section>`)
    }
  }
  return `<!DOCTYPE html><html lang="zh-CN"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>问境 · 观止山河 | 分段讲稿与实机留图</title>
  <link rel="icon" href="./app/seal.svg" type="image/svg+xml">
  <style>
    *{margin:0;box-sizing:border-box}
    :root{--paper:#f6f0e3;--ink:#193737;--red:#96452c;--serif:"Songti SC","Noto Serif CJK SC","STSong",SimSun,serif}
    body{font-family:system-ui,"Noto Sans CJK SC",sans-serif;color:var(--ink);background:#0e2628}
    a{text-decoration:none;color:inherit}
    .slide{width:min(100vw,177.777vh);aspect-ratio:16/9;container-type:inline-size;background:var(--paper);margin:1.5em auto;break-after:page;display:grid;grid-template-rows:11% 79% 10%;padding:0 0.25%}
    .slide:last-child{break-after:avoid}
    header,footer,.cue,#top nav a{display:flex;align-items:center;justify-content:space-between}
    header,footer{margin:0 3.2cqw;font-size:1.38cqw;color:#716348;letter-spacing:.07em}
    header a{font:600 1.62cqw var(--serif);color:var(--ink)}
    footer{font-size:1.24cqw;border-top:1px solid #b9b39f;margin-top:1.35cqw}
    .body{display:grid;padding:0 3.2cqw;grid-template-columns:48cqw 1fr;gap:3.2cqw;min-height:0}
    figure{display:flex;flex-direction:column;align-items:stretch;background:#153434;min-height:0;position:relative}
    figure img{width:100%;height:calc(100% - 3.7cqw);object-fit:contain}
    figcaption{display:flex;align-items:center;padding:0 1.5cqw;background:#0b292a;color:#f2e2c1;flex:auto;font-size:1.28cqw}
    article{display:flex;flex-direction:column;padding:1.2cqw 0 1cqw}
    h2{font:600 2.88cqw/1.38 var(--serif);margin:2cqw 0 1.3cqw;letter-spacing:.03em}
    .cue{font-size:1.6cqw;font-variant-numeric:tabular-nums;color:#716348}
    b{color:var(--red);font-weight:600}
    .words{font:500 2cqw/1.72 var(--serif)}
    aside{margin-top:auto;border-top:1px solid #bfb59e;padding-top:1.2cqw;font-size:1.52cqw;line-height:1.68;color:#334945}
    aside b{font-size:1.32cqw;letter-spacing:.11em}
    aside p{padding-top:.4cqw}
    #top{background:#173934;color:var(--paper);grid-template-columns:49% 51%;grid-template-rows:1fr}
    #top .title{padding:6cqw 3cqw 5cqw 4cqw;display:flex;flex-direction:column}
    #top img{height:4cqw;width:4cqw;margin-bottom:4.4cqw}
    #top h1{font:500 4.05cqw/1.34 var(--serif);letter-spacing:.06em}
    #top .title>p{font-size:1.9cqw;color:#f6d39b;margin-top:1.2cqw}
    #top .byline{margin-top:auto;color:#d8dbc8;font-size:1.42cqw;line-height:1.91}
    #top nav{background:var(--paper);color:var(--ink);padding:7.6cqw 4cqw}
    #top nav a{font:600 2.07cqw var(--serif);gap:2cqw;min-height:8.05cqw;border-bottom:1px solid #bbb29f}
    #top nav span{color:var(--red);font:500 1.5cqw system-ui}
    #top nav small{margin-left:auto;font:500 1.28cqw system-ui;color:#6e583a}
    @page{size:1280px 720px;margin:0}
    @media print{body{background:white;print-color-adjust:exact;-webkit-print-color-adjust:exact}.slide{width:1280px;height:720px;margin:0}}
  </style>
  </head><body>
  <section id="top" class="slide">
    <div class="title"><img alt="" src="app/seal.svg"><h1>问境 · 观止山河</h1>
    <p>分段讲稿与实机留图</p>
    <div class="byline">先选一场，按时间提示讲述。点击页眉返回目录。<br>
      画面来自历次开发测试，正式讲解以现场版本为准。<br>
      讲述时长为内部预设，未取得正式赛规。<br><br>
      游戏构建　${text(build)}</div>
    </div>
    <nav>${links.join('')}</nav>
  </section>
  ${slides.join('\n')}
  </body></html>`
}
