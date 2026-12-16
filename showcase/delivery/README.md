# 观止·山河 · 交付包与恢复

本页记录云端二进制包的校验和重建方式。大型副本留在工作区的 `build/delivery/`，仓库长期保存工程来源、脚本、清单与校验值。小型[三维组件包](../web/)可直接随仓库取得。全程使用已授权的 Codex Cloud 或已有远程制作机。

## 作品包 · 展示与答辩

先取 `guanzhi-portfolio.zip`。含合辑、制作拆解、六个独立镜头、十一张高清图、双景网站、答辩放映、两套演示文稿与两张 A2 展板。另含剪辑、立体声母带、明间内外、乌篷船、展板用 J149P 和两套网页组件。拍摄用工程另见下节。仅展示作品无需取回原图序列。

|云端文件|字节|包内文件数|用途|
|---|---:|---:|---|
|[guanzhi-portfolio.zip](portfolio.json)|408,198,067|194|展览、求职、答辩与重新剪辑|
|[guanzhi-scenes.zip](scenes.json)|888,502,619|16|恢复十二份 Blender 拍摄工程|
|[guanzhi-snow.zip](snow.json)|691,719,784|523|京华三镜原始 PNG 与印片参数|
|[guanzhi-river.zip](river.json)|587,265,820|525|江南三镜原始 PNG 与印片参数|

表中链接为对应的校验清单。作品包展开为 522,682,513 字节。先看[放映方法](#云端放映)。[四包回执](../../evidence/delivery/release/archives.txt)记录逐项读取后的结果，共 1,258 项，含各包内部校验表。二进制原图包保存在本次云工作区。其他检出可用工程和逐帧参数重渲，无法仅凭已压缩影片还原原始 PNG。

```text
740821a4580aca2ea927bbb403ce494532f2b5433db51540bf871006e1cd184b  guanzhi-portfolio.zip
```

### 按需重建与复核

在授权云端完整检出 `main` 后运行。先按[环境说明](../../docs/handoff.md#从新环境取回放映和剪辑)准备 Node.js 22 或更新版、npm、Git、zstd、FFprobe、系统 Python 3.12、Pillow 和 PyMuPDF。需能读取存档分支。用空闲的新路径，保留原件。

```bash
python3 scripts/check_show.py
scripts/reissue.sh build/portfolio-copy
cmp showcase/delivery/portfolio.json build/portfolio-copy/readback/receipt.json
(cd build/portfolio-copy/readback/guanzhi-portfolio && sha256sum --check --quiet SHA256SUMS)
```

也可将第二步分为同一路径下的 `--prepare` 和 `--pack`。本轮在独立目录按这两个阶段重建，使用受版本控制的输入、锁文件和独立 Git 对象库。归档内外的 SHA-256、文件清单及 ZIP 本身均与原包逐字节相同。单独校验现有四包时，运行 `python3 scripts/delivery_check.py --complete build/delivery/guanzhi-*.zip`。一份可单独校验，去掉 `--complete` 并指定文件。

### 解压后复演

- [复核摘要](../../evidence/delivery/release/verification.json)保留独立重建和移位剪辑的对照。换到解压目录后，Blender 四轨工程的 33 个取样画面、48 kHz 双声道、时间线图与原检查一致。[从两份原图包完整复剪](../../docs/edit.md#从两份原图包复剪成片)另逐帧核过 1,008 张调色 PNG。45 秒 MP4、逐帧对照和缩略图均与交付版相同。
- [放映页](../../evidence/delivery/release/screen-check.json)在 Chromium 156 的八种窗口运行，桌面核对 34 次页面解码和十个片源，另外七个触屏模拟窗口各核对两页和合辑。无外部请求或页面错误。与[打包前](../../evidence/screen/release/screen-check.json)相比，七张视频控件截图的哈希有变化，定点播放时间与片源一致。412 × 605 的提纲截图差异仅在按钮矩形内，左上 (60, 552)，右下 (110, 596)。[打包前](../../evidence/delivery/release/notes-before.png) · [解压后](../../evidence/delivery/release/notes-after.png) · [合辑定位画面](../../evidence/delivery/release/desk-movie.png)
- [小屏翻页](../../evidence/delivery/release/notes.json)用模拟触摸从第 13 页的[影片提示](../../evidence/delivery/release/low-cue.png)读到第 14 页的[三维提示](../../evidence/delivery/release/thin-demo.png)，再返回。测试 412 × 605、568 × 320、320 × 700，提纲需要时能独立滚动，翻页后回到开头。独立重建包与原包的六张提示截图和检查记录完全相同。
- [展页](../../evidence/delivery/release/site.json)四种窗口各播放七个片源，拆解片的[24 次章节定位](../../evidence/delivery/release/chapters.json)均匹配 FFmpeg 解码的对应章节。[三维现场](../../evidence/delivery/release/desk-viewer.png)与[明间、船体的独立入口](../../evidence/delivery/release/routes.json)均已从解压目录查验。用的是云端浏览器，手机性能仍须实机复核。

以下命令依赖仓库的网页测试依赖与云端 Chromium。服务仅绑定环回地址。每次复核换用新的输出目录。

```bash
root=build/portfolio-copy/readback/guanzhi-portfolio
out=build/review-copy
node web/tests/screen.mjs "$root" "$out/screen"
node web/tests/notes.mjs "$root" "$out/notes"
node web/tests/site.mjs "$out/site" --directory="$root/exhibition"
node web/tests/process.mjs "$out/chapters" "$root/exhibition"
node web/tests/parts-links.mjs "$root/exhibition" "$out/routes"
scripts/cloud.sh scripts/cut_project.py "$root" "$out/editor" --check
cmp "$out/editor/edit.json" showcase/films/edit/edit.json
cmp "$out/editor/timeline.jpg" showcase/films/edit/timeline.jpg
```

## 十二个可编辑场景

`guanzhi-scenes.zip` 含十二份自带材质、灯光和相机的 Blender 文件、一份中文导览、工程和相机清单以及 SHA256SUMS。见[文件名与镜头对应表](../editable/)。归档 888,502,619 字节，展开共 2,398,886,035 字节。[本次压缩包与逐文件摘要](scenes.json)可供对照。工程内不自动执行外部文件。

```text
86cd29555d3f8b698f4cea9fa947330d8a60467bc5fac8d530ee926d733ad939  guanzhi-scenes.zip
```

解压后，在 `guanzhi-scenes/` 内运行 `sha256sum -c SHA256SUMS`。已验证 15 项摘要并在解压副本中重放全部工程，11 处原始静帧与六条运镜的 1,008 个时间点通过。回执与[归档前的结果](../editable/poses.json)逐字节一致。此步骤检查静帧档案、场景、相机及其参数，无需重渲整片。Blender 在退出时报告两个未释放的小块，合计 0.000015 MB，退出码为 0。详见[恢复记录](../../docs/handoff.md)。

需要从 Git 的原始快照重新制包时，从仓库根目录运行以下命令。保留原件，用新目录输出。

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
