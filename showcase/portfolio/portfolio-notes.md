# 观止 · 山河    /    三维场景作品集 · 讲述提纲

## 01　观止 · 山河

从红伞到乌篷船，两个小小的身影穿过很大的空间。北方从远处进入，南方从窗内出发。作品选择呈现真正推动场景变化的判断、试错和交付证据。

[vision.md](../../docs/vision.md) · [roadmap.md](../../docs/roadmap.md) · [README.md](../../showcase/stills/README.md)

## 02　一条中轴与一段水巷

这两幅代表作都取自可重开的三维工程。观察者可以先在大场景中发现小尺度参照，再沿灯光和建筑的遮挡关系寻找路径。项目发起人决定原始方向、体量反馈与视觉标准，云端制作由 Codex 辅助执行。

[AGENTS.md](../../AGENTS.md) · [roadmap.md](../../docs/roadmap.md) · [handoff.md](../../docs/handoff.md)

## 03　万重宫阙

将殿前空场压在画面下方，让红墙、白石台和后排屋脊各有自己的距离。原来只有一座院子，S05 之后把同一条观看轴线向里推进。

[imperial-references.md](../../docs/imperial-references.md) · [production.md](../../docs/production.md) · [S85.json](../../docs/snapshots/S85.json)

## 04　从正面走到檐下

沿同一组建筑从正立面走到侧廊。廊柱的间距、檐下挑出和覆雪台基定义了从明暗交界走向暖灯的距离。

[production.md](../../docs/production.md) · [materials.md](../../docs/materials.md) · [S82.json](../../docs/snapshots/S82.json)

## 05　先做完整的一间

从 S10 的真实单间试装开始。抽开构件，使板瓦的纵向水路和筒瓦所覆盖的接缝都能看清。随后复用到正殿。柱间距是模型尺寸，作品没有对历史建筑做测绘。

[structure.md](../../docs/structure.md) · [S10.json](../../docs/snapshots/S10.json) · [joinery.mp4](../../showcase/films/studies/joinery/joinery.mp4)

## 06　一座宫殿的颜色

先在相同的样件和照明下观察反射，找出朱漆和釉面该有的差别。回到主场景，再看背风处的积雪是否真的遮住了构件。两张灰模由 S05 和精修工程在同机位复拍。

[materials.md](../../docs/materials.md) · [README.md](../../showcase/breakdown/README.md) · [production.md](../../docs/production.md)

## 07　南埠雨歇

从河道的另一面回望。原来两岸整齐的一排房子，改为各自进退的茶棚和小楼。旧白墙上开一扇花窗，河埠放下一篮橘子。参照同一条船在水边和高处的大小。

[cove.md](../../docs/cove.md) · [J139P.json](../../docs/snapshots/J139P.json) · [drip.py](../../scenes/jiangnan/drip.py)

## 08　东廊听雨

船灯、桥心和斗笠三处以外，让更多地方留在暗里。透过真实的拱洞看远岸，低机位保留橹划过的整段水面。柳梢和明亮天空相接的地方需要在运动中检查。

[jiangnan.md](../../docs/jiangnan.md) · [air.md](../../docs/air.md) · [J133.json](../../docs/snapshots/J133.json)

## 09　摇一支长橹

从船壳到上层篷架，再把船灯、竹篮和缆绳放回去。右边从原始三维结构拆开七组。运动还要检查人手、橹和水面是否接触。

[structure.md](../../docs/structure.md) · [cove.md](../../docs/cove.md) · [Skiff.json](../../docs/snapshots/Skiff.json) · [skiff.mp4](../../showcase/films/studies/skiff/skiff.mp4)

## 10　桨声过拱

回到桥南一侧。桥题从右向左读，檐下暖窗照亮斗笠后方的一小块空气。移动相机时，桥外用于提亮船的光源曾经露进画面，因此同一秒需要复拍。

[motion-river.md](../../docs/motion-river.md) · [J134.json](../../docs/snapshots/J134.json) · [comparison.json](../../evidence/motion/comparison/bridge/comparison.json)

## 11　那束光从哪里来

过桥时，舟子附近出现一个随镜头移动的白点。用同一秒的试片定位，拆开真实光源的尺寸、遮挡和受光范围。缩小灯盘并将它移近船身，再对照相同的四个时刻。

[motion-river.md](../../docs/motion-river.md) · [comparison.json](../../evidence/motion/comparison/bridge/comparison.json) · [bridge-test.mp4](../../evidence/motion/pilots/J70/bridge-test.mp4) · [bridge-fix.mp4](../../evidence/motion/pilots/J82/bridge-fix.mp4)

## 12　把视线从壶盖送到船灯

两景的切点在檐下灯和茶壶之间。先听见雨，再看清楚窗外的灯。转焦从本镜第 92 帧开始，到第 129 帧落在船上，最后继续跟随船灯。云端合成的声轨按橹的角速度安排了十五次触水声。

[focus.json](../../evidence/jiangnan/J90/qa/focus.json) · [edit.md](../../docs/edit.md) · [music.md](../../docs/music.md) · [wind.flac](../../showcase/films/soundtrack/wind.flac) · [guanzhi.mp4](../../showcase/films/reel/guanzhi.mp4) · [river-tea.mp4](../../showcase/films/J90/river-tea.mp4) · [frames.jsonl](../../evidence/portfolio/tea/frames.jsonl)

## 13　把机位交给观众

桌面与模拟触屏的实际浏览器截图。每次进入一座场景的一个机位，加载对应等级的几何、光照和天气。为每幅画面限定观察范围，避免把相机带到没有表面信息的背后。可以嵌入独立网页或由网页脚本直接控制。

[README.md](../../web/README.md) · [realtime.md](../../docs/realtime.md) · [exhibition.md](../../docs/exhibition.md) · [desk-viewer.png](../../evidence/web/folio/release/desk-viewer.png) · [pocket-viewer.png](../../evidence/web/folio/release/pocket-viewer.png)

## 14　工作范围与交付

项目发起人提出双景、创作标准和使用场景，确认皇城场面与制作路线。脚本、云端制作、原始渲染评审、声音合成和网页由 Codex 辅助完成。模型用于影像与有限机位的实时展示。

[AGENTS.md](../../AGENTS.md) · [roadmap.md](../../docs/roadmap.md) · [handoff.md](../../docs/handoff.md) · [assets.md](../../docs/assets.md)
