# 同一页里放影片、进三维

[答辩](defense.md)　[求职](portfolio.md)　[展页](exhibition.md)　[三维组件](realtime.md)　[作品包](../showcase/delivery/)

将 PDF 的 32 页和讲述提纲对应起来。站在屏幕前，可以从第 13 页的六格分镜切入合辑，播完回到这一页。再往后两页，分别走进东廊和雪后的中轴。用方向键或拖动改变视点，切一次机位即可看到遮挡关系。回到原页时释放三维画布。计时只服务演练，打开全屏自动收起提纲。

|入口|路线|
|---|---|
|`/screen/#defense/1`|完整答辩 18 页|
|`/screen/#short/1`|五分钟选页。原页 1、2、4、8、10、11、13、14、15、17、18，目录显示原页码，不限时|
|`/screen/#portfolio/1`|求职作品集 14 页，13 页可实演|
|`/exhibition/`|可自由选择的交互展页|

**在授权云端使用**　在作品包解压目录中运行 `python3 serve.py`，同一台云端的浏览器访问输出的环回地址。默认 8125 端口被占用时可加 `--port 0`。只需要 Python 3 标准库，使用完按 Ctrl+C。此服务只提供两个展映目录。播放本身使用包内的文字、影片、三维程序和资产，主动进入展页的资料链接会访问 GitHub。受管浏览器[拒绝了 file 地址](../evidence/screen/L01/file-url.txt)，使用环回服务支持模块导入、GLB 请求和影片定位，无需改变浏览器策略或对外发布。也可在云端单独打开 PDF、PPTX 和影片。

|按键|操作|
|---|---|
|M|目录，切换三条路线|
|← → 或 PageUp、PageDown|翻页。手机在主图左右滑动。Home 和 End 到首尾|
|V|有放映按钮时播放。合辑有声，分镜与结构片无声。再次按 V 返回|
|G|有三维按钮时进入，再按返回。快捷键在三维画面中交给查看器|
|N|显示或收起提纲。可开始、暂停、继续和归零计时|
|F|切换全屏。停止操作后收起控制栏|
|Esc|退出当前弹窗或全屏|

## L01–L05 · 第一轮复盘

每次先看页面、提纲和影片窗口，按最影响放映的问题调整。截图来自同一份 18 页 D06 和 14 页 Q05 校样。六个片源是片尾试剪、拆解试剪、两段装配、风雪长廊和茶席，不能作为六镜合辑的完成凭据。

1. [L01 主图](../evidence/screen/L01/small-launch.png)在 320 × 700 窗内完整，但上下留空太多，[提纲](../evidence/screen/L01/small-notes.png)读到一半要滚动，遇到有片可放的页码时下一页按钮会上移。优先把主图和提纲放到同一个纵向节奏里。
2. [L02](../evidence/screen/L02/small-launch.png)在主图下面放入页名和相邻两页。[展开提纲](../evidence/screen/L02/small-notes.png)时让位给讲稿。320 宽可直接读到放映提示。但 [720 × 760](../evidence/screen/L02/square-launch.png) 把页首挤到 −42 px，[568 × 320](../evidence/screen/L02/thin-notes.png) 只留很窄的讲稿窗，翻页键还会移动。先收紧显示缩略图的条件。
3. [L03](../evidence/screen/L03/square-launch.png) 用宽高比限制纵向版，横屏[提纲与画面并排](../evidence/screen/L03/thin-notes.png)。翻页键固定在最下行。复查[八种版式](../evidence/screen/L03/measure.json)和[桌面逐页解码](../evidence/screen/L03/screen-check.json)。此时带图页较重、播放分散、还不能在本页调整机位。先减小重复的画面副本。
4. L04 由同一份 PDF 重新出 1920 × 1080 的无损 WebP。[样页压缩](../evidence/screen/L04/compression.json)后取 method 1。32 页从 52,654,855 变成 26,429,298 字节，约省 49.8%。[每页解码 RGB](../evidence/screen/L04/raster.json)与 PNG 对上。桌面[提纲](../evidence/screen/L04/desk-notes.png)、目录、全屏、首画面和试片中点的[截图摘要](../evidence/screen/L04/screen-check.json)都与 L03 一致。影片仍需实演接续，静帧看不出视差，重复打包模型会增大体积。决定共用展页资产。
5. [L05 横屏](../evidence/screen/L05/thin-viewer.png)在演示页上直接按需导入 W80，看到模型能动。问题集中在状态行、两组机位键和天气条争用有限高度，568 × 320 下[溢出 29 像素](../evidence/screen/L05/error.txt)。保留模块复用、无损页图和固定的翻页按钮，重排三维页。

## L06–L10 · 第二轮复盘

