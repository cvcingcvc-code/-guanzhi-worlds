# 观止·山河 · V3.0 接续点

- 2026-12-15，P6 高清静帧与运镜。S05 皇城方向已确认，成片待验收。功能分支 codex/snow-courtyard，[草稿 #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。先读 [AGENTS.md](AGENTS.md)、[总纲](docs/roadmap.md)和[恢复说明](docs/handoff.md)。
- [16 次复盘](docs/production.md)。[A、B、C 高清图](showcase/stills/)、[明间拆解](docs/structure.md)、[八套材质及独立试样](docs/materials.md)。工程已从远端恢复，选用 [S85 中轴雁行](docs/snapshots/S85.json)、[S55 风雪西城](docs/snapshots/S55.json)、[S82 灯廊](docs/snapshots/S82.json)、[S80 引凤](docs/snapshots/S80.json)。
- 授权云端运行 `scripts/setup-cloud.sh S30 S55 S59 S68 S70 S80 S82 S85 S56P`。用 `python3 scripts/take_status.py build/axis-test build/reel-B build/reel-C3 --verify` 检查帧和文件锁。S65 阶下有空隙，S68 阶上共面。旧 build/reel-C、build/reel-C2 留作对照，成片不可混用。换机没有原始序列时按[运镜命令](docs/motion.md)重渲。
- 正在渲染 24 fps、168 帧的 A 小样和 720p 的 B、C。[A](evidence/motion/S70pilot/flock.mp4)、[B](evidence/motion/S55/after.mp4)、[C](evidence/motion/S68/lamp.mp4) 三个试片均只有 82–87 帧。[匾额](showcase/stills/snow/P/C-plaque.png)与[同机位灰模](showcase/breakdown/)已出。[首雁入画](evidence/motion/S70-entry/arrival.mp4)通过一秒选段检查，细枝待提高采样。试拍御桥朱伞。接续检查 S82 连帧、S70 全程，核验 S82 和 S80 高清静帧，调度 S85 高清静帧和连续段。首段可靠雪景样片后开始 P7。
