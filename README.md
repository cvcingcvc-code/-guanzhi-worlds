# 观止·山河 Guanzhi Worlds

可编辑的国风三维毕业创作。第一站是暮雪中一座小院的宫门，第二站是雨后江南的桥和船。

![雪落京华 S02 主机位试渲](evidence/S02/0001.png)

**当前保留 S02** · 960 × 540，Cycles 实渲。已有基线与两次同机位修改。以上是审查帧。高清主图、两个辅助视角、无飘雪检查和连续运镜仍待远程制作。江南暂存[方向配置](scenes/jiangnan/config.json)。

[下载可编辑的 S02 工程](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints/S02.blend) · [三版对比与测量](docs/review.md) · [远程接续说明](docs/handoff.md)

| [S00 基线](evidence/S00/0001.png) | [S01 积雪](evidence/S01/0001.png) | [S02 暮色](evidence/S02/0001.png) |
|---|---|---|
| ![S00](evidence/S00/0001.png) | ![S01](evidence/S01/0001.png) | ![S02](evidence/S02/0001.png) |

## 从哪里继续

- [目标与评审规则](docs/brief.md) · [最初参考](docs/references.md) · [新增原视频分析](docs/new-references.md)
- [素材、依赖与许可](docs/assets.md) · [工程校验清单](docs/checkpoints.json) · [原始工程快照](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints)
- [相机、天气与灯光配置](scenes/snow/config.json) · [分部件代码](scenes/snow/) · [生成](scripts/build.py) · [渲染](scripts/render.py) · [编码](scripts/encode.py) · [验片](scripts/check_motion.py)

屋顶用四个坡面与独立的瓦、脊、雪层生成。门扇、柱列和窗格前后错开，明暗由真实光源、绢面发光和天空共同形成。七组雪粒沿预定轨迹移动。可在 Blender 中调整各集合与相机，也可以从源码重新生成新版本。

**后续计算仅限获授权远程环境。** 本机制作已停止。启动前请读 [AGENTS.md](AGENTS.md) 和[接续说明](docs/handoff.md)。
