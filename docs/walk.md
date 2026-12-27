# 观止 · 山河行记

[国赛演示依据](competition.md) · [现场脚本和断网演练包](onsite.md) · [从资料到试走](curation.md) · [试点交付](commercial.md) · [验收](acceptance.md)

从乌篷渡登舟，在雪夜里划过听雨桥。或是自己走进红墙和长廊，看看一件旧物能牵出什么故事。玩家可以走自己的路，也可以打开游览图，请旅人沿路走到其中一处。在临水茶寮可以辨水、下茶，去东廊可以击缶、替御史记事。在照雪梅拂风咏雪，给刚拍下的游境选配一句诗，或自己写五个、七个汉字。读完一境五篇，行记会按实际的发现顺序排印一张纪念笺。

本页记录独立开发分支 `codex/wenjing-story-walk`。游戏与原有展厅分别构建，保留原来的影片、六镜头、展板和独立构件。开发自验与观众体验分开记录。

| 桥下听钟 | 茶寮辨沸 | 东廊记事 |
|:---:|:---:|:---:|
| <img width="236" alt="听雨桥下的乌篷船与故事标记" src="../evidence/walk/12-bridge.jpg"> | <img width="236" alt="气泡沿锅壁连成串，玩家判断舀水时机" src="../evidence/walk/19-water.jpg"> | <img width="236" alt="转动陶缶，替赵国御史填写两国国君" src="../evidence/walk/20-choices.jpg"> |

| 选玩法 | 按风向看柳絮 | 给梅下留影题句 |
|:---:|:---:|:---:|
| <img width="206" alt="从左上游境名进入四个可选体验" src="../evidence/walk/30-map.jpg"> | <img width="206" alt="点盐和柳絮，再横划窗景" src="../evidence/walk/27-observe.jpg"> | <img width="222" alt="我的题签，一群白蝶绕灯飞" src="../evidence/walk/29-blossom.jpg"> |

