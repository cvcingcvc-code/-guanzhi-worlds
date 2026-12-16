# 观止·山河 · 展示站与审看

这是可独立构建的静态站。在授权云端以本机环回地址验证，未公开部署。交付级离线作品在 [showcase](../showcase/)，这里的 WebP 展图和两档 GLB 是浏览器衍生物。三维机位可以在原镜头附近移动，亦可从静帧进入同机位。网页的自动环顾与离线片中的长轨道各自独立。

## 首版试排 · F01

[选图与相机记录](../evidence/web/plates.json)覆盖两组早期体块和精修灰模、两件拆解、两组材质、引凤、御桥和题额。另六幅来自实际组件机位的高清帧。合计九张画廊作品，其中三张离线特写只看静帧。标题字体的[来源和摘要](../evidence/web/lettering.json)以及[许可](../web/THIRD_PARTY.md)随构建保留。

在旧的独立接入示例上，观看者不能从静帧进入相同机位，灰模藏在别的目录，挂载前还得先取模型。优先连起静帧和三维。通过按钮打开弹窗时才导入组件，切到另一种材料或关窗时释放渲染器。灰模盖在同场景完成图上，拖动分界线只改变遮挡范围。早期和精修灰模各自的相机位置、旋转、焦距和偏移必须与成片一致，缩放只改变分辨率。片段用浏览器原生播放器，进入放映室才载入 MP4。

两幅首页用原图与覆盖文字，不自动轮播。测试覆盖 [桌面 1440 × 900](../evidence/web/folio/first/desk.json) 和 [模拟触屏 390 × 844](../evidence/web/folio/first/pocket.json)，两次首次进入均未取模型、三维包与视频。按场景筛选、翻页、方向键、原生滑杆、弹窗关闭、从画廊进三维、切换两景和销毁都通过。试拍期间仅接入已有 S70 的 768 × 432 七秒实片，片名和规格从清单与视频头读取。听雨桥新图待复拍，首版临时用 J70 的实帧。首版试排不作成片计数。

|手机查看三维|手机看分件|桌面看分件|
|---|---|---|
|![触屏](../evidence/web/folio/first/pocket-viewer.png)|![分件](../evidence/web/folio/first/pocket-skiff.png)|![分件](../evidence/web/folio/first/desk-skiff.png)|

首屏的大殿和桥洞在竖屏仍落在视线中心。发现三处可改。竖屏提示只说键盘，船体分件图上下留白过大，横屏放映空间还要实测。先补双指操作。用触屏事件依次单指、双指张开、合拢和复位，实测归一化深度 0 → −0.8432 → 0.32736 → 0，横向漂移低于 0.000001。[触屏](../evidence/web/contract/browser05/touch.json)与[键鼠](../evidence/web/contract/browser05/input.json)均通过。

## F02 · 拆件读图

|桌面把剩余位置用于标注|竖屏可从图向下读|
|---|---|
|![舱骨](../evidence/web/folio/notes/desk-skiff.png)|![手机](../evidence/web/folio/notes/pocket-skiff.png)|

原机位下，竖屏有大片上下空白，桌面分件图没有件名，材质球难以逐项对应。四张图保留相同源文件。桌面侧边按明间从上到下、乌篷船由舱底往上的顺序标注。材质图依上下两排写名，再加一项[反光比较](../evidence/web/folio/notes/desk-river-surface.png)。从分件可直接转到该场景的材质页，再返回。竖屏图片上限改为视口高度的 47%，图下按次序说明。船、舱骨、篷席现在连续读到，长文仍需上下滑动。保留。

## F03 · 横屏首屏

|844 × 390，改前|同宽高，改后|
|---|---|
|![原入口](../evidence/web/folio/before-landscape/wide-snow.png)|![新入口](../evidence/web/folio/notes/wide-snow.png)|

原版能切镜但标题与入口低于首屏，右下换景图偏大，机位控制区也占了两行。横向短屏优先让建筑、标题、入口在同一屏内。保留场景名与操作，收起一句说明和过大的页眉边距。核对 [640 × 360](../evidence/web/folio/notes/narrow-river.png)、[844 × 390](../evidence/web/folio/notes/wide-river.png)、[明间读图](../evidence/web/folio/notes/wide-joinery.png)。[四档布局](../evidence/web/folio/notes/layout.json)没有横向溢出，入口可见。雁群有一只靠近上边缘。下一步再检查横屏触控、播放中途返回和接入示例。

