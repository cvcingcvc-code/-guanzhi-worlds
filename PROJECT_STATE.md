# 观止·山河 · V3.0 接续点

- 2026-12-15，P6 高清静帧与运镜。S05 皇城方向获用户确认，成片待验收。功能分支 codex/snow-courtyard，[草稿 #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。先读 [AGENTS.md](AGENTS.md)、[总纲](docs/roadmap.md)和[恢复说明](docs/handoff.md)。
- [14 次复盘](docs/production.md)。[A、B 高清图](showcase/stills/)、[明间结构拆解](docs/structure.md)、[S75 檐角引凤](evidence/v3/S75/D-finch.png)。可编辑镜头为 [S70 中轴雁行](docs/snapshots/S70.json)、[S55 风雪西城](docs/snapshots/S55.json)、[S68 灯廊](docs/snapshots/S68.json)。工程从远端恢复，轨道与摆灯、振翼求值相同。
- 授权云端运行 `scripts/setup-cloud.sh S30 S55 S59 S68 S70`，用 `python3 scripts/take_status.py build/reel-B build/reel-C2 --verify` 检查现有帧，勿重复启动。旧 build/reel-C 留作对照，S65 存在阶下空隙，成片不可混用。换机器没有原始序列时按[运镜命令](docs/motion.md)从工程重渲。
- 正在渲染 1280×720、24 fps、168 帧的 B 和 C。[B](evidence/motion/S55/after.mp4)、[C](evidence/motion/S68/lamp.mp4) 的连帧测试均只覆盖 82–87 帧。继续核对高清 C 和匾额，测试滴水与坐兽的光线，出同机位灰模和 A 运镜，可靠样片后开始 P7。
