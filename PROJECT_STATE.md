# 观止·山河 · V3.0 接续点

2026-12-16，在 [codex/snow-courtyard](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/codex/snow-courtyard) 接续[草稿 #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。S05 方向已确认，成片待用户验收。先读 [AGENTS](AGENTS.md)、[反馈与时间线](docs/roadmap.md)、[恢复](docs/handoff.md)。仅授权云端，普通推送，不合并、不部署。每五轮按实图复盘后继续。

## 保留版本

- 京华 [静帧](showcase/stills/)与[二十一次复盘](docs/production.md)。中轴 S85、风雪 S55、灯廊 S82。独立的御桥 S95、引凤 S100 可回读。从 S56P 改进到 [S105P](docs/snapshots/S105P.json)，[檐下彩作](docs/production.md#檐下彩作的整幅回读--s105p)完成同条件高清对照，选用 [P2](showcase/stills/snow/P2/C-plaque.png)，不改变前三条运镜。
- 江南 [场景](docs/jiangnan.md)、[逆光柳](docs/air.md)、[南岸](docs/cove.md)。东廊 J133、过桥 J134、茶席 J90 的工程均可恢复。[J133 与 J134 高清对照](docs/motion-river.md#蓑衣--两镜高清回看)已回读。南岸采用[水边 J132P](docs/cove.md#从水面到楼上--两张-1080p)与[楼上 J139P](docs/cove.md#楼上望桥--高清檐口)，保留 J132H 对照。J70 有灯光穿拱，J56 有柳梢闪点，J91 与 J92 有袖口穿插，仅作对照。
- [网页 W80](docs/realtime.md#第十六次五轮复盘--w76w80)双景六镜、两档 GLB，东廊和过桥已换成 J133、J134。[组件 ZIP](showcase/web/)已逐项回读，[51 项资源](evidence/web/rebuild/W80/check.json)重建一致，九组浏览器测试通过。[展页](docs/exhibition.md) 已用正式版十一张图、七条影片和三个制作研究完成[四种尺寸回读](docs/exhibition.md#正式展页--十一幅与合辑)，拆解弹窗 24 次章节跳转与独立解码对上。[六镜实测](docs/realtime.md#正式双景六镜的连续读回)两档各三次，另核强制 WebGL 2。[独立构件 G20](docs/parts.md) 同一组 GLB 以两条路径绘制。五种窗口各四种状态和拆装操作已核，已在 [G20](docs/parts.md#第四次五轮复盘--g16g20) 补内檐、五金并复看正反面。[内外版](docs/snapshots/MingjianInner.json)已复开，已接入展页并[独立打包](showcase/web/guanzhi-parts.zip)。网页与解压包复测手势和原始画布一致。
- [结构与灰模](showcase/breakdown/)、[材质](docs/materials.md)、[声轨](docs/music.md)、[四轨成片](docs/edit.md#四轨成片--六镜与落款)、[答辩 18 页](docs/defense.md#正式答辩--18-页)、[作品集 14 页](docs/portfolio.md#正式作品集--14-页)、[分工与追问](docs/interview.md)。两本均已正式回读。[放映页](docs/screen.md#正式放映--十个片源)用正式版、十个片源实测八个窗口，打包后复查。[双景展板 H05](docs/exhibit.md) A2 版式已实测，[J132P 原生 4K](docs/exhibit.md#一橹近岸--原大检查) 已回读。[S85 4K](docs/exhibit.md#万重宫阙--原大检查) 已查原大檐下、阶石、门券与雁行。[舟子造型](docs/cove.md#展板上的舟子--j140j144)和[桥刻、斗笠与手 J149P](docs/cove.md#听雨桥与握橹--j145j149)完成两组五轮，握姿回读 168 帧通过。[展板工程已独立恢复](docs/cove.md#j149p--从仓库独立恢复)，[J149P 整幅对照和 A2 双景](docs/exhibit.md#一橹近岸--最终制版)已核，主图约 252 ppi。

[12 份 Blender 工程](showcase/editable/)已从独立对象库和当前检出各恢复一次，逐字节相同。[11 张直出与 1,008 个相机时间点](showcase/editable/poses.json)均已复查。[工程包](showcase/delivery/)解压后再次逐一复开，回执一致。

## 当前执行

1. 核实实例、工作区与进程后按需恢复。已启动的电影输出先查缺帧，避免第二个进程写同一目录。

```bash
scripts/setup-cloud.sh S85 S55 S82 S95 S100 S105P J83 J90 J133 J134 J139P J132P
python3 scripts/take_status.py build/reel-A build/reel-B build/reel-C3 --verify
```

2. [雪景三镜](docs/motion.md)共 504 帧，[原图包](showcase/delivery/#雪落京华--504-张原图)全部解压核对，三镜第 84 帧调色复算一致。[A 万重宫阙](docs/motion.md#万重宫阙--s85) 168 帧 T05 核过雁翼与脊饰，[B 风雪长廊](docs/motion.md#风雪长廊--s55) 已完成 T04 七秒 168 帧，第 78、160 帧飞雪对上独立雪层。[C 檐下灯](docs/motion.md#檐下灯--s82) 168 帧 T02 已查朱柱间天光、宫灯与石阶，保留 C3 轨道。以 [江南接片表](docs/motion-river.md#分段回读)和验证过的实收帧为准。[东廊 J133](docs/motion-river.md#东廊听雨--六段合成七秒) 168 帧 R02、五处接缝和第 105 帧余雨对照已核。[过桥 J134](docs/motion-river.md#桨声过拱--七段合成七秒) R04 已合成 168 帧，核过六处接缝、[篷后铜色](docs/motion-river.md#听雨桥--檐篷后露出的铜色)及拱肩。江南三镜 504 张已解压回读。[J90 茶席](docs/motion-river.md#隔水问茶--十段合成七秒) 168 帧已完成 R02，十段、九处接缝和首尾已核。同一轨不混用不同项目。
3. [24 秒拆解](docs/making.md#两套调色原图与第二次剪辑)从原图剪辑，576 帧和 6 个关键帧起点都已核对，另从仓库内影片复剪回看。六镜各 168 帧均完成。[45 秒成片](showcase/films/reel/guanzhi.mp4)与逐帧独立复剪对照已回读，[四轨工程](docs/edit.md#原样恢复剪辑文件)已验 33 帧和原声，独立归档复开回执相同。[双版本交叉复核](showcase/delivery/#核对仓库中的画面和两部成片)通过。[独立重建](docs/handoff.md#从新环境取回放映和剪辑)展页、放映和剪辑三目录逐项一致。四包已核。[全片原图复剪](docs/edit.md#从两份原图包复剪成片)的 1,008 张调色 PNG、45 秒 MP4 和时间格完全相同。核对解压后的放映与整包重建。历史交接细节见[上版记录](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/55c411b1b7a71b33d88b01aa90c82fe72d461b0f/PROJECT_STATE.md)。