## F04 · 示例的两种挂载方式

|子页销毁后保留空框|收起后仍可重新挂载|
|---|---|
|![旧](../evidence/web/contract/browser06/example-empty.png)|![新](../evidence/web/contract/browser07/example-empty.png)|

用真实 [example.html](../web/example.html) 在同一个 390 × 844 浏览器窗口里挂载两个实例。首先分别等中轴和东廊可交互，再分开点击组件和 iframe 外的按钮。原例能够切换但销毁后仍留 332 像素高的黑框，状态词为英文，继续点按钮时两边的回应不一致。先收起已销毁的子页，保留控制和中文重挂提示，装回时等子页重新报告高度。

[复测](../evidence/web/contract/browser07/example.json)中 JavaScript 组件从中轴切到灯廊，iframe 仍在东廊。子页切听雨桥时灯廊也不受影响。两边暂停、继续、销毁、销毁后误点、重新挂载都通过。子页销毁后高度从 332 降到 0 像素，两端重挂回到原镜头。[组件实图](../evidence/web/contract/browser07/example-js.png)与[子页实图](../evidence/web/contract/browser07/example-frame.png)。

## F05 · 暂停和逐帧查看构件

|首次直接拖动时的失败|同一位置的第 24 帧|
|---|---|
|![空白](../evidence/web/folio/seek/first-seek.png)|![第 24 帧](../evidence/web/folio/seek/desk-skiff-half.png)|

单看分件图很难判断篷席怎么装回弯弓，自动播放会抢走阅读时间，竖屏要让滑杆和图同时看见。先给原图加播放、暂停、帧号和可用方向键控制的原生滑杆。用 [M10 的第一版拆解片](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/21ff641/showcase/films/studies/skiff/skiff.mp4)实测，第一次从静帧按 Home 会白屏。Chromium 的 [loadstart 后直接 suspend](../evidence/web/folio/seek/probe-study-before.log)，没有请求影片。改成首次播放或拖动时才交给浏览器加载，首帧就绪前保留大图。同样按 Home，[已解码并停在第 1 帧](../evidence/web/folio/seek/probe-study-after.log)。上图右侧继续跳至第 24 帧。片尾回到原分辨率展图，再次点击从头播放。

[四档记录](../evidence/web/folio/seek/check.json)都通过了首屏无模型与影片请求、静帧选图、滑杆、Home 和右键逐帧、跳至中途、播放到尾、重播中关闭、回到三维和资源销毁。分别是 [1440 × 900](../evidence/web/folio/seek/desk.json)、[390 × 844](../evidence/web/folio/seek/pocket.json)、[320 × 700](../evidence/web/folio/seek/small.json)、[844 × 390](../evidence/web/folio/seek/wide.json)。后三项为模拟触屏。该次只接入小船与 S70 试片。明间的连续片和最后剪辑另验。

### 展页第一次五轮复盘 · F01–F05

首屏留给真实作品，重资源在观众操作后进入。拆解在[窄竖屏](../evidence/web/folio/seek/small-skiff-half.png)能先看运动再读文字，[横屏](../evidence/web/folio/seek/wide-skiff-half.png)无需上下找滑杆。真实点击暴露了空框与首次拖动两个问题。下一组查两项分件、切换时停止旧片、完整放映顺序与加载成本。

## F06 · 同屏看构件和用料

[实测的两段拆解](../evidence/web/folio/joinery/check.json)已换为 M11 乌篷船与 M12 明间。下图分别为进入明间后主动拖到第 24 帧的截图。大画面还能看见朱柱后面的窗格，手机先展示分层动作，下方可继续翻阅图解。此时短片区仍用 7 秒试片单独测试。

|桌面|竖屏|横屏|
|---|---|---|
|![展开](../evidence/web/folio/joinery/desk-joinery-half.png)|![竖屏说明](../evidence/web/folio/joinery/pocket-joinery-half.png)|![横屏说明](../evidence/web/folio/joinery/wide-joinery-half.png)|

