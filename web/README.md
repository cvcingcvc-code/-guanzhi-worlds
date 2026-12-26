# 观止·山河 · 双景三维组件

另有独立的[《山河行记》步行、夜航与器物体验](../docs/walk.md)，源码在 [walk/](walk/)。它使用完整构件和重新搭建的道路，单独构建到 `walk-dist/`，下文的六镜头组件接口不变。

在第三方页面嵌入一组可移动的真实三维机位。每次载入一个镜头，用 Three.js 从 GLB 读几何和相机，实时执行遮挡与投影取光。中轴另有雁群骨架姿态烘成的翅膀形态和五个实例。雨雪、柳梢、船体和水波按播放时间变化。可看[取舍与实图](../docs/realtime.md)、[独立示例](example.html)、[授权云端复现](../docs/handoff.md)。

画面只支持在已测试的镜头附近环顾、推拉。不提供任意方向漫游。相机移到范围边缘可能露出色块和轮廓碎点。改变降水强度会影响动态粒子与水面，已落的雪、建筑受光、倒影和天空保留原有时刻。实时版不重算 Cycles 光路。浏览器中舟身随水起伏，完整行船和摇橹动作见离线运镜。

## 直接使用组件包

将组件包里的 `guanzhi` 文件夹放在授权测试站点的静态资源目录。在浏览器里经 HTTP 或 HTTPS 访问 `/guanzhi/` 可以并排操作两种接入方式。把整套目录放在更深的路径下也可以，按实际位置修改宿主页的相对链接。模块和 GLB 需要浏览器按 URL 加载，双击磁盘上的 HTML 可能触发浏览器的跨域限制。单独的组件包包含接入示例、类型文件、完整六镜头资源和许可。影片和答辩页可从完整的展示站构建获得。

## 构建

在授权的 Codex Cloud 或已有远端，从仓库根运行。Node.js 至少 22，使用 npm 锁。运行时无需 NPM 账号、网络字体、CDN 或 API 密钥。

```sh
npm --prefix web ci --ignore-scripts --no-audit --no-fund
npm --prefix web run build
node web/tests/types.mjs
npm --prefix web test
```

已有一致的依赖可跳过首行。构建首先核对两档模型和贴图与原工程的 SHA-256，随后核对每一份交付资源。输出在 `web/dist/`，包含独立示例、嵌入页、模块、样式、类型、资源清单、许可及 `assets` 目录。按版本整体放在自己站点的一个子目录中，勿混用不同批次。浏览器应通过 HTTP(S) 读取文件，不能从文件管理器直接打开 HTML。`npm test` 使用系统 Chromium，在随机本机端口测试，自行结束，不发布。测试产物默认在 `build/interface`。

- 组件核心文件为 `index.js`、`viewer.css`、`assets/` 和 `THIRD_PARTY.md`。需要 iframe 时再保留 `embed.html` 与 `embed.js`。TypeScript 还需同目录的 `index.d.ts` 和 `scenes.d.ts`。类型文件不要求宿主安装 Three.js。
- [接入示例](example.js)在同一页面并列展示两种用法。要附带画廊、影片、同机位对比和手记，另见[展示站](../docs/exhibition.md)。组件交付不依赖影片。
- 对有打包器的项目，建议把整个目录当作静态资源，使用原生 ES 模块。若打包器改变了模块路径，显式给出 `assets` 绝对地址。目录名可以更改，目录内的文件名不能随意加散列。使用有版本号的父目录控制缓存。GLB 与 WebP 要来自同一次发布。

## 页面内直接挂载

示例假定 SDK 文件放在当前 HTML 同级的 `guanzhi` 文件夹。主页面提供容器宽度。画布按 16∶9 排版，控制栏另计。宿主应给出至少 288 CSS 像素的可用宽度。首次加载有静帧和进度条，资源失败时可以重试。以下两个文件在同一目录。

```html
<link rel="stylesheet" href="./guanzhi/viewer.css">
<div id="guanzhi"></div>
<button id="switch-camera" type="button">看听雨桥</button>
<script type="module" src="./scene.js"></script>
```

```js
// scene.js
import { initialize } from './guanzhi/index.js'

const host = document.getElementById('guanzhi')
host.addEventListener('gz:error', event => console.warn(event.detail.shot, event.detail.error))
const player = initialize(host, { shot: 'axis', quality: 'auto' })
document.getElementById('switch-camera').onclick = async () => {
  const ok = await player.setShot('arch')
  if (ok) player.setWeather(0.6)
}
if (await player.ready) console.log(player.getState().level)

// 单页应用在路由离开、组件卸载时调用此函数
export function unmount() {
  document.getElementById('switch-camera').onclick = null
  player.destroy()
}
```

