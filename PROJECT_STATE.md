# 观止·山河 · V3.0 接续点

- 2026-12-15，P6、P7 连续输出，P8 双景组件开发中。S05 方向已确认，最终成片待用户验收。功能分支 codex/snow-courtyard，[草稿 #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。先读 [AGENTS.md](AGENTS.md)、[总纲](docs/roadmap.md)和[恢复说明](docs/handoff.md)。
- [20 次雪景复盘](docs/production.md)。[第一条 7 秒完整小样](evidence/motion/S70/flight.mp4)通过[镜头、雁行与逐帧复核](docs/motion.md)。[雪景高清原图与展示版](showcase/stills/)、[灰模](showcase/breakdown/)、[结构](docs/structure.md)、[材质](docs/materials.md)。中轴 S85、风雪 S55、灯廊 S82、脊饰 S100、御桥 S95 均可远端复开。
- 已授权云端运行 `scripts/setup-cloud.sh S30 S55 S59 S68 S70 S80 S82 S85 S95 S100 S56P J00 J05 J10`。用 `python3 scripts/take_status.py build/reel-A build/reel-B build/reel-C3 --verify` 检查 720p 续片。S65 有阶下空隙，S68 首阶共面。不要混入旧 reel-C 或 reel-C2。换机按[运镜命令](docs/motion.md)从原工程重算。全段结束后用 print-take.sh，A 选 T05、B 选 T04、C 选 T02。
- [江南 J01–J83](docs/jiangnan.md)，[J82](docs/snapshots/J82.json) 和 [J83](docs/snapshots/J83.json) 已回读。`python3 scripts/restore.py J56 J70 J80 J82 J83`。J56 已有[高清原图](showcase/stills/river/J56/J-stern.png)、[同位灰模](showcase/breakdown/river/)，J70 复核 168 帧的拱内斗笠与脚下余量，J72 分层测雾保留杯沿蒸汽。[J73–75 试色与试片](docs/motion-river.md)已回读 68–89 帧。[续 J56 与 J82 两条七秒](docs/motion-river.md#分段回读)。J70 试片有补光穿拱，J82 同位裁片和首尾帧已修复，168 帧轨迹未变，待整段重渲，选 R04。J80 [茶席高清](showcase/stills/river/J80print/J-after.png)取 R02，J83 收回拱下斑点。
- [P8](docs/realtime.md) W20 已做四次复盘，六镜双档 GLB。中轴与灯廊分别测了 WebGL 和 CPU 光栅化。复查茶席遮挡，收齐无粒子江南取光，交互、加载与性能要再实测。
- [朱伞高清](showcase/stills/snow/E/C.png)和 [S100 新釉与 S80](showcase/stills/#d--引凤)高清对比已通过。检查雪景三条、江南两条 720p 运镜，[江南材质](docs/materials.md)可重开，[乌篷船拆解](docs/structure.md)已回读，P9 继续短片、展示站与答辩。
