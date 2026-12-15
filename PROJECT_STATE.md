# 观止·山河 · V3.0 接续点

- 2026-12-15，P3 皇家建筑。用户已确认 P2 S05《万重宫阙》方向，成片未验收。无迭代上限，不等常规美术确认。见[规则](AGENTS.md)和[阶段总纲](docs/roadmap.md)。
- 基线 S05-day，功能分支 codex/snow-courtyard，[草稿 #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。已恢复并校验灰模、日景，复开日景，实渲[五张固定对照](evidence/v3/S05)。不动 main。
- 未解决的问题包括瓦口假厚度、檐下支承被遮、格扇单调、空匾和轴线画面层次。下一步 S06 先做主殿明间筒板瓦与分区积雪，再查梁枋、门柱、匾额，验证后复用。
- 在核实的 Codex Cloud 仓库根按[复开步骤](docs/handoff.md)恢复。使用 Python 3.11、bpy 4.5.17、Pillow，虚拟环境位于 .venv。用新的输出目录执行 `scripts/cloud.sh scripts/studio.py build/recheck Tile Bay Lintel D A` 可复拍基线。