[三分钟演示](walk-demo.md) · [动作和出处](#亲手试一试) · [网页接入](#嵌入网页) · [前五轮复核](walk-review.md) · [持续优化、实图和性能](walk-iterations.md)

## 运行

在授权的云端环境，使用 Node.js 22 或更新版本。依赖跟随 `web/package-lock.json`。从仓库根执行以下命令。

```sh
npm --prefix web ci --ignore-scripts --no-audit --no-fund
npm --prefix web run build:walk
npm --prefix web run preview:walk
```

命令输出本机回环地址和 `embed.html` 示例。`web/walk-dist/` 是完整静态目录，需用 HTTP(S) 提供文件，原展厅仍由 `npm --prefix web run site` 构建。这里没有自动发布任务。

- 手机上左手拖摇杆，右手拖空白处环看。双指开合调整远近，电脑可用滚轮、加减键或 0 复位。在“玩法与设置”点“静赏”隐藏界面，右上角退出。电脑也可用 I 和 Esc。也可以轻点可通行的地面。右下角眼睛换视角，点金标或“读故事”进入，关掉后回到原处。
- 电脑上 WASD 或方向键行走，Shift 快走，拖动环看，Q 和 R 转向，V 切换人称，E 探索或停步。M 游览图，J 行记，P 取景，H 玩法，Esc 关闭或停止寻路。
- 点左上角景名，点图切换游境，点“雪夜行舟”“茶寮煮水”“东廊击缶”或“檐下咏雪”领路。地面箭头沿可走的路径指向下一段。推摇杆或按方向键即可接管，点“继续去”恢复。到达后自己决定何时点标读故事。右上可开关声音、打开地图和行记、调整玩法。环境声和提示音由浏览器现场合成，默认静音。轻量游览图保留寻路、故事与集印，可在设置里切回三维。
- 进度写入本浏览器的 `guanzhi.walk.v1`，含所在境、陆上位置与视角、停船码头、已读篇目、已完成的体验、当前题句和清空代号。三站进度与旧题句在 `guanzhi.walk.snow-bell.v1`，相册在本机 IndexedDB 的 `guanzhi.walk.photos.v1`。自题原文和图片可能被共用浏览器的其他人看到，请勿填入私人信息。清空进度和删除相片分别确认。禁止本地存储时可在本页继续玩。游戏没有付费、登录、定位、麦克风、后台上传或跨设备同步逻辑。

## 问境 · 选旅程

新访客在渡口点「问境 · 选旅程」。在别处可从左上角景名或右上行记打开旅程。三条线各有三站，随时可回到游境。家书和历史手记在浏览器的 `guanzhi.walk.paths.family.v1` 与 `guanzhi.walk.paths.history.v1` 分开存，旧雪夜记录继续可读。导出前请先看内容是否适合分享。右上关闭只关弹层，需要暂停请点对应的暂停或暂歇操作。

- **带着问题来。** 选「问境 · 从问题出发」或打开 `guide.html`。输入“孩子不愿接班，我也不愿强求”，再选择要谈的方向。原问题只用于本页计算。进入游戏时只带有限的视角代号。见[评测](guide-evaluation.md)。
- **如果由你来记录历史。** 到东廊、西廊和承霁殿，击缶、展卷、估价。每站先选自己的记录方式，再对读出处。不同年代以同一虚构地点串起，详见[文化边界](cultural-audit.md)。印一份手记，可回到已存作品查看原文。
- **一个家族，究竟应该传承什么。** 选一个角度，按站序走到书具旁点「理书」。开匣分书、对照两家书目、给散帖换位，做选择后可读原文或重选。接班和各自选择会让后两站互换。到最后写一句给后来人的话，导出家书。江南和京华为游戏借景，真实天一阁没有在这里重建。轻量图文与三维道具均能操作。

## 一场雪，一声钟，一句自己的诗

新玩法在乌篷渡故事的「亲历雪夜」。前推摇杆掌橹或按 W，松开会停。点引航到水驿碑，上岸走向灯火。先做自己的决定，再看书里怎样写。可以换个决定，可以暂歇，随想自选自写。回船后到听雨桥，补诗，接续照雪梅。完成三站后制笺，若不想把这段随想印在图上，取消勾选「图片中保留我的随想」，图片仍会保留决定和题句。旧印、旧题句与此前存入的照片继续保留。详见[演示脚本](walk-demo.md)与[本机存储和设备边界](acceptance.md)。

### 门前可以收手

在三维水驿，靠近灯下的门，点「近看门环」。把左环上提，提得越高，落下时声响越大。移回原处再松手，就把环放下了。也可用上下方向键调节角度，按回车叩门。只想轻轻敲一下，点「轻叩一下」。不想敲，点「放下不叩」，从「观灯」静候、回船或赏景，也可直接选叩门。

轻叩或高提再叩后，点「对读原典」。书中的选择与自己的选择分开呈现，得印后仍可换个决定。听钟前再看看上一声是怎样响的。游览图保留四种选择，不能拖动三维门环。水驿、灯火和门内动静都属于今天的创作。

### 原走法 · 阅读后登舟

在旅程中点「去乌篷渡」或从行记续游。读一则东晋轶事，亲自踏板上船，在听雨桥为唐诗停舟，再去另一座虚构的庭院体验谢家咏雪。三站按主题串联，原书中的人物并未共同走过这条路线。

1. 先读访戴、回应问题，再登舟。走向岸边时可停下或自行接管。过板可跳过，系统偏好减少动态效果时直接切换。即使已经集过十枚印，本次跟游仍会逐站提示。
2. 到桥边听钟或静看声波，补诗中一字。点继续到京华，试盐和柳絮，选配题句或写五、七个汉字，不加标点。自己的文字标注为当代拟句。
3. 打开三站行记，选题句、取景或重取景、制作纪念笺。可在此浏览器的相册保存或另存图片。图览模式会注明使用配图。跟游可以暂停、重游或换句重印，不会覆盖旧相片。

## 游览途中 · 让物件带出故事

在故事中作答，打开“近看”。点两种视角观察同一处物件，展开资料可按版本和行号核原文。重读时同样可进入。游览图、异境回看或设备无法取景时，按页面提示使用示意、配图或文字。

| 入口 | 怎么玩 | 读到什么 |
|---|---|---|
| `?story=letter` | 从书案打开“展读缇萦上书”，竖读三段，逐项对照今解。 | 《史记》所载上书节选。书案为游戏陈设，所示文字经过转简。 |
| `?story=catkin` | 点“移步看梅”，向左移动至花枝入窗，拍第一幅。退回空窗，再拍一幅。可以重拍、合页与另存。 | “山形步步移”原来谈看山。游戏把宋人的观察方法借到梅枝和月窗，和谢家咏雪分开讲。 |
| `?story=terrace` | 在“檐下寻木”点三处小印。也可用文字按钮，回看全景再“读百金之问”。 | 工匠估价百金，文帝没有兴建这座露台。承霁殿是虚构场景，构件讲解只针对屏幕中的模型。 |

## 一分钟试玩

现场演示见[三分钟互动讲解与操作](walk-demo.md)。

1. 在江南开场点乌篷船上的金标。猜一猜王子猷会不会敲门。读到“乘兴而行，兴尽而返”后，点“登舟看雪”。也可在渡口直接点“登舟”。
2. 推摇杆或按 W 前划，后拉或按 S 倒划。左右打舵可调整水中位置。拖动环看，点眼睛或按 V 切到船上第一人称，拖动回看时会侧身望过篷顶。调头时仍站在原来一端。航段是两座码头之间的水巷，拱洞和近岸有船身保护。点“调头”切换前行方向，船身保持顺河。
3. 也可点“启航”或按 E 自动划，点“停舟”或手动输入就能接管。首次自动行舟会为未读的听雨桥故事停船，点金标听一声钟，给张继的诗补上一个字。读过后可再停舟点标回看。
4. 在水驿碑靠岸，打开游览图选临水茶寮。水上选岸边地标时，会先靠岸再步行。B 键对应小按钮的登舟、上岸、调头或返航。两岸均可唤舟，离境或刷新保留最近一次登岸或出发的位置，不保存航行中的速度。
5. 点左上角“烟雨江南”，再点“东廊击缶”，点金标读渑池会盟，试着击缶，看看两方御史各自记下了什么。钟与缶均由程序模拟音色，只点试听不会开启背景音乐。

手动划行也可以在桥边停下，已经听过的故事仍能再读。两条水路叙事分别出自东晋轶事和唐诗。灯、桥、雪夜与舟行是今人的联想，不能据此判定诗中天气、河道或地名。

## 亲手试一试

在游览图点选一处，走到金标旁读故事，选答案或直接读原文。在故事结尾点体验入口。练习可随时离开，重来只会重置眼前的操作。完成后，可从行记重读进入，也可回到原处点右下角“煮水”“击缶”或“咏雪”。三项体验均不额外增加印数。

| 所在地 | 玩家操作 | 观察与讨论 |
|---|---|---|
| 临水茶寮 `?stop=tea` | 点“试一试火候”。用收火、添火切换三档，等气泡沿边连成串，点器物或“舀一瓢水”。再下茶，倒回这一瓢水止沸。 | 看锅心、器壁和翻起的水浪，比较“一沸”“二沸”“三沸”。找到二沸就记入行记。继续读陆羽所说的“育其华”，留意止沸后的汤面。 |
| 东廊陶缶 `?stop=drum` | 点“击缶记事”。拖动看缶耳与纹带，点缶听模拟音色。按先后填上击缶人和听者。两人颠倒，可重新选。 | 把赵方“秦王为赵王击缶”与秦方“令赵王鼓瑟”并读。只读其中一行，对这场相会的理解会有什么不同？ |
| 照雪梅 `?stop=catkin` | 点“檐下咏雪”。分别试“撒一把盐”和“扬起柳絮”，横划月窗或按左右键起风。各选一组词，落笔入行记。 | 读谢氏家中问答，观察两种比喻分别捕捉了雪的什么特点。三种意象和三种动作能配出九句当代拟句。可换一句，已存的留影仍保留旧题。 |

器物近景用单指或鼠标拖动旋转。键盘聚焦器物后可以用方向键调整角度，按空格或回车操作。轻量模式改用插画，仍可辨沸或落笔。开启系统“减少动态效果”时使用静态变化。声音不可用时保留文字提示。加载近景失败可继续在示意图上操作。三档为可往返的观察示意，省略调盐与搅动等步骤。造型、动作、汤色和声音均属创作表现，不能用作考古复原或实际操作指南。

## 途中留影

三维游境里，随时点右上相机，也可在落笔后点“配景留影”。取景时暂停脚步或船行。单指拖动调整方向，双指变焦，也可以滚轮或点加减。可以打开构图线，在跟随视角隐藏旅人。取景框和成片一致，关闭后继续原来的旅程。取景只使用游戏画面。

拍下后可选本境已集印的原句、游境题名或无边框原图。京华多一项自己的咏雪新句，题签会标明“玩家选配 · 当代拟句”。点“存入行记”才会写到本机。右上行记点“我的留影”可回看、另存或单张移除。只保存在当前浏览器的 IndexedDB，最多十二张，超出时保留原有图片。清空两境进度不清空相册，清理浏览器站点数据则两者都可能丢失。轻量图能查看相册，拍摄需回到三维。

## 嵌入网页

把静态目录整体放在获授权的网页路径下。最小示例采用相对路径。为手机预留至少一屏的活动空间，横屏时也要给画面留出高度。

```html
<iframe title="观止 · 山河行记" src="./walk/index.html?scene=river"
  allowfullscreen style="display:block;width:100%;height:84dvh;min-height:360px;border:0"></iframe>
```

### 外页如何选入口

随构建提供[接入示例](../web/walk/embed.html)与[宿主代码](../web/walk/src/example.ts)。在 `/embed.html` 可现场演示从提问、选篇到打开游戏，手机点「选篇与导读」，再点「为来宾配导读」。选家族传承、选择的自由、研学小组、English。核对三站与参数后点「预览行前导读」，从导读入场。在父页主动勾选「只告诉本页完成了哪条旅程」可把通知限制在整程结束时，刷新需重新选择。示例只使用本地内容，未连接问境服务。优先级从上到下，同一次进入只指定一个主要目标。

| 链接参数 | 体验 |
|---|---|
| `?route=snow-bell` | 查看诗旅三站。在渡口可直接开启故事，远处先点引路，抵达再点「读雪夜访戴」。可换旅程，已有进度可续游 |
| `?route=history` | 看三站历史手记，借京华追问谁来书写 |
| `?route=family` | 选择家书视角，如接班、前人付出或手艺 |
| `?theme=attention` | 以一个问题对读两篇，允许中途自由走 |
| `?story=letter` | 前往西廊，到场展读《缇萦的上书》一次 |
| `?stop=tea` | 前往茶寮，玩家自行打开故事 |
| `?scene=snow`、`?scene=river` | 选择雪落京华或烟雨江南 |
| 不带参数 | 本浏览器上一次的进度 |

可另加 `mode=map` 进入轻量游览图。地点与故事共用下表的十个代号。主题有 `choice` 去与留、`listening` 听见远方、`attention` 看见细微、`care` 如何回应、`common` 共同生活。家族传承从家书策展路线进入。天一阁与拙政园真实建筑尚未复原，不能用地点代号假装前往实景。把用户的完整问题留在问境，游戏只接收约定代号。

### 同源网页控制

```js
import { mountWalk } from './walk/embed.js'
const trip = mountWalk(document.querySelector('#stage'), {
  scene: 'river',
  report: false,
  onEvent(event) {
    if (event.type === 'route-complete') showCompletedRoute(event.id)
  }
})
// 绑定到宿主的相应控件，每次操作传一个目标
chooseRoute.onclick = () => trip.route('snow-bell')
choosePair.onclick = () => trip.theme('listening')
visitStory.onclick = () => trip.story('letter')
visitPlace.onclick = () => trip.walk('tea')
enterSnow.onclick = () => trip.open('snow')
stopPlay.onclick = () => trip.pause()
continuePlay.onclick = () => trip.resume()
consent.onchange = () => trip.setReporting(consent.checked)
// 宿主卸载时调用 trip.destroy()
```

- 启动选项同样接受 `route`、`theme`、`story`、`stop`。未收录的参数链接进入可用目录，初始化传入无效目标会抛出异常，运行时无效命令返回 `false`。命令返回 `true` 只表示已发送或已排队。加载时保留最新目标以及独立的暂停、继续意图。
- [通信层](../web/walk/src/bridge.ts)校验来源和父窗口，消息命名空间沿用 `guanzhi.walk.v1`。宿主未注册 `onEvent` 时只做可用性握手。仅注册接收函数不会收取进度。接入旧版的页面请在玩家主动选择后调用 `setReporting(true)`。只有已取得本次授权的宿主才能在初始参数中传入 `report: true`。取消授权清除本次计数，重新订阅从零开始。内置示例默认关闭，勾选后仅向本页显示本次进度，刷新页面后恢复关闭。
- `ready` 表示景已可用，切境会再次发送。`visit`、`stamp`、`practice` 对应到访、集印及辨水、记缶、咏雪。`complete` 为当次在一境集满五印，`theme-complete` 为完成对读，`route-complete` 为首次完成这一趟三站。回传字段限命名空间、事件类型、场景、模式、当次本境印数及适用的代号。不会回传用户的答案、历史存档、题句原文、照片、身份和坐标。此机制用于展陈提示，不能当作身份或学分认证。
- 异源 iframe 无控制权限，实际嵌入受宿主与资源方的 CSP、框架策略、授权和浏览器存储策略约束。来源相同的脚本仍共享浏览器安全边界，请只与可信网页同源托管。

### 同源导读与最少回传

`embed.js` 保留既有布尔方法，`trip.route('history')` 和 `trip.route('family')` 可直接到相应的路线页。协议扩展为 `guanzhi.walk/1.1`。只在收到 `describe` 时回答合约版本，未授权的普通握手仅返回 `available`。SDK 版本与播放器匹配才会给出本地声明的能力清单。主界面为中文。英文覆盖行前导读、知识条目和十处自由单篇。选 `story` 预览，到场展读时沿用来宾最后确认的语言。使用纯净可信的游戏地址，切勿把用户信息拼进地址或查询串。

```js
import {mountWalk, checkOffer} from './walk/embed.js'
const player = mountWalk(document.querySelector('#scene'), {
  onComplete: route => showOnlyTheFinishedRoute(route)
})
const request = {route:'family', lens:'gift', lang:'en', audience:'school'}
const current = await player.discover()
if (current.ok && checkOffer(request).ok) {
  const result = player.present(request)
  if (!result.ok) showGuideError(result.reason)
} else {
  showIndependentEntry()
}
// 由来宾亲自切换，刷新或离开前取消，回调仅作本页提醒
completeOnly.onchange = () => player.setCompletionReporting(completeOnly.checked)
window.addEventListener('pagehide', () => player.setCompletionReporting(false))
```

| 字段或方法 | 约束 |
|---|---|
| `scene`、`stop`、`story`、`theme`、`route` | `present` 严格五选一，代号见上表及 `featureList()`。进入前来宾可切换导读语言或关闭 |
| `lang`、`audience` | 可选 `zh`、`en` 与 `public`、`parent`、`school`、`guest`、`curator`。缺省中文个人漫游 |
| `lens` | 仅限 `route: 'family'`。可选 `succession`、`freedom`、`gift`、`effort`、`practice`。与旧稿不同需玩家再选 |
| `checkOffer(input)` | 本地验证。只收公开代号，未知字段或多目标均拒绝。错误为 `fields`、`one-target`、`destination`、`language`、`audience`、`lens`。失败对象不反射输入 |
| `discover()` | 返回版本匹配的能力声明。失败为 `version`、`timeout`、`destroyed`、`origin`，8 秒无响应报超时，宿主应提供独立游玩入口 |
| `present(input)` | 返回 `{ok:true}` 表示排队或发送成功，错误同本地验证及销毁、异源状态。收到无效的原始消息时游戏静默丢弃 |
| `discoverReadings: true` | 可选的 `mountWalk` 参数。显式询问单篇能力时，`discover()` 成功结果可多带 `reading`。旧播放器没有这一字段。普通探测的消息不变 |
| `setCompletionReporting(true)` | 必须有 `onComplete`。新完成一趟后仅发 `{ns:'guanzhi.walk.v1', type:'finished', id:'family'}` 或另两条公开路线代号。无到访、场景、印数或答案。重开旧作不回传 |
| `setReporting(true)` | 旧版会话回传，须有 `onEvent`。与上项互斥，二者任一设为 `false` 即停止回传并清空本次计数。权限由可信的宿主页说明并取得，不可替来宾勾选 |

在配置中启用 `discoverReadings`，确认 `current.ok && current.reading?.languages.includes('en')`，再用 `player.present({story:'tea',lang:'en',audience:'guest'})`。`reading.stories` 列出十个单篇代号，`reading.practices` 仅有煮水分茶和击缶。旧播放器仍可预览导读。未返回此字段时，宿主不应保证操作有译稿。

访客在预览里切中英文后点进入，才按这一次选择展读。退出单篇后恢复自选阅读习惯。跟线、船上、主题对读、舞台走动和行记主界面仍用中文。手写题句、练习记录和阅读偏好不会附加到网址或消息里。`?story=tea&lang=en` 直接入场独立可用。

复查命令为 `npm --prefix web run visit-reading:walk` 和 `npm --prefix web run handoff:walk`。另在 `web` 下跑 `PLAY=3d node walk/tests/handoff.mjs` 与 `node walk/tests/integration.mjs`。同源本机验证不能代替客户站点的框架策略、单点登录及数据处理审计。

## 两境十处

| 境 | 地点与参数 | 篇目 | 文献与边界 |
|---|---|---|---|
| 江南 | 乌篷渡 `boat` | 雪夜访戴 | 《世说新语·任诞》，山阴至剡的轶事 |
| 江南 | 临水茶寮 `tea` | 一盏茶的三沸 | 陆羽《茶经》卷下·五之煮，古代煮茶法 |
| 江南 | 听雨桥 `bell` | 钟声过水 | 张继《枫桥夜泊》，《全唐诗》卷二四二，诗歌意境 |
| 江南 | 水驿碑 `canal` | 一条水路的代价 | 《隋书·炀帝纪上》大业元年，通济渠 |
| 江南 | 浣纱埠 `rice` | 漂母的一饭 | 《史记·淮阴侯列传》，分食与赐金分段引证 |
| 京华 | 御道 `law` | 惊马之后 | 《史记·张释之冯唐列传》，中渭桥 |
| 京华 | 东廊陶缶 `drum` | 一声缶，两行字 | 《史记·廉颇蔺相如列传》，渑池会面 |
| 京华 | 承霁殿 `terrace` | 没建成的露台 | 《史记·孝文本纪》，未建，百金照录 |
| 京华 | 西廊书案 `letter` | 缇萦的上书 | 《史记·孝文本纪》，上书和诏令 |
| 京华 | 照雪梅 `catkin` | 白雪像什么 | 《世说新语·言语》，谢氏家中雅集 |

[故事文本与逐条原典行号](../web/walk/src/stories.ts)固定 Kanripo 电子本的版本和行号。已在云端对读节选，点击结尾的“故事与场景”可查说明和原文链接，跳转外部资料由玩家主动触发。古籍字形转简并加标点，节略处标明。讲述、选择题、观察提问和道具为本次编写与设计。江南水巷、听雨桥、承霁殿都是虚构舞台，不能据此认定事件发生在这里。正式研学使用前仍需文化专家审校文字异文、器物时代、地理对应及讲解尺度。

## 开发与验证入口

- [步行面与标记](../web/walk/src/places.ts)由[行走、避障和自动寻路](../web/walk/src/navigation.ts)共用。连续位移分成不超过 6 厘米的步长，自动路线用 A* 找路并用相同碰撞规则拉直。
- [行舟](../web/walk/src/boat.ts)处理前进、倒划、横移、停靠和镜头避让。[船上交互](../web/walk/src/voyage.ts)共用地标与印章。橹沿模型中的支点摆动，掌橹手随把手位置调整。读诗和听钟都可以从陆地或水上进入。
- [近景](../web/walk/src/specimen.ts)按需加载。两个器物用旋转体、管线、程序纹理与自编着色器制作。练习时暂停主场景，离开时释放近景资源，原走位与镜头保留。[交互](../web/walk/src/studio.ts)与[轻量插图](../web/walk/src/paper.ts)共用题意和存档。[七段短引](../web/walk/src/practice.ts)跟随各自故事的锁定版本核对。
- [月窗与灯笼](../web/walk/src/windstage.ts)采用独立的三维近景，与[轻量插画](../web/walk/src/windpaper.ts)共用[粒子运动](../web/walk/src/breeze.ts)。[相机](../web/walk/src/finder.ts)使用原场景渲染，合成本地 [JPEG](../web/walk/src/postcard.ts)，只在玩家主动选择后写入[留影相册](../web/walk/src/album.ts)。
- [两件完整模型的构建](../web/walk/tools/models.mjs)保留原 GLB 的变换和顶点色，在构建时按材质减面。原件为本仓库 `web/parts/assets/boat.glb`、`bay.glb`。第 85 轮近景包含 33,302 面的船与 28,265 面的明间，另附共享顶点的远景索引。两个模型文件合计 277,202 字节。文件中的字节分列、差分和 deflate 均可逆，浏览器优先用原生解压，缺少对应 API 才载入 fflate。用 `npm --prefix web run packing:walk` 核查字节、损坏、取消与恢复。河岸、茶寮、石桥、院落、阶梯、旅人和道具用 [Three.js 场景源码](../web/walk/src/renderer.ts)搭建。水面用镜像相机和扰动采样。未将原限位相机解除限制。
- 书页和纪念笺用仓库已有的六幅 `web/assets/{river,snow}/*.webp`。代码构建复用锁定的 Three.js 与 meshoptimizer，[随附许可](../web/THIRD_PARTY.md)进入静态目录。游戏音乐、音效、图标和 UI 在本次制作。未调用外部付费服务。未更改原作许可，商业使用或再次分发仍需核对权属。
- 在已核实的 Codex Cloud 上用 Chromium 软件 WebGL 2 测试。`npm --prefix web run test:walk` 运行路径、交互与嵌入回归。`npm --prefix web run journey:walk` 从游戏界面逐站走完，设置 `PLAY=map` 测轻量版，`MOBILE=0` 测桌面。`npm --prefix web run inspect:walk` 拍页面存到 `web/.artifacts/walk`。`npm --prefix web run framing:walk` 在同一路线上复拍抵达茶寮和取景稳定两个时刻。单测夜航用 `npm --prefix web run crossing:walk`。`npm --prefix web run helm:walk` 通过真实摇杆和键盘划行，从游览图读回坐标，检查调头、横移、转向、打断、切换和击缶。参数 `PLAY=map` 可单测轻量游览图。`npm --prefix web run runtime:walk` 使用启用动态效果的模拟触屏，检查模型损坏、显卡上下文中断与重试。新加的 `practice:walk` 单独测试两件器物和存档，`MOTION=1 DPR=1.5` 可开启动画，`PLAY=map` 使用轻量版。`objects:walk` 以固定角度和动作时刻复拍器物，`benches:walk` 在运行中横竖屏切换。测试使用仓库已有的 `web/tests/serve.mjs` 和 Playwright，浏览器路径可用 `CHROMIUM` 指定。实际结果见[早期记录](walk-review.md)和[长期迭代](walk-iterations.md)。
- 新增 `wayfinding:walk`、`clarity:walk` 分别检查接管路线与停步清晰度。`lens:walk`、`photos:walk`、`saves:walk` 覆盖构图、相册与双标签页存储。`wind:walk`、`poetry:walk`、`activities:walk` 分别检查月窗、题句和四项领路。`DENIED=1` 用于相册禁用场景，`LOSS=1` 用于咏雪近景图形中断。`embedded:walk` 在七组窗口检查嵌入页，另有示例模拟载入时连续选点、暂停与回报体验完成。`insets:walk` 模拟横竖屏缺口和系统手势边距，需要支持 `Emulation.setSafeAreaInsetsOverride` 的 Chromium。

### 在街上问方向

在江南走近送伞人，或在京华走近扫雪人，点「问路」。选一个去处，先看手势、地上指引、方位与估计路程。再问一句可以换目的地。只有按下前往才开始带路，关掉仍站在原处。第一人称也能问路。若镜头正对别处，先转向说话人。画卷给出文字方向。两位路人是虚构角色，距离按场景单位换算，不适用于实地导航。