1. L06 把[窄横屏提示和返回键](../evidence/screen/L06/thin-viewer.png)移到侧面，保住 16∶9 场景与底部天气条。[竖屏](../evidence/screen/L06/small-viewer.png)保留两排。四种窗口[检查](../evidence/screen/L06/screen-check.json)通过。横排场景名紧贴机位，当前景标识也被省掉，文字层级不足。优先区分场景和机位。
2. [L07](../evidence/screen/L07/thin-viewer.png)恢复朱红竖签，在两组按钮中间加细线。景名清楚了，但线紧贴“南”字，左右空隙失衡，镜头名显得分散。在 [844 × 390](../evidence/screen/L07/wide-viewer.png) 也能看到这个问题。
3. [L08](../evidence/screen/L08/thin-viewer.png) 按组件宽度调间距。红签指场景，细金线指镜头，中央灰线两侧留空。[两种横屏](../evidence/screen/L08/screen-check.json)均能返回。回看[竖屏](../evidence/screen/L08/small-launch.png)时，长标题会截断、下一页箭头不见、单行左右失衡。逐页检查，320 宽时最大溢出 51 px。
4. [L09](../evidence/screen/L09/small-launch.png) 双列顶对齐，换行时让箭头跟住邻字。长标题得以读全，八种宽高各 32 页的[标题溢出](../evidence/screen/L09/measure.json)均为零。[480 × 620](../evidence/screen/L09/near-launch.png) 仍有主图缩小、上下没留边、片名按钮挨着缩略图的问题。先恢复主图全宽。
5. [L10](../evidence/screen/L10/near-launch.png) 在高度紧张的竖屏缩短标题上下距离。480 × 620 时上、下均能空出 11 px。[412 × 605](../evidence/screen/L10/low-launch.png) 留到 32 px。保留短标签、窄屏换行和横屏分栏。相邻小图仅供判断要翻哪一页。观众细读图中小字应横屏或看 PDF。

[逐页布局](../evidence/screen/L10/measure.json)的每行依次是路线、页码、图顶、图宽、图高、标题水平溢出、翻页按钮下缘和相邻页区底相对导航上缘的位置，单位为 CSS 像素，最后一项为负表示有空隙。8 种竖屏的 256 个位置都恢复原宽高比。此处和下文的触控尺寸是云端 Chromium 模拟。

### 重放

保存[生成入口](../scripts/projector.py)、[控制界面](../web/screen/)、[本机环回服务](../scripts/screen_host.py)和[各版修改](../evidence/screen/history.json)。复查旧版用 L10 所在提交。旧版还原在独立文件夹，避免覆盖当前版本。运行测试使用仓库锁定的依赖和同一云端浏览器。演示文字取自每页备注首段，完整原文和证据链接随包另存。更换 PDF 时需重新生成画面和逐页校验。

```bash
python3 scripts/screen_version.py
python3 scripts/screen_version.py L04 build/screen-04
python3 scripts/projector.py build/screen-proof --study build/D06 build/portfolio05
node web/tests/adjacent.mjs build/screen-proof build/screen-portrait
node web/tests/screen.mjs build/screen-proof build/screen-check
```

### 校样联排

|[短版第 9 页进入中轴](../evidence/screen/L10/desk-snow.png)|[答辩第 14 页进入东廊后拖动](../evidence/screen/L10/desk-viewer.png)|
|---|---|
|![雪景](../evidence/screen/L10/desk-snow.png)|![江南](../evidence/screen/L10/desk-viewer.png)|

[放映副本](../evidence/screen/L10/screen.json)与[实际浏览器记录](../evidence/screen/L10/screen-check.json)来自同一组文件。用包内服务核对两段视频字节范围和一次越界请求。Chrome 156 在桌面逐页解码，比对 32 张 RGB 和备注，在两条路线再各抽看一页。六个试用片源均可定位中点，片尾试剪播完回到原页。进入三维之前未请求 GLB，实演中检查键盘、拖动、切机位、关闭后的画布移除，另从短版切到雪景。七种触控视窗各验证两页、一个片源和一个江南入口。8 窗均无三维页溢出、外部请求或页面错误。保留前后截屏摘要用于复核，不据此推断实际手机帧率。

把这 38 个放映文件与包内的同一份 W80 展示资源、影片和 PDF 交叉验证，共增加 26,472,982 字节。错用求职 PDF 替代答辩稿，或把茶席放到合辑位置时，制包校验均拒绝。尚须用全片验证正式版。

## 正式放映 · 十个片源

[正式放映清单](../evidence/screen/release/screen.json) · [八窗回执](../evidence/screen/release/screen-check.json) · [逐页边界](../evidence/screen/release/measure.json) · [窄横屏](../evidence/screen/release/thin-launch.png) · [手机比例的三维查看](../evidence/screen/release/pocket-viewer.png)

|答辩第 13 页和提纲|从原页播放 45 秒成片|
|---|---|
|![讲稿](../evidence/screen/release/desk-notes.png)|![章名](../evidence/screen/release/desk-movie.png)|

从 18 页正式答辩和 14 页正式作品集各生成一次放映页。每页 1920 × 1080，短版用选页复用相同素材。37 个放映文件共 27,912,850 字节，另附环回服务。桌面核 34 个画面并试十条影片的定位，核完合辑终点后返回原页。另测七种触控窗口的双页、合辑和实演。八种版面各检查 32 页，确认题名和按钮不相碰。两次自选视频区间读回正常，越界请求返回 416。只在云端受管浏览器上实测。

~~~bash
python3 scripts/projector.py build/projection
node web/tests/screen.mjs build/projection build/screen-log
node web/tests/adjacent.mjs build/projection build/page-margins
~~~
