# 观止·山河　Guanzhi Worlds

AI 辅助的国风三维场景设计与交互展示。用六个镜头，走过《雪落京华》和《烟雨江南》。

**新分支试玩 · [山河行记](docs/walk.md)**　戴斗笠的旅人可以自由步行、掌橹和停舟。在听雨桥下听钟补诗，在茶寮观水止沸，去东廊击缶记事。[三分钟演示](docs/walk-demo.md) · [源码与嵌入](web/walk/) · [对照实图](docs/walk-review.md)

**[45 秒双景成片](showcase/films/reel/guanzhi.mp4)　·　[24 秒制作拆解](showcase/films/making/process.mp4)　·　[建模源码导读](scenes/README.md)　·　[作品集 PDF](showcase/portfolio/portfolio.pdf)**

一队雁飞过雪后的皇城，镜头从重重宫门推向檐下的一盏灯。转到江南，焦点从茶壶移向窗外，一条挂着灯的乌篷船从桥洞里划出来。

| 雪落京华 · 万重宫阙 | 烟雨江南 · 东廊听雨 |
|:---:|:---:|
| [![雁群飞过雪后皇城，三座石桥通向承霁殿](web/assets/snow/axis.webp)](showcase/stills/snow/Aprint/A-rise.png) | [![乌篷船经过听雨桥，船灯映在水巷里](web/assets/river/stern.webp)](showcase/stills/river/J133print/J-stern.png) |

两处场景用 **Blender 和 Python** 程序化建模，由 **Cycles** 逐帧渲染。在 **Three.js** 网页版里，可以切换机位、调节雨雪，还能拆看宫殿明间和乌篷船。

成片为 1280 × 720、24 帧每秒，含原创立体声。如果 GitHub 没有显示播放器，可[直接下载成片（34 MB）](showcase/films/reel/guanzhi.mp4?raw=true)，或先看[六镜画面](showcase/films/reel/sequence.jpg)。

## 从哪里看起

- **介绍作品**　[看图讲解与六个镜头](showcase/README.md) · [一分钟介绍与答辩问答](docs/interview.md) · [双景展板](showcase/panels/panels-overview.jpg)
- **学习建模**　[宫殿木构](scenes/v3/carpentry.py) · [乌篷船](scenes/jiangnan/skiff.py) · [灰模与成品对照](showcase/breakdown/) · [材质试验](docs/materials.md)
- **查看制作过程**　[京华的建筑与光影](docs/production.md) · [江南的水巷与行船](docs/jiangnan.md) · [运镜与剪辑](docs/edit.md) · [风雨与配乐](docs/music.md)
- **体验三维交互**　[双景组件 ZIP](showcase/web/guanzhi-viewer.zip) · [构件拆装 ZIP](showcase/web/guanzhi-parts.zip) · [网页接入说明](web/README.md) · [实测与限制](docs/realtime.md#正式双景六镜的连续读回)

## 代码和工程

| 目录 | 内容 |
|---|---|
| [scenes/](scenes/) | 三维建模、材质、天气与动画，先看[皇城](scenes/v3/palace.py)或[江南](scenes/jiangnan/develop.py) |
| [scripts/](scripts/) | [雪景制作](scripts/studio.py)、[江南制作](scripts/river.py)、[音轨合成](scripts/soundscape.py)与[成片剪辑](scripts/reel.py) |
| [web/](web/) | [三维组件](web/src/index.ts)、[展示站](web/site/)与[嵌入示例](web/example.js) |
| [showcase/](showcase/) | 成片、高清静帧、展板、演示文稿和可编辑工程索引 |
| [docs/](docs/) · [evidence/](evidence/) | 设计依据、制作手记、版本快照清单、试渲图与验证记录 |

**只看作品无需克隆仓库。** 要打开 Blender 工程，请按[十二份工程索引](showcase/editable/)选取镜头，从归档快照恢复。大型工程包和原始帧序列另行保存，[交付清单](showcase/delivery/)列出了各包的内容与恢复方法。

## 创作与引用

项目发起人确定双景选题、审美标准与展示目标，选定皇城的创作方向。Codex 在云端完成建模、编程、渲染、剪辑和测试。两处场景借鉴传统建筑，空间和构件按镜头需要原创设计。

欢迎参考制作方法。用于课程或毕设时，请注明借鉴之处，说明自己的设计与实现。复用或再分发项目代码、模型和影像前请先确认授权。第三方组件和字体遵循各自许可。

[创作分工](docs/interview.md) · [素材来源](docs/assets.md) · [第三方许可](web/THIRD_PARTY.md) · [项目状态](PROJECT_STATE.md) · [云端恢复](docs/handoff.md) · [历次制作记录](docs/roadmap.md)
