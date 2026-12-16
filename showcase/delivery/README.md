# 观止·山河 · 交付包与恢复

本页记录云端二进制包的校验和重建方式。大型副本留在工作区的 `build/delivery/`，仓库长期保存工程来源、脚本、清单与校验值。小型[三维组件包](../web/)可直接随仓库取得。全程使用已授权的 Codex Cloud 或已有远程制作机。

## 十二个可编辑场景

`guanzhi-scenes.zip` 含十二份自带材质、灯光和相机的 Blender 文件、一份中文导览、工程和相机清单以及 SHA256SUMS。见[文件名与镜头对应表](../editable/)。归档 888,502,619 字节，展开共 2,398,886,035 字节。[本次压缩包与逐文件摘要](scenes.json)可供对照。工程内不自动执行外部文件。

```text
86cd29555d3f8b698f4cea9fa947330d8a60467bc5fac8d530ee926d733ad939  guanzhi-scenes.zip
```

解压后，在 `guanzhi-scenes/` 内运行 `sha256sum -c SHA256SUMS`。已验证 15 项摘要并在解压副本中重放全部工程，11 处原始静帧与六条运镜的 1,008 个时间点通过。回执与[归档前的结果](../editable/poses.json)逐字节一致。此步骤检查静帧档案、场景、相机及其参数，无需重渲整片。Blender 在退出时报告两个未释放的小块，合计 0.000015 MB，退出码为 0。详见[恢复记录](../../docs/handoff.md)。

需要从 Git 的原始快照重新制包时，从功能分支根目录运行以下命令。保留原件，用新目录输出。

```bash
scripts/setup-cloud.sh
scripts/cloud.sh scripts/edition.py build/edition
python3 scripts/deliver.py scenes build/exports build/extracted --edition build/edition
(cd build/extracted/guanzhi-scenes && sha256sum -c SHA256SUMS)
scripts/cloud.sh scripts/edition.py build/extracted/guanzhi-scenes --verify-to build/extracted/verified.json
cmp showcase/editable/poses.json build/extracted/verified.json
```

已有压缩包可在上面的第三行末尾加入 `--check`，把第二个目录参数换为新的解压目录。制包器用固定的文件顺序和日期，逐项比较展开后的内容。换压缩库时优先核对文件本身。每个场景的 SHA-256 必须与原始凭据一致，生成档案时也会核对源项目与已验证的姿态记录。

## 供剪辑的帧序列

在制作机保留两组独立的 ZIP。每个镜头从 0001 开始，1280 × 720，24 帧每秒，168 帧。图像是显示变换后的 RGB PNG，保留各镜头的摄影机轨迹、曝光、种子和采样等逐帧记录。没有再从 H.264 解码取帧。每一帧的摘要都与实际用于调色和印片的源记录对应。原始序列只在云工作区制包，Git 里保存摄像机、调色参数、影片和小型回执。

[制包工具](../../scripts/sequences.py)要求对应三条片和源帧均已完成。为避免把占位片混入成品，生成前同时检查 168 个不同输入帧、工程签名、相机、调色程序版本以及已归档的原片与调色记录。解压后逐文件回读，再用解压的每镜第 84 帧和必要的相邻帧重新计算，核对调色 PNG 和参数。内附的脚本依赖项目云端的 Python 环境。

以[首条完整东廊](../films/J56/)先验过上述流程。试包 177 个文件，208,984,038 字节，解压后 SHA256SUMS 中的 176 项均匹配。重制[第 84 帧的摘要](early-sequence.json)与旧版 R02 原输出一致。此处仅为制包测试，不将 J56 编入最终合辑。

## 云端放映

同一个作品包集成[中文答辩与求职放映](../../docs/screen.md)和[展页](../../docs/exhibition.md)。在授权云端解压后，进入 `guanzhi-portfolio/`，运行 `python3 serve.py`，在同一环境用浏览器访问输出的 `/screen/` 或 `/exhibition/` 地址。服务只绑定环回地址，保留原目录结构以供影片、模型和提纲互相引用。用完按 Ctrl+C。完整答辩 18 页，五分钟选页 11 页，求职作品集 14 页。不使用服务也可分别打开随附的 PDF、PPTX 与 MP4。

## 雪落京华 · 504 张原图

云端文件 `guanzhi-snow.zip` 共 691,719,784 字节，含 [逐文件校验表](snow.json)对应的 523 项。解压后核对 SHA256SUMS 的 522 项，再从三个镜头各自的原始序列[重做第 84 帧](snow-proof.json)，与成片时留存的调色 PNG 和参数一致。以下复验命令需要保留原始输入，解压目录使用新名称。

~~~text
c75167c67fc13bf908a624e233aaa4e09959c46eae70f46d3d2ad60932fcf078  guanzhi-snow.zip
~~~

~~~bash
scripts/cloud.sh scripts/sequences.py snow build/delivery build/verify-snow build/reel-{A,B,C3} --check
(cd build/verify-snow/guanzhi-snow && sha256sum --check --quiet SHA256SUMS)
~~~

## 烟雨江南 · 504 张原图

云端文件 `guanzhi-river.zip` 共 587,265,820 字节，含 [逐文件校验表](river.json)对应的 525 项。解压后核对 SHA256SUMS 的 524 项，再从三个镜头各自的原始序列[重做第 84 帧](river-proof.json)，与成片时留存的调色 PNG 和参数一致。以下复验命令需要保留原始输入，解压目录使用新名称。

~~~text
91418ddd018ae1d90aacc40a9b6f07717f0efec15081061e1b8361a28a72f2f3  guanzhi-river.zip
~~~

~~~bash
scripts/cloud.sh scripts/sequences.py river build/delivery build/verify-river build/reel-{J90R,J134,J133} --check
(cd build/verify-river/guanzhi-river && sha256sum --check --quiet SHA256SUMS)
~~~

## 核对仓库中的画面和两部成片

不需要 Blender、原图序列或未提交的制作目录。直接运行 `python3 scripts/check_show.py`，需要 FFprobe。用[六镜和两部成片清单](masters.json)复核工程对应的十一张高清图、六份轨迹、六个原色与六个调色版本、45 秒合辑和 24 秒制作拆解。

逐条匹配工程签名、原始直接输出、印片来源、相机姿态、帧号和相邻采样。对每个运动文件读取解码时间戳，核实每秒 24 帧。对两部成片另核切点与关键帧、声道数和时长。合辑使用 48 kHz 的立体声，制作拆解无声。完整数值重建用于核实数据，视觉评审请看[京华](../../docs/motion.md)和[江南](../../docs/motion-river.md)的连续画面和边界案例。

在系统 Python 3.12.14 初次复查时，C 镜的轨道累计长度为 4.037020083761309 米，制作环境 3.11.18 为 4.037020083761308 米，其他相机字段一致。原因是 [3.12 的浮点求和](https://docs.python.org/3/library/functions.html#sum)改用了更高精度算法。为逐项复查原回执，将累计顺序、四元数点积和耗时求和明确为制作时的顺序。原始回执未重写，比对未加宽容差。两个解释器复核的清单相同。
