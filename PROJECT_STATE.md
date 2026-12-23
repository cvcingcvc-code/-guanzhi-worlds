# 观止·山河 · V3.0 接续点

**2026-12-23 · 行记长期优化**　[33–37 漫游、人物、建筑、遮挡与光景](docs/walk-iterations.md)已完成本组五轮复核。第 38 至 40 轮已复核江南天气、斜枝避让、船上按钮、十处双角度观物和书案展读。第 41 轮并行加载模型和渲染器，改进了首屏和慢网入口。第 42 轮复测反射、低负载网格和静止回清，仍未达到帧率与响应目标。第 43 轮《一场雪，一声钟，一句自己的诗》三站实玩、暂停重开与重游通过，第 44 轮完成三站取景、纪念笺、本机相册与另存图片验证。第 45 轮加五言、七言自题与旧句重印，已测合成输入与小屏。第 46 轮修复多页印章覆盖、重置和横屏相册。第 47 轮验证十篇对读和同源指令，完成 43 至 47 复盘。第 48 轮打通同源网页示例，补齐横屏引路。第 49 轮复核船上骨骼、提灯和甲板支撑。第 50 轮已复核两岸过板、上岸和正常动画三站。第 51 轮复核停舟、尾浪和月色，第 52 轮复核京华铺石、三道踏步与五印，第 53 轮已修卷首空白和快捷键底色。第 54 轮复核六次换境、设备复用与异常重试。第 55 轮验证低帧率响应、旋转和缩放回清，首屏与帧率仍未达标。第 56 轮核对两境灯格和御道、踏步观察题，第 57 轮修复阶栏穿插并核实相机和踏步。第 58 轮已测桥拱、桥面、钟与实模净空，第 59 轮已测岸上树干、枝叶、舟中环看和起伏。第 60 轮已测檐下结构和积雪，完成 56–60 复盘。第 61 轮已测横屏问句、并排原文与字号。第 62 轮已测引擎与模型并发、早退与恢复，首屏仍未达标。第 63 轮复核开间、窗格与绘制量。第 64 轮复核岸线、塔窗、松树和夜航。第 65 轮已测第一人称回望和站位，完成 61–65 复盘。第 66 轮通过持续低帧率移动画质和停步检查，第 67 轮复核明暗边缘、临水夜行和听钟。第 68 轮复核行记慢帧与重开，常规响应目标仍待实机验证。仍在游戏分支，个人试玩站为上次交付，严禁混淆试制和已更新状态。

**2026-12-23 · 互动试玩第四次交付**　[游戏分支](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/2)已完成[行记第四、五轮的交互改进](docs/walk-review.md)。左上角切景可选雪夜行舟、茶寮煮水、东廊击缶或檐下咏雪。新增最多十二张的浏览器本机相册、切境领路、咏雪配景及宿主早期指令处理。可从 `?stop=catkin` 直接领路至照雪梅。维护入口见[操作与接入](docs/walk.md)及[演示讲稿](docs/walk-demo.md)。[实现提交](https://github.com/cvcingcvc-code/-guanzhi-worlds/commit/803a99da0a830639a584e25f386af9199a100f56)已更新到原所有者专用试玩站。原展厅和问境站独立，未合并主线。已核对托管版本与访问范围，未在实体手机上验收。

**2026-12-23 · 新分支 `codex/wenjing-story-walk`**　[山河行记](docs/walk.md)是独立的双景漫游游戏，[草稿 PR #2](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/2)。已有两境步行、十篇古籍故事、集印与网页嵌入示例。雪夜可操舟听钟。第三轮在临水茶寮增加观沸、舀水、下茶和止沸，在东廊增加转缶、击缶和替御史记事，两项可选体验均可回看。已在 Chromium 触屏模拟中走完十处，保留[实图和测量记录](docs/walk-review.md)、[三分钟演示](docs/walk-demo.md)。本轮为开发自验，未合并主线，未获用户验收。原作品入口和工程不变。

2026-12-16 · P3 至 P9 的两景成片、工程、网页与毕业材料已完成云端自验。用户确认了 S05 的皇城方向，成片尚未由用户验收。[PR #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1) · [长期规则](AGENTS.md) · [历次修改与反馈](docs/roadmap.md) · [上一版详细进度](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/8c420bb26b48f57a3239590881685a6cb272eeae/PROJECT_STATE.md)

浏览作品从 [main 首页](README.md)进入。查看[作品与讲解](showcase/README.md)或[建模源码导读](scenes/README.md)无需下载工程。

## 当前保留版

- [45 秒双景合辑](showcase/films/reel/guanzhi.mp4)和[24 秒制作拆解](showcase/films/making/process.mp4)。六个 7 秒镜头均为 Cycles 真实运镜，1280 × 720，24 fps。[雪落京华](docs/motion.md)用 S85 中轴、S55 风雪、S82 灯廊。[烟雨江南](docs/motion-river.md)用 J90 茶席、J134 过桥、J133 东廊。
- [十一张高清静帧](showcase/stills/)中，题额为 S105P，茶席为 J83，埠头为 J132P。[两幅原生 4K 与 A2 展板](docs/exhibit.md)用 S85 与另修桥刻、斗笠和握姿的 J149P，未改写原镜头。[十二份拍摄工程和镜头对照](showcase/editable/)。
- [双景网页与构件](showcase/web/)保留 W80 六镜与 G20 明间、乌篷船。场景围绕机位移动，独立构件可旋转与拆装。[18 页中文答辩](showcase/defense/defense.pdf) · [14 页作品集](showcase/portfolio/portfolio.pdf) · [个人贡献与答问](docs/interview.md) · [灰模与材料](showcase/breakdown/)
- [四份交付包](showcase/delivery/)留在本次云端 `build/delivery/`。共 1,258 项均已回读。作品包独立重建一致，工程包复开核过 1,008 个相机时间点。[从两份原图包复剪](docs/edit.md#从两份原图包复剪成片)所得合辑与原版逐字节相同。Git 内有脚本、工程快照、成片、静帧和逐文件清单。原始动画序列未推送。

## 下一次操作

1. 按[恢复说明](docs/handoff.md)核对云端实例、工作区、分支与活动任务。完整检出 `main` 后可在根目录运行 `python3 scripts/check_show.py` 复验媒体。制作分支 `codex/snow-courtyard` 保留给归档脚本及托管渲染。PR #1 的合并授权仅适用于本次整理，后续合并或公开部署另行确认。
2. 放映时在解压的 `guanzhi-portfolio/` 中运行 `python3 serve.py`。同一云端从 `/screen/` 演示答辩，从 `/exhibition/` 展示作品。新检出中如需重建作品包，在仓库根目录运行 `scripts/reissue.sh build/resumed`，指定未占用的路径。无需重渲动画。
3. 收到改图或剪辑意见后，按镜头和时间码定位。例如 `scripts/setup-cloud.sh S85 J149P` 只加取两份展板工程。另存改动，先同条件局部对照，确认收益后再更新受影响的输出和清单。每五次实图迭代复盘后继续。保留[京华](docs/production.md)、[江南](docs/jiangnan.md)与[埠头](docs/cove.md)的对照。

## 验证边界

[交互性能](docs/realtime.md#正式双景六镜的连续读回)为云端 Chromium 环回实测，触屏为模拟。独显、手机实机、公网下载和印厂打样均未验证。主图在 A2 上约 252 ppi。官方 bpy 轮包的内部标签、Blender 退出时的微量未释放内存见[运行记录](docs/handoff.md)与[工程记录](showcase/editable/)。
