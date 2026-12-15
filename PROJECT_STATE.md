# 观止·山河 · V3.0 接续点

- 2026-12-15，P7《烟雨江南》开始。S05 方向已确认，最终成片待用户验收。功能分支 codex/snow-courtyard，[草稿 #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。先读 [AGENTS.md](AGENTS.md)、[总纲](docs/roadmap.md)和[恢复说明](docs/handoff.md)。
- [20 次雪景复盘](docs/production.md)。[第一条 7 秒完整小样](evidence/motion/S70/flight.mp4)通过[镜头、雁行与逐帧复核](docs/motion.md)。[雪景高清原图与展示版](showcase/stills/)、[灰模](showcase/breakdown/)、[结构](docs/structure.md)、[材质](docs/materials.md)。中轴 S85、风雪 S55、灯廊 S82、脊饰 S100、御桥 S95 均可远端复开。
- 已授权云端运行 `scripts/setup-cloud.sh S30 S55 S59 S68 S70 S80 S82 S85 S95 S100 S56P J00 J05 J10`。用 `python3 scripts/take_status.py build/reel-A build/reel-B build/reel-C3 --verify` 检查 720p 续片。S65 有阶下空隙，S68 首阶共面。不要混入旧 reel-C 或 reel-C2。换机按[运镜命令](docs/motion.md)从原工程重算。全段结束后用 print-take.sh，A 选 T05、B 选 T04、C 选 T02。
- [江南 J01–J70](docs/jiangnan.md)，[首张高清](showcase/stills/river/J56/J-stern.png)、[同机位灰模](showcase/breakdown/river/)及 [J70](docs/snapshots/J70.json) 已回读。`python3 scripts/restore.py J70`。J70 已给桥顶留白，J56 取东廊，J68 茶席保留。J69 的亮点已在 J71 通过独立雾距层消除。接续J70 路径复核、三张高清精选和两条运镜。
- [朱伞高清](showcase/stills/snow/E/C.png)和 [S100 新釉与 S80](showcase/stills/#d--引凤)高清对比已通过。检查 3 条高清运镜，再做双景展示和答辩。