一个容器同一时刻只能挂载一个实例。可以并排挂在两个容器中。React、Vue 等框架应在客户端挂载后初始化，卸载前调用 `destroy`，不要在每次组件重绘时重新创建 WebGL 上下文。

### 镜头与可选参数

|场景标识|机位标识|取景|
|---|---|---|
|snow|axis|万重宫阙，默认机位|
|snow|gallery|风雪长廊|
|snow|lantern|檐下灯|
|river|stern|东廊听雨，切换到水乡的首个机位|
|river|arch|桨声过拱|
|river|tea|隔水问茶|

|选项|作用|
|---|---|
|`scene`、`shot`|可以只给一个。两者同时给出时必须匹配。可用导出的 `scenes`、`shots` 查阅标题和说明。|
|`quality`|默认 `auto`。另有 `light`、`standard`。自动档在载入时根据绘制路径、节流提示、可用宽度和硬件并发数选择。仅改变窗口宽度会更新画布，不强制切换模型。|
|`weather`|0 到 1，默认随镜头。切到其他机位时恢复该机位的天气。|
|`paused`、`auto`|分别控制时间和自动运镜，默认运行并自动运镜。系统偏好减少动态效果时默认暂停并关闭运镜。手动移动会关闭自动运镜。|
|`controls`|默认显示场景选择和控制栏，传 `false` 时可用自己的界面。画面本身仍可用键盘与拖动。|
|`engine`|默认 `auto`。自动检测硬件 WebGL2，不可用或检测到常见软件设备时改用 CPU 光栅化。显式 `webgl` 或 `cpu` 可做对照。强制 WebGL2 失败时保留静帧。|
|`assets`|资源目录地址。默认相对组件模块的 `./assets/`。手动传入相对值时依据宿主页基准 URL 解析。|

### 实例方法

|方法或属性|行为|
|---|---|
|`ready`|只对应首次请求的 Promise。首帧绘制完成时为 true，失败、销毁或被新请求替换时为 false。|
|`setShot(id)`、`setScene(id)`、`setQuality(id)`、`retry()`|返回各自请求的 Promise。连续操作保留最新结果。无效的场景、类型和画质会抛错。|
|`setWeather(n)`|立即绘制，输入限于有限数值并截到 0–1。|
|`setPose({x,y,z})`|三个轴分别限在 −1 到 1。x 向右，y 向上，z 负值推近。归一化值按每镜头的实际活动范围换算成米。|
|`setAuto(on)`、`pause()`、`resume()`|从当前位置进入缓慢镜头路径。暂停冻结时间，也可以手动调整姿态。离开视口和切换到后台时暂停逐帧绘制。|
|`seek(seconds)`|采样非负的播放时刻，保留当前播放状态。自动运镜开启时一并定位轨道，关闭时只改变环境和物体动作。|
|`reset()`|回到机位中心并退出自动运镜，保留时间。|
|`getState()`|返回状态副本，含 phase、shot、level、pose、time、相机视口宽高、已读三维资源字节和最近的绘制统计。实际帧率需要另测。|
|`fullscreen()`|切换全屏。需在受支持的浏览器中由用户手势触发，可捕获被拒绝的 Promise。|
|`destroy()`|可重复调用。释放当前加载、帧循环、观察器、图形资源和子节点。已销毁句柄仅供读取末状态和再次销毁。|

`gz:state` 在容器上报告交互和加载变化，`event.detail` 为状态，非逐帧事件。阶段依次可能是 loading、ready、fallback、destroyed。用方向键移动，Shift 加快，加减键推拉，空格暂停或继续，Home 或双击复位。触控使用单指拖动、两指推拉。

## 独立页面接入

不需要由父站控制时，一段 iframe 即可。

```html
<iframe title="观止·山河" width="100%" height="680" allow="fullscreen" allowfullscreen
  src="./guanzhi/embed.html?scene=river&amp;quality=light&amp;weather=0.48"></iframe>
```

可用查询参数为 `shot`、`scene`、`quality`、`engine`、`weather`，布尔值 `paused`、`auto`、`controls` 分别用 1 或 0。给出合法 shot 时优先于 scene。无通信模式不会读取父页配置，也不发送消息。

需要自动同步高度或从父页发指令时，加 `parent`，值为父页精确来源，包含协议、主机和非常规端口，不带路径和尾斜线。不传通配符。两端都要核对来源、窗口和通道。以下代码由父页的 ES 模块执行。iframe 初始不填 src，避免遗漏 ready 消息。

