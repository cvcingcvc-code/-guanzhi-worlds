# 观止·山河 · V3.0 接续点

- 2026-12-15，P6 静帧和运镜。用户确认 S05 皇城方向，成片待验收。功能分支 codex/snow-courtyard，[草稿 #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。先读 [AGENTS.md](AGENTS.md) 和[总纲](docs/roadmap.md)。
- [10 次复盘与对照](docs/production.md)。S10 明间、S15 重檐台基、S20 宫门角楼三桥、S25 风积、S30 宫灯与河冰、S54 西城台、[S55 风雪运镜独立工程](docs/snapshots/S55.json) 均已回读。S55 为 B-gallery 最佳底本，A-rise 和 C-window、C-plaque 正在改日光和轨道。
- 经核实的 Codex Cloud 中运行 `scripts/setup-cloud.sh S30 S55`。若 build/reel-B 已存在，先看进程、帧日志和回执。仅当没有实例正在写入时用 `scripts/cloud.sh scripts/take.py checkpoints/S55.blend build/reel-B` 续渲 1280×720、24 fps、168 帧。新机器没有序列时将从头渲。[检查方法](docs/motion.md)与[恢复说明](docs/handoff.md)。
- [S54 六帧试片](evidence/motion/S54/before.mp4) 仅 0.25 秒。S55 全段在渲染，需核对 82–87 帧，完成 HD 静帧、全片编码、回看与技术验证，可靠样片后开始 P7。
