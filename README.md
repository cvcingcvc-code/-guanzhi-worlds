# 观止·山河 Guanzhi Worlds

《雪落京华》和《烟雨江南》是两组可编辑的国风三维毕业创作。长期目标包括 Cycles 影像、双景 Web 体验、第三方嵌入，以及可复用的开源工程和求职作品集。

**接续入口**　[项目进度与阶段验收](docs/roadmap.md) · [创作方向与用户反馈](docs/vision.md) · [执行边界](AGENTS.md) · [远程恢复](docs/handoff.md)

## 现在从哪里开始

**P1 等待核实授权远端。** 先取回原工程、重开并渲染小图，实际读图，再验证持久保存。本机只做轻量记录与交接。每轮先读进度，结束时更新。

**S02 用户未验收，保留对照。** P1 验证通过后，S03 将独立重做建筑与主画面。先用灰模检查门洞进深、屋顶和台基比例，以及从前院能否看见门后第二层空间。保留旧机位，另试有纵深的偏轴取景。新设计尚未生成。

## 历史试渲与工程

下列三张是 Main 第 1 帧的同机位对比，均为 960 × 540 的 Cycles 实渲。高清主图、两个辅助视角、结构检查和连续运镜均待验证。江南暂存[方向配置](scenes/jiangnan/config.json)。

[下载旧版 S02 对照工程](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints/S02.blend) · [实图评审与测量](docs/review.md) · [草稿 PR #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)

| [S00 基线](evidence/S00/0001.png) | [S01 积雪](evidence/S01/0001.png) | [S02 暮色 · 未验收](evidence/S02/0001.png) |
|---|---|---|
| ![S00](evidence/S00/0001.png) | ![S01](evidence/S01/0001.png) | ![S02](evidence/S02/0001.png) |

旧版屋顶由四个坡面与独立瓦、脊、雪层组成。门扇、柱列和窗格前后错开，明暗由灯光、绢面发光和天空共同形成。工程含七组雪粒的运动关键帧，实际运动尚未验片。

## 工程与记录

- [原始目标与评审规则](docs/brief.md) · [最初参考](docs/references.md) · [新增原视频分析](docs/new-references.md) · [V1.0 归档](https://github.com/cvcingcvc-code/-guanzhi-worlds/commit/e486504d25b43b9005e6241f24064b3ea333fbd6)
- [素材、依赖与许可](docs/assets.md) · [工程校验清单](docs/checkpoints.json) · [原始工程快照](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints)
- [相机、天气与灯光配置](scenes/snow/config.json) · [分部件代码](scenes/snow/) · [生成](scripts/build.py) · [渲染](scripts/render.py) · [编码](scripts/encode.py) · [验片](scripts/check_motion.py)