第 48 帧另看短横屏。初次打开时 640 × 360 需要滚动才看得全底部材质入口，末项文字贴边，左图下方却留有一段空白。保留模型高度、字号、42 像素拖动区与点击区域，在 620 像素以上、374 像素高以内的横屏压缩行距和两栏的空白。右侧文字略紧，最后一句和入口都露出。更小屏保留纵向滚动，正文可随浏览器放大。

|原布局|调整后|
|---|---|
|![上个明间](../evidence/web/folio/joinery/before/narrow-joinery.png)|![当前明间](../evidence/web/folio/joinery/after/narrow-joinery.png)|
|![上个船](../evidence/web/folio/joinery/before/narrow-skiff.png)|![当前船](../evidence/web/folio/joinery/after/narrow-skiff.png)|

[调整前](../evidence/web/folio/joinery/before/layout.json)明间和船都在 351 高的窗口里需要 385 像素，[调整后](../evidence/web/folio/joinery/after/layout.json)均为 342。两张材质页从 364 降到 305。四处横向都不溢出。增加这一尺寸的整体高度断言。复核命令为 `node web/tests/layout.mjs build/small-screen narrow`，先按上文生成试放页。

### F07 · 放映信息按媒体文件生成

旧版把放映页音频写死为无声，把镜头成本写成固定两张贴图，原生视频也一直静音。现在按文件清单逐段查验解码格式和时长。合辑入口只在用户点击后开始播放，单镜头和结构短片保持无声。过桥、东廊和檐下灯包含附加光照层，中轴另有雁群动画数据，一并计入各镜头按需加载的体积。数字不含封面、代码和界面。

[试片构建](../evidence/web/folio/cinema/check.json)在[桌面](../evidence/web/folio/cinema/desk.json)和[模拟手机](../evidence/web/folio/cinema/pocket.json)都走完画廊、结构片、试片、交互切景和关闭。[无声试片](../evidence/web/folio/cinema/pocket-film.png)与[技术说明](../evidence/web/folio/cinema/pocket-access.png)实测可见。当时用的是 S70，合辑完成后另测声画和七个放映入口。

### F08 · 两个水面的高度

画廊原先缺南岸，近水与登楼的尺度缺对照，筛选器也只列出江南三张。加入 J132P 与当时的楼上版本 J132H，两景合计十一幅。按名称打开、按方向翻页和分别筛选，核对真实文件与画廊顺序。[内测页面](../evidence/web/folio/framing/F08.json)、[桌面](../evidence/web/folio/framing/desk.json)、[窄屏](../evidence/web/folio/framing/pocket.json)留有记录。此时试片仍用 S70，播放器仍是前一批资产。缩略图检查暴露两个新的问题。

### F09 · 让橹叶留在水里

江南筛选后，最后一张落单横跨两栏。默认取景切掉水中的橹叶，石阶正好落在裁边处，船身以下没有水纹。先让橹完整。仅当此图占据整行且视口宽度至少 761 像素，图框由 2.5 改为 11 比 5，纵向取 84%。[桌面源图的可见范围](../evidence/web/folio/framing/F09.json)从约 117–757 行移到 145–872 行。失去少量上端的粉墙，桥洞和水中末端都能读到。其他图框不动。

![左原稿，右保留橹叶与绕开的水纹](../evidence/web/folio/framing/landing.jpg)

### F10 · 衣摆与雪地

全部图片中，压轴的红伞近下缘，衣摆被切断，脚下雪地缺少接触影。将这一张的跨列框单独改为 21 比 10，纵向取 64%。[相同三种视口复查](../evidence/web/folio/framing/F10.json)。桌面取到第 89–850 行，檐脊、衣摆和一段雪地都在。844×390 横屏也能看到脚下的暗部。390×844 竖屏沿用全图，两次更改前后对应截图逐字节一致。

![左原稿，右版仍能看到屋脊，人物落回雪地](../evidence/web/folio/framing/walking.jpg)

### 展页第二次五轮复盘 · F06–F10