```js
const frame = document.querySelector('iframe')
const url = new URL('./guanzhi/embed.html', document.baseURI)
url.search = new URLSearchParams({ shot: 'stern', parent: location.origin })
let seq = 0
function call(action, value) {
  frame.contentWindow.postMessage({
    channel: 'guanzhi/1', requestId: ++seq, action, value
  }, url.origin)
}
window.addEventListener('message', e => {
  if (e.origin !== url.origin || e.source !== frame.contentWindow) return
  const msg = e.data
  if (msg?.channel !== 'guanzhi/1') return
  if (msg.event === 'ready' && msg.ok) call('setShot', 'arch')
  if (msg.event === 'height' && Number.isFinite(msg.height)) {
    frame.style.height = Math.min(2048, Math.max(1, msg.height)) + 'px'
  }
  if (msg.event === 'result') console.log(msg.requestId, msg.ok, msg.state)
})
frame.src = url.href
```

请求带整数 requestId。事件为 ready、height、result。result 回传相同编号、ok 和当前 state。可调用 setShot、setScene、setQuality、setWeather、setPose、seek、setAuto、resume、pause、reset、getState、retry、destroy。参数按上表，单个参数放入 value。全屏必须在子页内由用户触发。销毁后重载子页面可以重新挂载。匿名或受限 iframe 需评估宿主的 CSP 和来源策略，不能用放宽来源校验的方式绕过。

## 静态资源与排查

- JS 用 `application/javascript`，CSS 用 `text/css`，WebP 用 `image/webp`，GLB 用 `model/gltf-binary`，bin 用 `application/octet-stream`。资源地址不应回退到 SPA 首页。不要改动 WebP 尺寸或把 GLB 转成解码后端不支持的版本。
- 使用同源最简单。跨源读取 ES 模块和资产时，静态文件服务对指定父站提供 CORS，涉及缓存时按 Origin 区分响应。嵌入页还需允许该站点通过 `frame-ancestors` 嵌入。宿主 CSP 应允许所用脚本、样式、图片、子页和 fetch 来源。Wasm 用于 CPU 绘制及网格解码。实测策略见 [viewer.mjs](tests/viewer.mjs)，包含 `script-src 'self' 'wasm-unsafe-eval'` 与 `img-src 'self' data: blob:`，请根据自身域名调整。不要为组件全局开启任意脚本执行。
- 低性能客户端优先尝试 `quality:'light'`，必要时先显示对应 `assets/场景/镜头.webp`，在用户点击后再 `import()`。兼容路径仍绘制真实几何，消耗 CPU。无法满足体验要求时可直接提供原片播放和海报。多实例应分别暂停或销毁。计数统计不等于终端帧率，须在目标设备上实测。
- 失败先查 `gz:error` 和控制台资源请求。确认清单、模块和 GLB 的版本一致，检查 HTTP 状态、CORS、MIME 和 WebAssembly 后再调用 retry。跨源消息无响应时检查 URL 中的父站 origin 及父页监听注册顺序。
- 组件和示例仅做构建与云端环回测试。本仓库没有发布 npm 包或公开服务。第三方许可证随附，作品本身的使用与再分发需由作者另定。

### 固定机位的耗时

`engine:'cpu'` 使用 WebAssembly 光栅化，自动模式在浏览器报告纯软件驱动时会优先尝试此路径。灯廊和风雪长廊在手动固定机位下复用未叠雪的颜色和深度。此时 `getState().raster?.reused` 为真，`triangles` 为这一次实绘的主体三角形数量，可以为零。天气仍会重算。恢复自动、调整位置或改变尺寸会重新绘制。中轴手动定点时保留建筑的底色和深度，雁群、飞雪仍逐帧计算。江南在固定机位暂存静止网格的深度和材质，固定表面取光后保留颜色。水面、船和柳丝会一起改变遮挡，始终重算。[同画面对照](../docs/realtime.md#w41--相机停下雪继续下)仅适用于固定机位，设备选择请参照完整播放测试。


## 从构建目录制作便携包

在授权云端的仓库根目录先完成构建，再使用新路径打包。脚本核对资源清单、源文件和示例，按固定顺序写入 ZIP。重新打开后逐项解压，比对每个文件的内容。解压目录外层的 `package.json` 是交付校验清单，不参与 npm 安装。

```bash
python3 web/tools/portable.py build/viewer.zip build/viewer-copy
node web/tests/portable.mjs build/viewer-copy
python3 web/tools/portable.py build/viewer.zip build/viewer-second --check
cmp build/viewer-copy/package.json build/viewer-second/package.json
```

浏览器只访问解压后的目录，在 `/guanzhi/` 子路径检验同页实例与 iframe 独立换镜，检查两边都能绘制，六个 GLB 都有真实请求记录。所有命令都不发布包或启动对外站点。
