# 观止 · 山河行记

从乌篷渡登舟，在雪夜里划过听雨桥。或是自己走进红墙和长廊，看看一件旧物能牵出什么故事。玩家可以走自己的路，也可以打开游览图，请旅人沿路走到其中一处。读完一境五篇，行记会按实际的发现顺序排印一张纪念笺。

本页记录独立开发分支 `codex/wenjing-story-walk`。游戏与原有展厅分别构建，保留原来的影片、六镜头、展板和独立构件。开发自验与观众体验分开记录。

## 运行

在授权的云端环境，使用 Node.js 22 或更新版本。依赖跟随 `web/package-lock.json`。从仓库根执行以下命令。

```sh
npm --prefix web ci --ignore-scripts --no-audit --no-fund
npm --prefix web run build:walk
npm --prefix web run preview:walk
```

命令输出本机回环地址和 `embed.html` 示例。`web/walk-dist/` 是完整静态目录，需用 HTTP(S) 提供文件，原展厅仍由 `npm --prefix web run site` 构建。这里没有自动发布任务。

- 手机上左手拖摇杆，右手拖空白处环看。也可以轻点可通行的地面。右下角眼睛换视角，点金标或“读故事”进入，关掉后回到原处。
- 电脑上 WASD 或方向键行走，Shift 快走，拖动环看，Q 和 R 转向，V 切换人称，E 探索或停步。M 游览图，J 行记，H 玩法，Esc 关闭或停止寻路。
- 左上景名切换两境。右上可开关声音、打开地图和行记、调整玩法。环境声和提示音由浏览器现场合成，默认静音。轻量游览图保留寻路、故事与集印，可在设置里切回三维。
- 进度写入本浏览器的 `guanzhi.walk.v1`，只含所在境、陆上位置与视角、停船码头和已读标识。禁止本地存储时可在本页继续玩。仅在确认清空后重置。没有付费、登录、定位、麦克风、后台上传或跨设备同步逻辑。

## 一分钟试玩

现场演示见[三分钟实机讲解与操作](walk-demo.md)。

1. 在江南开场点乌篷船上的金标。猜一猜王子猷会不会敲门。读到“乘兴而行，兴尽而返”后，点“登舟看雪”。也可在渡口直接点“登舟”。
2. 推摇杆或按 W 前划，后拉或按 S 倒划。左右打舵可调整水中位置。拖动环看，点眼睛或按 V 切到船头。航段是两座码头之间的水巷，拱洞和近岸有船身保护。点“调头”切换前行方向，船身保持顺河。
3. 也可点“启航”或按 E 自动划，点“停舟”或手动输入就能接管。首次自动行舟会为未读的听雨桥故事停船，点金标听一声钟，给张继的诗补上一个字。读过后可再停舟点标回看。
4. 在水驿碑靠岸，打开游览图选临水茶寮。水上选岸边地标时，会先靠岸再步行。B 键对应小按钮的登舟、上岸、调头或返航。两岸均可唤舟，离境或刷新保留最近一次登岸或出发的位置，不保存航行中的速度。
5. 点左上角“烟雨江南”切到“雪落京华”。游览图选“东廊陶缶”，点金标读渑池会盟，试着击缶，看看两方御史各自记下了什么。钟与缶均由程序模拟音色，只点试听不会开启背景音乐。

手动划行也可以在桥边停下，已经听过的故事仍能再读。两条水路叙事分别出自东晋轶事和唐诗。灯、桥、雪夜与舟行是今人的联想，不能据此判定诗中天气、河道或地名。

## 嵌入网页

把静态目录整体放在获授权的网页路径下。最小示例采用相对路径。为手机预留至少一屏的活动空间，横屏时也要给画面留出高度。

```html
<iframe title="观止 · 山河行记" src="./walk/index.html?scene=river"
  allowfullscreen style="display:block;width:100%;height:84dvh;min-height:360px;border:0"></iframe>
```

初始参数 `scene=river`、`scene=snow` 选择景，`stop=tea` 指向指定地标并自动步行，`mode=map` 使用轻量游览图。不带参数时在上次所在处继续。本次没有修改任何现有宿主站的路由或发布配置。

需要宿主控制的同源示例见 [embed.html](../web/walk/embed.html) 和 [example.ts](../web/walk/src/example.ts)。

```js
import { mountWalk } from './walk/embed.js'
const trip = mountWalk(document.querySelector('#stage'), {
  scene: 'river',
  onEvent(event) {
    if (event.type === 'ready') console.log(event.scene, event.mode)
    if (event.type === 'stamp') console.log(event.id, event.count)
  }
})
// 就绪后按需调用 trip.walk('tea')、trip.open('snow')、trip.pause()、trip.resume()
// 卸载整个游境时调用 trip.destroy()
```

[通信层](../web/walk/src/bridge.ts)同时校验来源域和父窗口。事件包括 `ready`、`visit`、`stamp`、`complete`，只在同源返回当境、模式、印数和对应地点代号。跨域独立 iframe 无控制权限，实际嵌入还受宿主与资源方的 CSP、框架策略、授权和浏览器存储策略约束。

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
- [两件完整模型的构建](../web/walk/tools/models.mjs)保留原 GLB 的变换和顶点色，在构建时按材质减面。原件为本仓库 `web/parts/assets/boat.glb`、`bay.glb`。游戏实时用约 3.33 万三角面的船、2.59 万三角面的明间，构建产物共 839,282 字节。河岸、茶寮、石桥、院落、阶梯、旅人和道具用 [Three.js 场景源码](../web/walk/src/renderer.ts)搭建。水面用镜像相机和扰动采样。未将原限位相机解除限制。
- 书页和纪念笺用仓库已有的六幅 `web/assets/{river,snow}/*.webp`。代码构建复用锁定的 Three.js 与 meshoptimizer，[随附许可](../web/THIRD_PARTY.md)进入静态目录。游戏音乐、音效、图标和 UI 在本次制作。未调用外部付费服务。未更改原作许可，商业使用或再次分发仍需核对权属。
- 在已核实的 Codex Cloud 上用 Chromium 软件 WebGL 2 测试。`npm --prefix web run test:walk` 运行路径、交互与嵌入回归。`npm --prefix web run journey:walk` 从游戏界面逐站走完，设置 `PLAY=map` 测轻量版，`MOBILE=0` 测桌面。`npm --prefix web run inspect:walk` 拍页面存到 `web/.artifacts/walk`。`npm --prefix web run framing:walk` 在同一路线上复拍抵达茶寮和取景稳定两个时刻。单测夜航用 `npm --prefix web run crossing:walk`。`npm --prefix web run helm:walk` 通过真实摇杆和键盘划行，从游览图读回坐标，检查调头、横移、转向、打断、切换和击缶。参数 `PLAY=map` 可单测轻量游览图。`npm --prefix web run runtime:walk` 使用启用动态效果的模拟触屏，检查模型损坏、显卡上下文中断与重试。测试使用仓库已有的 `web/tests/serve.mjs` 和 Playwright，浏览器路径可用 `CHROMIUM` 指定。实际结果见[迭代记录](walk-review.md)。
