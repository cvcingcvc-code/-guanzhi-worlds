# 观止·山河　Guanzhi Worlds

[观看 45 秒合辑](showcase/films/reel/guanzhi.mp4)　·　[24 秒制作拆解](showcase/films/making/process.mp4)　·　[精选静帧](showcase/stills/)　·　[作品集 PDF](showcase/portfolio/portfolio.pdf)　·　[交付与恢复](showcase/delivery/)

冬日的皇城里，一队雁飞过正殿。视线越过宫门和三座桥，停在檐下一盏灯前。换到江南，茶烟后面的灯光慢慢清晰，一条乌篷船从桥洞里划了出来。

![雪落京华，晨光照进承霁殿](showcase/stills/snow/Aprint/A-rise.png)

![烟雨江南，从东廊看柳树、石桥和船灯](showcase/stills/river/J133print/J-stern.png)

## 六个镜头

两处原创三维空间，Blender Cycles 逐帧渲染。单镜各 7 秒，1280 × 720，每秒 24 帧。合辑含原创立体声和 3 秒落款。[镜头与声音](docs/edit.md)　·　[单镜原色、调色与回看](showcase/films/)　·　[工程和相机](showcase/editable/)

|雪落京华|烟雨江南|
|---|---|
|[万重宫阙](showcase/films/A/snow-a.mp4)　缓进中轴，看雁飞过屋脊|[隔水问茶](showcase/films/J90/river-tea.mp4)　从壶身刻柳转焦到窗外|
|[风雪长廊](showcase/films/B/snow-b.mp4)　越过近檐，远殿在风雪中显现|[桨声过拱](showcase/films/J134/river-arch.mp4)　随船靠近听雨桥|
|[檐下灯](showcase/films/C/snow-c.mp4)　贴近廊柱、彩作和铜炉|[东廊听雨](showcase/films/J133/river-stern.mp4)　退向岸边，等船靠近|

|雪下的琉璃|窗前的紫砂|
|---|---|
|[![引凤与琉璃](showcase/stills/snow/D/D-sky.png)](docs/materials.md)|[![隔水问茶](showcase/stills/river/J83print/J-after.png)](docs/motion-river.md)|
|[![檐下灯](showcase/stills/snow/C/C-lantern.png)](docs/structure.md)|[![水巷回望](showcase/stills/river/J139Pprint/J-porcelain.png)](docs/cove.md)|

## 看作品怎样做成

- **京华**　先在一个开间里做板瓦、筒瓦、斗栱和隔扇。再沿中轴组织宫墙、重檐、御阶与群殿。[从 S05 到成片](docs/production.md)　·　[运镜与飞雪检查](docs/motion.md)　·　[近看檐下彩作](showcase/stills/snow/P2/C-plaque.png)
- **江南**　沿弯河安排茶席、石桥和埠头。水纹从船身和入水的橹叶处展开。[造景与行船](docs/jiangnan.md)　·　[逆光与树梢](docs/air.md)　·　[过桥亮斑的改动](docs/motion-river.md#桨声过拱--七段合成七秒)　·　[舟子与桥刻](docs/cove.md#听雨桥与握橹--j145j149)
- **制作证据**　[灰模对照](showcase/breakdown/)　·　[结构装配](docs/structure.md)　·　[同形材质试件](docs/materials.md)　·　[剪辑与复剪](docs/edit.md)　·　[声音制作](docs/music.md)　·　[素材与工具来源](docs/assets.md)
- **毕业与求职**　[18 页中文答辩 PDF](showcase/defense/defense.pdf)　·　[可编辑答辩](showcase/defense/defense.pptx)　·　[14 页作品集 PPTX](showcase/portfolio/portfolio.pptx)　·　[A2 展板 PDF](showcase/panels/panels.pdf)　·　[原生 4K 与印前检查](docs/exhibit.md#一橹近岸--最终制版)　·　[个人贡献与问答](docs/interview.md)

## 三维与放映

[双景组件 ZIP](showcase/web/guanzhi-viewer.zip)　·　[明间与船体拆装 ZIP](showcase/web/guanzhi-parts.zip)　·　[嵌入示例](web/README.md)　·　[浏览器性能与限制](docs/realtime.md#正式双景六镜的连续读回)

可在六个机位附近环顾、推拉和调节雨雪。独立的明间和船体可旋转到背面，逐层展开复位。答辩放映页能从讲稿切换到影片或三维，退出后回到刚才的页码。云端作品包解压后在根目录运行 `python3 serve.py`，用同一云端浏览器打开输出的环回地址。[放映说明与按键](docs/screen.md)　·　[展页实测](docs/exhibition.md)

|三维实演|答辩提纲|
|---|---|
|![桌面实演](evidence/web/folio/release/desk-viewer.png)|![第十三页](evidence/screen/release/desk-notes.png)|

## 制作记录

在 `codex/snow-courtyard` 分支维护，[草稿 PR #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。只在已授权云端制作。项目发起人选定双景、审美标准、目标和皇城方向，Codex 依此完成云端建模、制作、渲染、编程和检查。具体分工及引用来源见[说明](docs/interview.md)。用户对 S05 的认可限于制作方向，成片待本人验收。

[当前进度](PROJECT_STATE.md)　·　[V3.0 规则](AGENTS.md)　·　[阶段与变更记录](docs/roadmap.md)　·　[云端复开](docs/handoff.md)　·　[三机位历史试片](docs/imperial-review.md)　·　[旧版首页与历次评审](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/3d9e8e283b821599bfcceff01ba1d489a1f37743/README.md)