保留窄横屏读图、按媒体数据生成放映信息、双景十一幅和这两个独立的构图例外。用户打开原图始终能看到完整构图。早期用 SwiftShader 反复截取同一张静态缩略图，未换样式的个别像素仍有差别，一次窄屏读图连续四次未稳定。静态试验改让 Chromium 关闭 GPU 栅格化，仍需连续两次一致才落图。两次独立的 F10 各 12 份 PNG 全部相同。F09 与 F10 的船图六次截取也相同。以上配图缩放排版，报告存原始截取的签名。完整站点和三维组件的测试仍在原有浏览器配置运行。F10 后更新为 S105P 和 J139P，不更换两张参与裁切的源图。

可在功能分支根目录构建试片站后，重做两个布局试验。对照样式从相册增加两图前的提交中读取。图片、展示站、视口与字体在每次比较中不变。

```bash
node web/tools/site.mjs --study
git show 6998181:web/site/folio.css >build/F08.css
sed '/.picture\[data-print="walking"\]:last-child/d' web/site/folio.css >build/F09.css
node web/tests/landing.mjs build/landing-first web/study build/F09.css boat build/F08.css
node web/tests/landing.mjs build/landing-final web/study web/site/folio.css both build/F08.css
```

### F11 · 十一幅与六台相机联测

保留 F10 的裁切，接入 S105P 的匾额、J139P 的挑檐和 W80 三维组件。用上面的最后一条命令重跑，桌面、竖屏、横屏的两张图与 F10 的源文件摘要、裁切位置和输出像素摘要[全部一致](../evidence/web/folio/framing/F10.json)。这是换件后的复验，展页仍接 S70 的七秒试片。

![桌面首页、静帧目录、南埠和三维窗口](../evidence/web/folio/F11/desktop.jpg)
![模拟触摸竖屏下的相同四处](../evidence/web/folio/F11/pocket.jpg)

[桌面](../evidence/web/folio/F11/desk.json)、[窄屏](../evidence/web/folio/F11/pocket.json)、[320 像素](../evidence/web/folio/F11/small.json)、[横屏](../evidence/web/folio/F11/wide.json)分别复核字号加载、两张首页、分类、静帧放大、作品拆解、影片和三维入口。切换两张首页的当次请求共 1,667,675、1,376,677、1,376,677、2,011,331 字节。根据可见范围，浏览器也预载了邻近的画廊图片。这一段没有载入 GLB、三维主程序或影片。横屏的三维画面受屏高限制，画布左右留暗边，控件与标题仍在窗口内。

[测试](../web/tests/site.mjs)可加 `--directory=目录` 复验解压的站点。从站点目录读取五组静态数据，并分别检查校样版和完整版应有的片名集合。影片和三维在浏览器中实际打开。

## 第三次五轮复盘 · F11–F15

F11 把两景同机位对比、两个拆件和十一幅画带到了同一个页面。演示时仍需在不同弹窗翻找材料，不能直接顺着装配讲回镜头，答辩时也缺一条方便定位的时间轴。优先把[六段制作过程](making.md)连在一起。只改展示站，独立组件没有新增视频和接口。以下试验使用同一个 24 秒试剪，封面和影片清单里的试片仍标明状态。

|轮次|观察与取舍|
|---|---|
|[F12](../evidence/web/folio/F12/process/check.json)|新增按需加载的制作片。六个章节依次按 20、0、12、4、16、8 秒乱序跳转，暂停状态保留。在[桌面](../evidence/web/folio/F12/process/desk-chapter.png)和[小屏](../evidence/web/folio/F12/process/small-chapter.png)上，浏览器播放条挡住底部说明。暂停后遮挡持续，章名还与另一个按钮挤在一列。优先露出画面底部。|
|[F13](../evidence/web/folio/F13/process/check.json)|把暂停、逐帧和全屏控件放在片外。[同一帧](../evidence/web/folio/F13/process/small-chapter.png)说明露出。横向小屏有大块黑边，图宽只有约 335 CSS 像素，键盘焦点描边贴到下一节。优先让出垂直空间。|
|[F14](../evidence/web/folio/F14/process/check.json)|横向小屏把六章放到侧边。844 × 390 时同一构件画面高度从 188.5 增至 272.3 CSS 像素，按 16∶9 换算宽度约 484。外侧焦点框移回按钮内。两地的条目却夹在同一行，主页面两个入口图标不齐，窄屏还需滚动找按钮。优先让同一景的三节在一起。|
|[F15](../evidence/web/folio/F15/process/check.json)|[横向左列京华，右列江南](../evidence/web/folio/F15/process/wide-chapter.png)。窄屏竖向每景一行，桌面按时间排列。调整为[两个并列入口](../evidence/web/folio/F15/process/small-entry.png)，按钮各高 44 CSS 像素。键盘能聚焦三维与短片。小字在 320 宽时仍偏小，保留全屏和独立拆件图。|

