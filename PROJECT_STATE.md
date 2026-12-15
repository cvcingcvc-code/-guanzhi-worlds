# 观止·山河 · V3.0 接续点

- 2026-12-15，P6 取景、轨道与连续性。用户确认 S05 皇家建筑方向，成片待验收。在 codex/snow-courtyard 续作，[草稿 #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。先读 [AGENTS.md](AGENTS.md) 和[总纲](docs/roadmap.md)。
- [9 次复盘及逐轮对照](docs/production.md)。S10 明间、S15 重檐台基、S20 宫门角楼与三桥、S25 冬榆与风积、[S30](docs/snapshots/S30.json) 六方灯、河冰、铜炉均已回读。A-rise 晴雪、B-gallery 西侧风雪、C-plaque 题字和 C-window 柱廊。S45 无雾雪对照，S47 调松林，S48 [验证雪层位移](docs/motion.md)。S50 山花封板，S51 固定泥金卷纹，S52 试风蚀。
- 核实 Codex Cloud 后在根目录运行 `scripts/setup-cloud.sh S30`，再以新目录运行 `scripts/cloud.sh scripts/cinema.py build/recheck B-gallery --id S50 --test 8 --land 1 --sky Squall --width 960 --samples 10 --bounces 3 --film 168 --fps 24 --frames 84 --blur .41 --flakes 1.89 --snow-layer --save`。见[远程恢复](docs/handoff.md)。
- 下一步 S53 检查山面背风处的留雪，再做西城台轨道两端与短连续帧。出 1080p 静帧和实渲运镜，完整可靠样片后做 P7。每五轮复盘继续，无总上限。
