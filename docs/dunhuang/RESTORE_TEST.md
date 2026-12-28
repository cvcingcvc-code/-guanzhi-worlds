# 归池月灯重建与七镜核对

2026-12-28 在授权云端的 `codex/millennium-dunhuang` 分支，从提交 `1be5b2b8f54bdc95c75466dc4a3778b4d2a07deb` 的出片入口独立重建画中 N04。只拍第 61 帧。与[原图](../../evidence/dunhuang/within/N04/dusk-0061.png)对照，704 × 396 个像素逐一相同。重开两个工程后，几何、相机、材料动画、物体运动与形态键的核对项相同。[数据证据](../../evidence/dunhuang/restore/N04.json)含文件摘要、逐项计数、检查过的时刻与第 61 帧机位。

## 无渲染入口

在仓库根目录用[锁定环境](../../scenes/dunhuang/requirements.txt)运行。若只想确认七个归档文件与已有工程回执一致，用第一条。它只读取字节与 JSON，无需启动 Blender。第二条适合需要重开全部工程的情况。两者都不建模、不拍图、不重写工程或归档回执。

```sh
nice -n 11 /workspace/dh-env/bin/python scripts/dunhuang_restore.py catalogue
nice -n 11 /workspace/dh-env/bin/python scripts/dunhuang_audit.py river bloom pond procession revel flight dusk
```

本轮执行第一条，并单独重开夜灯的原件与重建件。其余六镜只核文件、既有回执及入口。七件共 165,400,088 字节，逐件 SHA-256、字节数、镜名与 24 fps 帧区间符合[工程记录](../../evidence/dunhuang/projects/)。下表顺接位置以第一帧为 1，未含转场裁切。

| 工程与版本 | 本镜帧数 | 顺接位置 | 归档回执 | 首次入库 |
|---|---:|---:|---|---|
| [R11 山水与白鹿](../../showcase/dunhuang/projects/river.blend) | 216 | 1–216 | [river](../../evidence/dunhuang/projects/river.json) | `6e29235` |
| [B05 双鸳莲开](../../showcase/dunhuang/projects/bloom.blend) | 144 | 217–360 | [bloom](../../evidence/dunhuang/projects/bloom.json) | `9b4f1ef` |
| [M10 池台飞鹤](../../showcase/dunhuang/projects/pond.blend) | 216 | 361–576 | [pond](../../evidence/dunhuang/projects/pond.json) | `1be5b2b` |
| [P05 桥上供花](../../showcase/dunhuang/projects/procession.blend) | 168 | 577–744 | [procession](../../evidence/dunhuang/projects/procession.json) | `9ddcd89` |
| [T05 反弹琵琶](../../showcase/dunhuang/projects/revel.blend) | 288 | 745–1,032 | [revel](../../evidence/dunhuang/projects/revel.json) | `9ddcd89` |
| [F19 一梦飞天](../../showcase/dunhuang/projects/flight.blend) | 288 | 1,033–1,320 | [flight](../../evidence/dunhuang/projects/flight.json) | `b1f9d25` |
| [N04 归池月灯](../../showcase/dunhuang/projects/dusk.blend) | 168 | 1,321–1,488 | [dusk](../../evidence/dunhuang/projects/dusk.json) | `1be5b2b` |

在这次基线中，[制作状态](PROJECT_STATE.md)列齐七镜，[工程目录](../../showcase/dunhuang/projects/README.md)的核验示例只覆盖其中 R11、B05、F19。画外沙丘研究也用过 N04，文件名为 `night.blend`。画中月灯用 `dusk.blend`。如要从各镜当时的源码继续制作，按表中版本和[拍摄参数](RENDER_QUEUE.md)定位，留意不同时期的共享组景差异。本轮未为另外六件重建源码场景。

## 单张重新制作

本次重建前，已核对出片脚本、场景模块与校验入口相对上述提交无改动。[当日快照](../../evidence/dunhuang/within/sources-water.json)中 N04 所列 14 个组景模块的 SHA-256 与工作树逐件相同。快照的 `base_at_copy` 记录当时复制源码前的仓库状态。夜灯逻辑见[组景与灯焰](../../scenes/dunhuang/within/evening.py)，拍摄入口为 [dunhuang.py](../../scripts/dunhuang.py)。

下面第一条是本次唯一拍图命令。仅在需要再做一次独立试验时使用空目录。原目录已有结果时只需第二条。另做试验可把两处 `N04` 同步换成未占用的 `N04a`。

```sh
OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1 nice -n 11 /workspace/dh-env/bin/python scripts/dunhuang.py dusk build/dunhuang/restore/N04 --save --width 704 --samples 4 --bounces 1 --threads 1 --frames 61
nice -n 11 /workspace/dh-env/bin/python scripts/dunhuang_restore.py N04
```

[检查器](../../scripts/dunhuang_restore.py)限定云端仓库和两个固定试验目录。用官方入口的 `reopen` 禁止加载工程界面及内嵌脚本，读原件和重建件，最后把对照写入试验目录的 `verification.json`。归档里只留对照数据，工程与 PNG 工作副本保留在云端生产目录。

## 验证结果

以 Python 3.11、Blender 4.5.17 LTS 构建 `2f5ec98689b8` 和单线程 Cycles CPU 试拍，4 样、1 反弹、种子 407、Standard 显色、曝光 0，关闭降噪。准备耗时约 50.08 秒，拍图 34.088 秒，进程峰值 734.9 MiB。当时有其他任务并行。Blender 报告扩展缓存目录只读，未影响工程保存、重开或图像核对。

* 原件存于第 1 帧，镜头焦距约 55.7 毫米，重建件存于第 61 帧，约 61.4 毫米。分别以各自保存帧核对原始回执，再统一到第 61 帧比较。两个 `.blend` 和两份 PNG 的文件摘要各异。解码后的 RGB SHA-256 同为 `e71ca2f42d3633473e35444bb0c6a31a755ebee5a816efba6d2937242c8d62c4`，最大通道误差和变化像素数均为 0。
* 两套工程都有 202 个物体、172 个网格、793,852 个顶点、645,211 个面、65 个使用中的材质、8 组共 24 块形态键。顶点、边与面环索引、面材质槽及形态键坐标的摘要相同。外链文件、链接库和自动运行文本均为 0。打开前后各自工程的 SHA-256 未变。
* 初版检查器误以为每个动作都只有一个槽，读取原件时被校验拦下。改为遍历所有层、片段与通道包，按实际绑定槽归属核对。98 个动作共有 100 个通道包，合计 549 条曲线、19,041 个关键点。对比涵盖通道路径、分量、外推、关键值、左右柄和插值方式。

| 动画来源 | 通道包 | 曲线 | 关键点 |
|---|---:|---:|---:|
| 摄影机位姿、焦距和对焦 | 2 | 8 | 608 |
| 物体位姿和缩放 | 81 | 513 | 17,133 |
| 水面、灯焰等形态键 | 8 | 16 | 1,024 |
| 水光和八种矿彩的材质节点 | 9 | 12 | 276 |

另外对[原拍回执](../../evidence/dunhuang/within/N04/frames.jsonl)中第 1、26、46、57、61、76、83、106、118、132、148、168 帧逐次求值。两份工程的摄影机位置、欧拉角、焦距和对焦距离逐项吻合回执。所有物体的世界矩阵、带动画材质的数值输入，以及 8 件带形态键网格的求值顶点在这 12 个时刻也相同。

检查覆盖一张实际重拍、关键曲线及上述时刻的场景求值。其余 167 帧没有重拍，未做每个节点属性的穷举比较，也未据此推断其他机器的渲染逐像素相同。