|原生播放条|外置控件|侧边六章|
|---|---|---|
|![原](../evidence/web/folio/F12/process/wide-chapter.png)|![第一次](../evidence/web/folio/F13/process/wide-chapter.png)|![两列](../evidence/web/folio/F15/process/wide-chapter.png)|

[F15 浏览器脚本](../web/tests/process.mjs)在四种视口先确认没有影片请求，再打开弹窗，取暂停后视频的实际帧缩到 160 × 90。逐一与 FFmpeg 独立解出的六张首帧比较。24 次目标均为误差最小的一张，RGB 绝对误差均值从 1.81 到 2.48 个码值。浏览器与 FFmpeg 的色彩和缩放路径不同。此比较能识别跳错章节，不代表逐像素无损。再试方向键、End、Home，落到从零计数的 193、192、575、0 帧。全屏往返、恢复与再次暂停、关闭后释放视频都通过。触屏为云端模拟，未测实体手机。网络记录可能有多次字节范围请求，每条的 size 表示资源完整长度，不能直接求和当成流量。

旧版各自保留截图、摘要及相对于 F15 的页面差异。下列命令在仓库根执行，均只在云端环回口测试。使用正式片检查时去掉两处 `--study`，并把 `web/study` 目录名改为 `web/exhibition`，使用新的结果目录。

```bash
node web/tools/site.mjs --study
node web/tests/process.mjs build/chapter-review web/study
node web/tests/site.mjs build/exhibition-review --study
```

## 从制作手记进入三维拆装

在两张拆解图下保留放大与材质查看，旁边增加独立的入口。左边进入明间内外版，右边进入乌篷船。手机竖屏上两张图按先后排列。返回按钮回到制作手记。模型请求发生在进入[独立构件页](parts.md)后。

| 桌面入口 | 触控入口 |
| --- | --- |
| ![转动明间](../evidence/web/folio/parts/bay.png) | ![拆看篷船](../evidence/web/folio/parts/boat.png) |

试剪版在云端复查[四种视口](../evidence/web/folio/parts/check.json)与[两条来回路径](../evidence/web/folio/parts/routes.json)。使用前述 F15 命令和下列附加测试。连同可独立解压的构件页，试剪展页 95 个文件逐一对照来源。正式展页另以完整的影片内容复测。

~~~bash
node web/tests/parts-links.mjs web/study build/assembly-links
~~~

## 正式展页 · 十一幅与合辑

[桌面实拍](../evidence/web/folio/release/desk-film.png) · [窄屏模拟](../evidence/web/folio/release/pocket-film.png) · [四种尺寸回读](../evidence/web/folio/release/check.json) · [进入拆解片](../evidence/web/folio/release/chapters.json) · [进出三维拆件](../evidence/web/folio/release/routes.json)

在同一版 W80 上重新打包，完整展页包括十一张精修图、七条片源（合辑和六个独立镜头）、三个制作研究（原位组装两条和 24 秒流程一条）。桌面、触屏模拟、小竖屏与矮横屏逐一打开七条影片。进入拆解，验证六个章节跳转，四种尺寸共 24 次。桌面从明间、模拟手机从木船打开独立查看器，各只请求自己需要的 GLB。求职册使用这一版的两张三维回读。实际帧率见[另外执行的计时](realtime.md#正式双景六镜的连续读回)。

~~~bash
npm --prefix web run site
node web/tests/site.mjs build/folio-run
node web/tests/process.mjs build/chapters-run web/exhibition
node web/tests/parts-links.mjs web/exhibition build/folio-run
~~~
