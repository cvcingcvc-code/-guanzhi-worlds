# 运动检查方法

- 在生成器中以米为单位设置真实摄影机和观察点的行程，固定实体焦距，插入位置、朝向及对焦距离的 Bézier 关键帧。运镜是在每一帧的三维场景中重采样。保存完整轨道、帧率、色彩管理、曝光与快门。检查起、中、止姿态及前景与后景各自的视差。
- 通过 Blender 场景求值逐帧检查相机中心的轨迹，按间隔对四角、四边和中心采样射线，另查相邻相机位置之间的运动线段。记录可见最近交点、轨迹长度、速度、角速度、焦距和曝光。射线只是采样，不能代替连续画面检查。
- 风雪按空间层分配真实的六顶点小颗粒。由完整轨迹的视锥反向扫过风场生成一次，固定种子。按层保存风速、相位和动画曲线。独立透明 Cycles 场景共用相机。深度来自覆盖率加权的 View Distance，除以透明度后与主场景 Z 比较。单层内的距离是平均值，遮挡轮廓、亚像素粒子和离焦边缘需要看图。
- 编码前核对原帧和日志一一对应、尺寸、帧号、样本和哈希，FFmpeg 逐帧编码，ffprobe 验证时长和实际帧数，完整解码再查相邻绝对差和亮度突变。按变化峰值、起中止时间码及相邻帧查看画面，区分天气、遮挡、反光、去噪和曝光问题。指标不作视觉质量打分。

### 云端工具

除渲染依赖外使用 FFmpeg 7.1.5、ffprobe 和 Python OpenCV 4.11.0.86（Python 包装 MIT、OpenCV 库 Apache 2.0，随包 LICENSE.txt 与 LICENSE-3RD-PARTY.txt）。只使用当前实例已有系统编码器和项目虚拟环境分析帧。不分发这些二进制，也不借助算法补帧。DIS 光流将相邻两帧的亮度临时对齐到中间帧，仅计算残差，原片保持不变；雨雪、运动遮挡、反光和细格都可能带来高值，需要回看原图。

### S48 多场景的取值陷阱

在主场景调用 `fx.frame_set(84)` 后直接读另一个场景的 `object.location`，第 1 组会一直得到 z=0。查看对应动画曲线与临时切入该场景依赖图的求值位置，第 84 帧为 −2.57665 m，第 168 帧为 −5.18333 m。现在在 `temp_override` 中取该图的世界变换并核对两台共享相机的位置，逐帧检查每层下降。保留 S48 原始 frames.jsonl 的错误 wind 字段以备查错，不用其风场日志合片。修正后同一份工程第 84 帧重新渲染，PNG 元数据不同，[解码 RGB 逐像素相同](../evidence/v3/S48/replay-check.json)。另保留[三帧透明雪层及覆盖测量](../evidence/v3/S48/wind/report.json)。

### 渲染、恢复与审查命令

对带轨道的工程，以未占用的输出目录运行下面操作。只要项目 SHA-256、渲染规格与现有帧回执一致，中断后可以重复 take 命令。已有日志与 PNG 会先逐一核对。未完成回执的孤立图像保留在 receipts。带 `--include build/试拍目录` 的首次运行将从同一工程、同一规格的试拍拷贝已验证帧。不要从不同文件打包方式的工程中混取。已恢复的增量工程与原压缩工程的文件哈希不同，选定一份后完整跑完。片段目录只提交 MP4、日志和抽查证据，不上传全序列。

```bash
scripts/cloud.sh scripts/motionqa.py checkpoints/镜头.blend build/轨迹.json
scripts/cloud.sh scripts/take.py checkpoints/镜头.blend build/序列 --frames 1:6,84,168
scripts/cloud.sh scripts/take.py checkpoints/镜头.blend build/序列
scripts/cloud.sh scripts/master.py build/序列 build/片段 sample 168
scripts/cloud.sh scripts/flow.py build/片段/sample.mp4 build/片段/flow.json
```

有独立雪层时另可运行 `scripts/cloud.sh scripts/snowcheck.py checkpoints/镜头.blend build/雪层 --frames 83:85`。透明 PNG 用 Alpha 通道检查前后粒子的相对变化。主画面仍以合成器遮挡后的最终实帧为准。

### 逐帧核对和短段试编码

在 720p 最快横移附近选择 82–87 帧，以原工程帧号编码。下列命令用独立输出目录。抽段的影片内部从帧 1 开始计数，查回源图时加 81。完整段的影片从工程第 1 帧开始，两者帧号相同。不要把短段当成完整 7 秒样片。

```bash
scripts/cloud.sh scripts/take.py checkpoints/S54.blend build/probe-b --width 1280 --samples 12 --frames 82:87
scripts/cloud.sh scripts/motionqa.py checkpoints/S54.blend build/probe-rig.json
scripts/cloud.sh scripts/master.py build/probe-b build/probe-cut b-probe 6 --first 82 --trajectory build/probe-rig.json
scripts/cloud.sh scripts/verify_take.py build/probe-cut b-probe.mp4 build/probe-rig.json --out build/probe-cut/check.json
scripts/cloud.sh scripts/flow.py build/probe-cut/b-probe.mp4 build/probe-cut/flow.json
```

master.py 要求 PNG 与全部帧记录逐项匹配，限定时基、相机、焦距、曝光、样本量和雪层数，检查每层持续下落，随后对实编文件解码。verify_take.py 再次核对成片大小和哈希，将保存的 Euler 角转换成单位四元数，与在 Blender 独立求值的轨道逐帧比较，并检查镜头位置、对焦、逐帧时间戳和速度。ffprobe 读取原始时间戳整数和分数时基，逐帧以有理数核对采样间距。flow.json 中坐标为去掉四周各 8 像素后 16×9 分块中从 0 开始的块索引。这里只做定位，动感与细节稳定性还要看连续画面。

[西城台 S55 完整压缩工程](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/3f5844435525c0d9d902b418de2e521a798f7a94/evidence/v3/S55.blend) · [清单](snapshots/S55.json) · [轨道](../evidence/v3/S55/trajectory.json) · [S54 高速段](../evidence/motion/S54/before.mp4)。使用 `python3 scripts/restore.py S55` 即可得到独立可编辑文件。87,584,240 字节，GitHub 报超过建议的 50 MiB，已独立拉取并按 SHA-256 核验。仅对选定的成片底本使用完整快照。

需从正在写入的序列中提取已完成的序列时，`scripts/cloud.sh scripts/pick.py build/reel-B build/S55-trim 82 83 84 85 86 87` 只读已完成的回执，核对文件哈希，拷贝至独立目录，原序列继续渲染。若任何一帧未完成，等待对应帧后再执行。

### S54 → S55 · 西城台横移片段

按同一帧号、曝光、摄影机、雪阵、采样与编码参数，比较[关闭雪层边缘平滑](../evidence/motion/S54/before.mp4) 和[开启平滑](../evidence/motion/S55/after.mp4)。两段均 1280×720，原帧 82–87，即 3.375–3.625 秒区间，6 帧，共 0.25 秒。逐帧看了全幅、左侧主殿的檐枋、阶前树梢和下方山花四个区域。82→85 帧里阶前及左檐各一片近雪向左下移动，原版像亮点断续排成的短棒，新版边缘柔和，金色脊饰和檐边未同步失焦。风雪更通透，同时细小雪粒的亮度有所损失。

两个 MP4 全部解码，时间戳精确对应 24 fps，未发现重复帧。S55 最大相邻全幅平均亮度变化约 0.155 / 255，S54 约 0.153。两者的光流残差最大分块在影片帧 3 即源帧 84 的第 (2,5) 块，回看该处有深色松梢和雪点交叠。分块均值峰值在 S55 略升，目标是改善亮点形态，不能据此宣称处理掉所有闪烁。核对 [S54 原始记录](../evidence/motion/S54/) 和 [S55 原始记录](../evidence/motion/S55/)。此项仅说明抽片段的表现，未覆盖入画和出画。

### 从远端镜头继续

在授权云端检查进程、路径和帧收据。已有写入者时保持原进程，勿删除锁。渲染进程独占每个输出目录，遇到未完成的 PNG 会在 receipts 中另存。相同的图像、采样、镜头和工程摘要才会续用。独立拉取的 S55 是原压缩文件，S59 和 S65 是增量恢复出的未压缩文件。后两者必须对实际使用的工程运行 motionqa.py，新清单的 SHA-256 与拍摄用文件一致。

```bash
scripts/setup-cloud.sh S30 S55 S59 S65
scripts/cloud.sh scripts/take.py checkpoints/S55.blend build/reel-B --frames 82:87,1:81,88:168
scripts/cloud.sh scripts/motionqa.py checkpoints/S65.blend build/porch-rig.json
# S65 仅供回看，成片改用文末 S68。
```

上例先生成运镜最快附近的六帧供回看，再补齐全段。写入顺序不影响编码，完整交付需要 1–168 的全部记录。S55 的独立轨迹亦保存在 [S55](../evidence/v3/S55/trajectory.json)。S65 三维廊下灯具的支点、实光与灯穗见[轨迹和包络](../evidence/v3/S65/)。检查代码保留了静置近灯和炉座的投影近似，相机路径射线与灯具跟随对照相互独立。

已独立读取恢复出的 276,601,003 字节 S65 原始文件，除文件摘要外，[恢复后检查](../evidence/v3/S65/restored-rig.json)和[保存时的检查](../evidence/v3/S65/trajectory.json)逐字段相等。C 实片使用恢复后的文件，后续验证对照 restored-rig.json。

### 廊下的高分辨率复查

第 82 帧右下露出的暗口在低分辨率试拍里不明显。S65 的已验证 82、83 帧留在云端，本轮仓库留[首次 720p 帧](../evidence/v3/S65/first-pass/C-lantern-0082.png)。修订后用 [S68](snapshots/S68.json) 接替此镜头。原目录留作审查，不再向 build/reel-C 续写。复拍沿用相机、曝光、样本和光源摆动。同一处[局部变化](../evidence/v3/S68/region.json)和[封口实拍](../evidence/v3/S68/C-lantern-0082.png)可复核。

```bash
python3 scripts/restore.py S68
scripts/cloud.sh scripts/motionqa.py checkpoints/S68.blend build/verified-porch.json
scripts/cloud.sh scripts/stairqa.py checkpoints/S68.blend build/facing.json
scripts/cloud.sh scripts/compare_region.py evidence/v3/S65/first-pass evidence/v3/S68 1064 616 1280 720 82
scripts/cloud.sh scripts/take.py checkpoints/S68.blend build/reel-C2 --include evidence/v3/S68 --frames 82:87,1:81,88:168
```

独立恢复的未压缩文件与 S68 试拍使用的压缩文件具有不同的 SHA-256。take.py 仅在同名快照已通过独立回读、压缩和解压摘要分别对应源图与当前工程时接受此种复用，图像本身和镜头设置仍需通过检查。必要时在本轮新启动的渲染目录创建空的 finish-current 文件，当前帧验证写完后自行退出。需要续写时移走标记文件，重复相同命令。此功能未加入旧版正在运行的 S55 进程。

### 中轴雁行

[S70](snapshots/S70.json) 的正常起收保留无雁画面。第 46–153 帧可见至少一个身体中心，进出画的翼尖可能早于或晚于这个区间。近处没有重叠到主殿正脊的需求，需看实片复核。恢复后的[相机与采样射线](../evidence/v3/S70/restored-rig.json)、[左右翼形系数和机位投影](../evidence/v3/S70/restored-flock.json)除输入摘要外与保存时逐项一致。

```bash
python3 scripts/restore.py S70
scripts/cloud.sh scripts/motionqa.py checkpoints/S70.blend build/axis-rig.json
scripts/cloud.sh scripts/flock.py checkpoints/S70.blend build/axis-rig.json build/geese.json
```

### 灯廊 · 第 82–87 帧

用回读的 S68 和原始第 82 帧续拍，[灯与台阶六帧](../evidence/motion/S68/lamp.mp4)为 1280×720，24 fps，0.25 秒，仅作连帧对照。[解码](../evidence/motion/S68/decode.json)无重复，逐帧平均亮度最大变化 0.1403 / 255，亮度差绝对值超过 45 的最大面积约 0.163%。[时间戳与机位核对](../evidence/motion/S68/check.json)逐帧精确对齐，位置偏差 0 m，角度偏差不超过 0.000008°。[光流](../evidence/motion/S68/flow.json)局部峰值在原片第 86 帧的宫灯，逐张查看 205×228 灯穗和 270×147 右下角。灯缘有轻微高光变化，穗子随灯身摆动。阶石侧面持续承托，未见原来的贯通空缝。仍需看两端与整个转场。

`python3 scripts/take_status.py build/reel-B build/reel-C2 --verify` 只读核验已提交的原始帧、帧记录、命名、摘要及文件锁。重新启动前先确认 active 为 false，缺口按 missing 为准。换机时只有汇编成片、已提交试拍和工程能恢复，未上传的原始帧需重拍。

### 局部连续核验

用解码后的帧原尺寸裁取，按从左到右、从上到下排列。小格之间留两像素分隔。横移和物体运动同时发生，B 取画面中固定矩形，C 跟随灯顶下方 1.14 m 的投影点，裁切会抵消部分镜头位移。各图旁同名 JSON 记录每格源帧号、范围和视频摘要。光流残差还能包含遮挡、运动模糊、降噪和风雪，不能只按数值判断闪烁。

![B 第 82–87 帧松枝与背景](../evidence/motion/reviews/Bstrip.png)
![C 第 82–87 帧灯穗](../evidence/motion/reviews/Cstrip.png)

```bash
scripts/cloud.sh scripts/aisle.py build/verified-porch.json build/lamp-centre.json
scripts/cloud.sh scripts/review_track.py evidence/motion/S68 lamp.mp4 build/lamp-strip.png lamp 82 87 --columns 3 --size 168 202 --track build/lamp-centre.json
scripts/cloud.sh scripts/review_track.py evidence/motion/S55 after.mp4 build/spruce-strip.png hotspot 82 87 --columns 3 --size 152 92
```

### 中轴雁行 · 小样基线

为控制重拍成本，先做 768×432、5 样、2 次反弹的整段运动检查，优先从中间有飞雁的六帧开始。与拟用高清片共用同一 S70、24 fps、0.41 帧快门、三维轨道、相机焦距和机内曝光。此处是 82–87 帧的[四分之一秒片段](../evidence/motion/S70pilot/flock.mp4)，[六帧渲染回执](../evidence/motion/S70pilot/frames.jsonl)、[解码](../evidence/motion/S70pilot/decode.json)、[运动核验](../evidence/motion/S70pilot/check.json)。逐帧时间戳精确、无重复，位置无差、转角差小于 0.000007°，相邻平均亮度最大变化 0.112 / 255。

| 跟随第一只雁的身体中心 | 固定局部的运动残差峰值 |
|---|---|
| ![](../evidence/motion/S70pilot/wing.png) | ![](../evidence/motion/S70pilot/tile.png) |

翼尖有上扬、收起和向下伸展，低采样下身体附近轮廓不够连续。在第 85 帧右侧一小块深色树枝和白地的边界，光流补偿后相邻残差局部均值最高约 6.43 / 255。门檐宽面稳定，细枝仍有轻微抖动，留作后续同段比较。无插帧。

```bash
scripts/cloud.sh scripts/take.py checkpoints/S70.blend build/axis-test --width 768 --samples 5 --bounces 2 --frames 82:87,1:81,88:168
scripts/cloud.sh scripts/pick.py build/axis-test build/trim-A 82 83 84 85 86 87
scripts/cloud.sh scripts/master.py build/trim-A build/axis-trim flock 6 --first 82 --trajectory build/axis-rig.json
scripts/cloud.sh scripts/verify_take.py build/axis-trim flock.mp4 build/axis-rig.json --out build/axis-trim/check.json
scripts/cloud.sh scripts/flow.py build/axis-trim/flock.mp4 build/axis-trim/flow.json
scripts/cloud.sh scripts/review_track.py build/axis-trim flock.mp4 build/wing.png wing 82 87 --columns 3 --size 84 56 --track build/geese.json
```

### 灯廊复拍

在 S68 的 960 像素中灰和 1920 像素静帧都看到同一处黑斑。[查明首级与雪面共面](production.md)后采用 [S82 工程](snapshots/S82.json)，先验证第 84 帧并复查原始几何，再重算 168 帧。S68 已渲的 16 帧留作同参数对照。S82 从证据分支还原为解压工程，[重开轨迹与灯摆](../evidence/v3/S82/restored-trajectory.json)和[台阶](../evidence/v3/S82/restored-joints.json)同压缩版逐字段相等，只有工程文件的 SHA-256 因打包不同而改变。为打包方式一致，新机器可以从还原后的工程直接开始。

```bash
python3 scripts/restore.py S82
scripts/cloud.sh scripts/motionqa.py checkpoints/S82.blend build/porch82.json
scripts/cloud.sh scripts/stairqa.py checkpoints/S82.blend build/steps82.json
scripts/cloud.sh scripts/take.py checkpoints/S82.blend build/reel-C3 --frames 82:87,1:81,88:168
```

### 入画与取样

[中轴小样原第 27–50 帧](../evidence/motion/S70-entry/arrival.mp4)共 24 张。先用一秒素材验证时间码、入画和细枝的局部稳定性。播放器从 0 开始，第 47 帧对应片段时间 0.833 秒，整片时间约 1.917 秒。解码后这一对的平均亮度跳动最大（0.192 / 255），无重复帧。第 43 帧的局部光流残差最高（5.57 / 255），在右阙瓦垄和树梢交叠处。细线仍有轻微断续，未见整帧亮暗闪变。首雁由左侧入画，翼梢先露出，脚本在第 46 帧报身体中心进入。

| 原 43–50 帧的雁 | 残差峰值前后八帧 |
|---|---|
| ![](../evidence/motion/S70-entry/wing.png) | ![](../evidence/motion/S70-entry/motion.png) |

[选帧表](../evidence/motion/S70-entry/time.jpg)中星号对应全幅变化、局部残差或平均亮度的峰值。[记录](../evidence/motion/S70-entry/selection.json)的 peak_indices_one_based 从片段的第 1 帧算，source 是对应的 Blender 帧。以 16 × 9 的格子定位变化最集中的地方，按原尺寸裁切相邻帧，避免只看全片缩略图。测量不能自动判定优劣。

```bash
scripts/cloud.sh scripts/pick.py build/axis-test build/entry-trim {27..50}
scripts/cloud.sh scripts/master.py build/entry-trim build/entry-check arrival 24 --first 27 --trajectory evidence/v3/S70/restored-rig.json
scripts/cloud.sh scripts/verify_take.py build/entry-check arrival.mp4 evidence/v3/S70/restored-rig.json --out build/entry-check/check.json
scripts/cloud.sh scripts/flow.py build/entry-check/arrival.mp4 build/entry-check/flow.json
scripts/cloud.sh scripts/timegrid.py build/entry-check build/entry-sheet
scripts/cloud.sh scripts/review_track.py build/entry-check arrival.mp4 build/entry-sheet/wing.png wing 43 50 --columns 4 --size 144 92 --track evidence/v3/S70/restored-flock.json
```

### S85 中轴复开

[还原轨迹](../evidence/v3/S85/restored-trajectory.json)、[雁群](../evidence/v3/S85/restored-flock.json)和[阶面](../evidence/v3/S85/restored-joints.json)均已从证据分支取回后按原参数复测。压缩和展开的工程文件哈希不同，三项结果的其他字段逐项相等。后续重拍使用还原后的工程。

```bash
python3 scripts/restore.py S85
scripts/cloud.sh scripts/motionqa.py checkpoints/S85.blend build/axis85.json
scripts/cloud.sh scripts/flock.py checkpoints/S85.blend build/axis85.json build/birds85.json
scripts/cloud.sh scripts/stairqa.py checkpoints/S85.blend build/steps85.json
scripts/cloud.sh scripts/take.py checkpoints/S85.blend build/reel-A --width 1280 --samples 12 --bounces 3 --frames 82:87,1:81,88:168
```

### 连续六帧核查台缘

[S68](../evidence/motion/S68/lamp.mp4) 和 [S82](../evidence/motion/S82/steps.mp4) 各取真实第 82–87 帧。下图按同一分辨率从编码前的 PNG 裁取像素 (1070,481) 到 (1240,605)，上排旧阶，下排新阶。逐帧检查相机位姿、曝光、焦距、采样、反弹与种子相同。左上方踏步边缘旧版的狭长深灰块已在六张新图全部消失，栏板上的花纹与旁边阴影保持。这里是两块重叠踏面造成的异常遮挡，不是原本的石缝。每个原帧的哈希与[裁切坐标](../evidence/motion/S82/treads.json)一同留存。

![台阶旧版和修订版](../evidence/motion/S82/treads.png)

[同时间段的灯具](../evidence/motion/S82/swing.png)仍有细小摆动。两次取景的位置和对焦相对各自存档无误差，旋转最大差约 0.0000073°。片段全长 0.25 秒，24 fps、1280×720、12 样、3 次反弹。新片相邻画面的平均亮度最大变化为 0.146/255，无重复帧。运动补偿后第 86 帧靠近灯罩的残差峰仍在，局部均值约 6.52/255。不能由台阶修正推断整段的灯笼纹理也已稳定。

```bash
scripts/cloud.sh scripts/pick.py build/reel-C3 build/C3-trim {82..87}
scripts/cloud.sh scripts/master.py build/C3-trim build/C3-pilot steps 6 --first 82 --trajectory evidence/v3/S82/restored-trajectory.json
scripts/cloud.sh scripts/verify_take.py build/C3-pilot steps.mp4 evidence/v3/S82/restored-trajectory.json --out build/C3-pilot/check.json
scripts/cloud.sh scripts/flow.py build/C3-pilot/steps.mp4 build/C3-pilot/flow.json
scripts/cloud.sh scripts/take_pair.py build/reel-C2 build/reel-C3 build/C3-pilot/treads.png 82 87 1070 481 1240 605
```

## 材质随镜头移动时是否稳定

第 84 帧从画面中心射线拾取六处表面，保留[命中物体、位置与屏幕坐标](../evidence/motion/surfaces/anchors/)。把命中点投影到每帧的实际相机，回到第 84 帧时最大偏差小于 0.0003 像素。跟随每个点取 9×9 像素的子像素采样均值，用 BT.709 亮度系数计算 0–255 码值。表中所列是中间帧与前后帧均值之差的绝对值。每段只有 6 帧、4 个可比较的时刻，只用来定位问题。相机视差、遮挡、雪、金属反光与压缩都会影响结果。

| 画面与文件 | 观察 |
|---|---|
| [A 中轴 S70](../evidence/motion/surfaces/S70/patches.png) · [数据](../evidence/motion/surfaces/S70/patches.json) | 泥金窗边在 84 帧达到 1.83，细亮竖线跟着镜头移动。前墙 0.11。低采样下门楣窄边仍易软化。 |
| [B 风雪 S55](../evidence/motion/surfaces/S55/patches.png) · [数据](../evidence/motion/surfaces/S55/patches.json) | 前门朱墙在 86 帧达到 4.14，旁边各处雪面中最高 2.77。暖窗只有 0.36。 |
| [C 灯廊 S82](../evidence/motion/surfaces/S82/patches.png) · [数据](../evidence/motion/surfaces/S82/patches.json) | 朱柱 0.46，炉铜 1.24，铺地 1.73。金属上反射的灯带随视点平移，槛窗竖边在高反差处略软。 |

![朱墙原片局部及对应的独立雪层](../evidence/motion/surfaces/S55/wall.png)

上排是连续 82–87 帧的 PNG 原图，下排以相同工程、帧、快门和天气位姿独立渲染雪层的 160×112 裁切。第 86 帧墙前一条斜向雪迹通过采样区。雪层覆盖均值 0.470%，相邻两帧为 0.053% 和 0.059%。原图该点亮度 38.74，相邻帧 34.42 和 34.04。两个峰同时出现，支持飘雪经过的判断。独立通道尚未经深度裁切、虚化与色调变换，无法直接用覆盖率推出合成亮度。[坐标、原图与雪层校验值](../evidence/motion/surfaces/S55/wall.json)可逐项复核。

同一红墙位置，最初直接用 OpenCV 解码第 82 帧得到 27.69，原图为 33.45。改用 FFmpeg 按文件声明的有限范围 BT.709 显式转换到全范围 BGR 得 33.80，六次与原图偏差均小于 0.6。局部彩色证据从本节开始使用该解码方式，见脚本 `bt709.py`。早期截图保留，旧光流仍按原灰度算法定位异常。没有对母片调亮。

复查已存片段无需重新渲染。重建雪层时需要可编辑工程和未压制的原始序列。

```bash
src=evidence/motion
data=$src/surfaces
scripts/cloud.sh scripts/material_motion.py "$src/S70pilot" "$data/S70/trajectory.json" "$data/anchors/test.json" build/test-points
scripts/cloud.sh scripts/material_motion.py "$src/S55" evidence/v3/S55/trajectory.json "$data/anchors/B.json" build/wall-points
scripts/cloud.sh scripts/material_motion.py "$src/S82" evidence/v3/S82/restored-trajectory.json "$data/anchors/C.json" build/stair-points
scripts/cloud.sh scripts/pick_surface.py checkpoints/S55.blend build/reel-B build/b-points.json 84 641,627 965,389 383,294 557,375 365,486 811,654
scripts/cloud.sh scripts/snowcheck.py checkpoints/S55.blend build/wall-layers --frames 82:87 --crop 560 568 720 680
scripts/cloud.sh scripts/snow_event.py build/reel-B build/wall-layers build/wall-points/patches.json build/wall-layers/wall.png
```

### 母片色彩标记

FFmpeg 7.1.5 初次输出的 H.264 明确了有限范围与 BT.709 矩阵，原色和传输特性却写成未指定。用原始 S55 第 82–87 帧重跑，滤镜最后添加 `setparams`，并用 ffprobe 检查四项标记。对[旧片](../evidence/motion/S55/after.mp4)与[新片](../evidence/motion/color/tags.mp4)分别解码，原始 YUV 4:2:0 像素的 [SHA-256 完全相同](../evidence/motion/color/metadata.json)。这是视频信令调整，未对输出的 RGB 码值额外施加曲线，不能据此保证所有显示设备观感一致。后续完整母片沿用显式标记与检查。

### 中轴雁行 · S85 正式规格试段

[720p 试段](../evidence/motion/S85/geese.mp4)与 [432p 小样](../evidence/motion/S70pilot/flock.mp4)来自相同相机路径，场景版本、采样、反弹和分辨率不同。二者都取 82–87 帧，眼位移动 1.8114 米，无重复帧，实拍与轨迹的旋转最大偏差约 0.00000683°。S85 的最大相邻平均亮度偏移 0.153 / 255。两版都只有四个可供光流估计残差的中间帧。

| 雁群首只的六帧 | 变化最集中的屋面和冬树 |
|---|---|
| ![雁翼抬起后下摆](../evidence/motion/S85/wing.png) | ![冬树和瓦当](../evidence/motion/S85/hotspot.png) |

首雁从树梢前穿向浅色院落，在第 83–84 帧抬翅，到 87 帧两翼下压，快速摆动的边缘有快门拖影。小样中柱影和门楣粘在一起，正式规格可读出柱窗间隔、三层阶沿、檐口金边。最明显的残差来自第 86 帧右侧树梢与金瓦，细枝交叠还有小幅跳动，分块均值 5.18 / 255。[表面检查](../evidence/motion/surfaces/S85/patches.png)覆盖前门、两处屋雪、雪庭和灯窗等处，窗纱 1.00 / 255 最高。这个点在 S70 的较小分辨率下点中了泥金边框，不能直接比较数值。保留 S85，按 1280×720、12 样、3 次反弹继续拍摄。

```bash
scripts/cloud.sh scripts/pick.py build/reel-A build/cut-A {82..87}
scripts/cloud.sh scripts/master.py build/cut-A build/test-A geese 6 --first 82 --trajectory evidence/v3/S85/restored-trajectory.json
scripts/cloud.sh scripts/verify_take.py build/test-A geese.mp4 evidence/v3/S85/restored-trajectory.json --out build/test-A/check.json
scripts/cloud.sh scripts/flow.py build/test-A/geese.mp4 build/test-A/flow.json
scripts/cloud.sh scripts/review_track.py build/test-A geese.mp4 build/test-A/wing.png wing 82 87 --columns 3 --size 128 88 --track evidence/v3/S85/restored-flock.json
scripts/cloud.sh scripts/material_motion.py evidence/motion/S85 evidence/v3/S85/restored-trajectory.json evidence/motion/surfaces/anchors/A.json build/test-A-surfaces
```

## 展示版与原片对应

T01 至 T05 是基于真实帧同一机位的[后期试验](production.md)。重新渲染已核验的图像时，可用原字节的输入重算后期，避免重复光线追踪。保留 B 的风雪细节，不对它做时间平滑。中轴和灯廊按 T02 规则处理相邻两张，用原片估计的 DIS 稠密光流决定是否参与。超出速度、色差或转向容差的地方以当前帧为主，全段首尾不用邻帧。T05 在此基础上为中轴增加一条静态调色曲线。T04、T05 的单帧版本均使用 `--still` 关闭时域步骤。

每张发行帧的 `source_png`、`neighbours` 及其原始 `frame`、相机、采样、耗时可查。同一张第 84 帧单独试色时，结果与重新处理完整 82–87 帧中取出的该帧字节相同，T04 和 T05 都重新核对。A 和 C 不能把六帧的首尾补入整段，正式处理时要使用真正的前后帧。使用 `scripts/verify_print.py` 校验来源、邻接关系、相机、时间戳和视频哈希。不把降噪和调色算成新的渲染。

```bash
scripts/cloud.sh scripts/pick.py build/reel-A build/series-A {82..87}
scripts/cloud.sh scripts/finish.py build/series-A build/study-T02 T02
scripts/cloud.sh scripts/finish_check.py build/series-A build/study-T02 build/delta-T02
scripts/cloud.sh scripts/finish.py build/series-A build/study-T05 T05 --proof 84
scripts/cloud.sh scripts/pick_surface.py checkpoints/S85.blend build/series-A build/re-picked.json 84 --repick evidence/motion/surfaces/anchors/A.json
scripts/print-take.sh build/series-A build/copy-A build/graded-A evidence/v3/S85/restored-trajectory.json build/re-picked.json T05 axis 82 6
```

上述采样文件包含输入 PNG 的哈希，必须与本次 take 的第 84 帧一致。独立复渲时 PNG 的元数据会随时间变化，需按该文件每个 points 的 xy 再次用 `pick_surface.py` 读取本次帧。例见前节。原始序列、处理目录与输出目录彼此分开。

[六帧双版本试验](../evidence/finish/paired/receipt.json)保存了原片与发行版，两份均从 PNG 重新计算，复查轨迹和时间戳。首次跟踪程序把调色后文件的哈希与原始射线参考帧直接比较而中止。现先核对发行文件、帧清单签名与两份影片的对应记录，随后用 source_png 比对射线参考。两份六帧的表面测试均已通过。重新拾取的六处点和原记录逐字节相同。

### 三条发行片段复核

| 第 82–87 帧 | 最大相邻平均亮度变化，原片 → 发行版 | 光流补偿后局部峰值，原片 → 发行版 |
|---|---|---|
| [A](../evidence/finish/paired/axis.mp4) · [来源](../evidence/finish/paired/receipt.json) | 0.153 → 0.213 | 5.18 → 4.59 |
| [B](../evidence/finish/paired-B/gallery.mp4) · [来源](../evidence/finish/paired-B/receipt.json) | 0.155 → 0.153 | 5.65 → 5.67 |
| [C](../evidence/finish/paired-C/lantern.mp4) · [来源](../evidence/finish/paired-C/receipt.json) | 0.146 → 0.201 | 6.52 → 6.23 |

均为 0–255 码值，三条原片和三条发行版的 H.264、BT.709 标记与时间戳已经核对，无重复帧。六帧试验中，A、C 的局部峰值下降，相邻平均亮度最大变化却略高，尤其需检查首尾过渡。B 只调色，朱墙前的雪迹仍存在。跟随相机观察的窗口、檐雪、朱漆与炉铜等局部见 [A](../evidence/finish/paired/surfaces/patches.png)、[B](../evidence/finish/paired-B/surfaces/patches.png)、[C](../evidence/finish/paired-C/surfaces/patches.png)。原片和发行版都可以从各自目录查看。后续完整运镜的统计单列。

## 第一条完整七秒小样 · S70

[在线观看或下载 MP4](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/codex/snow-courtyard/evidence/motion/S70/flight.mp4) · [逐帧记录](../evidence/motion/S70/frames.jsonl) · [实际轨迹](../evidence/motion/surfaces/S70/trajectory.json) · [核验](../evidence/motion/S70/check.json) · [解码](../evidence/motion/S70/decode.json) · [局部变化](../evidence/motion/S70/flow.json)

![首尾、等距补帧位与峰值处抽图](../evidence/motion/S70/review/time.jpg)

相机在 7 秒内移动 43.99 米，先缓后快，在临近中轴时再放缓。首段前门占据较多画面，随着相机升起，桥面与月台之间的积雪庭院显露出来。首只雁在左上方入画，最靠后的雁在右上方离开。首尾均有无雁的净画面可供剪辑。第 46–153 帧之间有雁体中心进入画幅。[入画](../evidence/motion/S70/first.png)、[出画](../evidence/motion/S70/last.png)为实片连续裁切。翼尖比中心更早出现或稍晚离开。

- Cycles CPU，768×432，5 样、两次反弹、运动模糊快门 0.41，24 fps。168 个唯一原帧与 168 个镜头位置，解码时间戳每帧恰为 1/24 秒，未出现相邻重复。H.264 文件 3,594,311 字节。全程未做时间处理和额外调色。单帧并行环境下墙钟中位 54.965 秒，峰值 RSS 4164.07 MiB，包含其他并发任务的竞争。
- 与工程独立复开后的位置和焦点一致，转角最大差约 0.000012°，速度 1.02–8.78 m/s。曝光恒定，连续相机位置间线段未穿过几何体。近裁面 0.1 米，抽样射线最近命中约 312.72 米。仅能反映所采路径与射线。
- 全画面平均亮度变化最大 0.247/255，发生在第 113 帧，[此处的连续原图裁切](../evidence/motion/S70/review/contrast.png)可见雁掠过浅色远殿，裁切左上为 (389,20)，每格 142×80，110–115 帧。没有整幅突闪。第 85 帧右侧的[冬树与瓦](../evidence/motion/S70/review/motion.png)局部补偿残差 6.63/255，树梢仍有轻微跳动。[六处表面](../evidence/motion/S70/surfaces/patches.png)全部跟踪了 168 帧，泥金竖线峰值 3.25/255，其余小于 1/255。
- 这条晴雪机位没有下落的粒子，降雪另由 B 检查。小样用于确认轨迹与节奏，低采样的檐线和雁翼仍偏软。完整小样通过内部复核，进入 P7。S85 中轴、S55 西城、S82 灯廊三个 720p 母片继续实渲。

```bash
python3 scripts/restore.py S70
scripts/cloud.sh scripts/take.py checkpoints/S70.blend build/axis-test --width 768 --samples 5 --bounces 2 --frames 82:87,1:81,88:168
track=evidence/motion/surfaces/S70/trajectory.json
scripts/cloud.sh scripts/master.py build/axis-test build/flight flight 168 --trajectory "$track"
scripts/cloud.sh scripts/verify_take.py build/flight flight.mp4 "$track" --out build/flight/check.json
scripts/cloud.sh scripts/flow.py build/flight/flight.mp4 build/flight/flow.json
scripts/cloud.sh scripts/timegrid.py build/flight build/flight/review
```

### 灯廊 · 远炉顶的莲苞

[第 130 帧原图记录](../evidence/motion/reviews/S82-lotus/frame.json)中，右上方最远的铜炉看似有一颗悬空的铜钮。近处第二座还能看出透雕炉条，最远一座的顶雪接近后面的屋面亮度。另需注意右侧台阶的承托与灯影在柱身的明暗交界。先查远炉。

![第 130 帧原像素放大](../evidence/motion/reviews/S82-lotus/right.png)

在完整的 1280 × 720 画面，取左上角为原点，沿横坐标 1228 从纵坐标 324 至 346 隔一点查一次。复开 [S82](snapshots/S82.json) 后穿过针孔相机的[十二条射线](../evidence/motion/reviews/S82-lotus/rays.json)，先命中两次铜盖、五次积雪、三次透雕炉盖、两次炉身。顶雪距镜头约 70 米。另核对[几何](../scenes/v3/censer.py)，中央盖座截面顶端高 2.825 米，莲苞内芯从 2.722 米开始，二者相交。这里是雪与浅色背景的边界在远景被景深弱化。保留铜钮和原本的雪层。裁片从原图 (1084, 287) 起取 196 × 131 像素，最近邻放大四倍。射线不含景深。

```bash
scripts/cloud.sh scripts/pick_surface.py checkpoints/S82.blend build/reel-C3 build/lotus.json 130 --repick evidence/motion/reviews/S82-lotus/rays.json
cmp build/lotus.json evidence/motion/reviews/S82-lotus/rays.json
```

## 六镜成片检查

先逐一校验每镜的 168 张原图、相机、快门、焦点、曝光以及印片输入。片段只对应一个工程，一秒 24 帧，不补帧。对直出与调色影片分别解码，两份文件均为有损编码。每镜除了时间格与物面，还用[连续帧裁片](../scripts/peak_strips.py)查看突变。顺序如下。

1. luma 为整幅相邻平均亮度之差绝对值最大的一对，找变化最显著的有符号分块。
2. delta 为相邻绝对差的均值最大的一对，找绝对变化最大的分块。运动较快的屋檐会出现在这里。
3. residual 为补偿光流后全幅平均残差的峰值，定位到该帧最强的分块。
4. tile 为所有帧和所有分块中光流残差最大的位置。与第三项可以是同一帧。

前两项的帧号取自 FFmpeg 灰度流，空间定位用解码 BT.709 后的 OpenCV 灰度图。后两项延用 [DIS 记录](../scripts/flow.py)，排除八像素边缘。四组都用 16 × 9 网格，原位取 196 × 128 像素，靠边时向内收。每组上排为直出影片，下排为调色影片。相邻五帧标黄处是选中时点。这是查找问题的入口，不能把所有分块的变化归因于同一个物体。

### 风雪长廊 · S55

[七秒成片](../showcase/films/B/snow-b.mp4) · [原片](../showcase/films/B/source/snow-b-raw.mp4) · [印片配对](../showcase/films/B/receipt.json) · [实测相机](../showcase/films/B/check.json) · [十二格](../showcase/films/B/review/time.jpg) · [六处物面](../showcase/films/B/surfaces/patches.png)

从西侧横向看承霁殿。近处的山花越过城墙，大殿和前门仍在画内，拱桥逐渐露出。远山在雪气里接近天色。保留这一层较弱的明暗，视线才能留给朱墙前的亮雪。相机轨迹 23.62 米，速度 0.54 至 5.01 米每秒，中位 3.36。固定曝光 0.101，实际 168 个摄影机位置和焦点与存档对齐，最大旋转偏差约 0.000012 度。两版均无重复帧。T04 只改曲线与颜色，没有邻帧混合。

[原片峰值](../showcase/films/B/source/flow.json)与[T04](../showcase/films/B/flow.json)的局部峰值分别是 7.74 和 7.41，位置从第 62 帧左檐换到第 160 帧下方。相邻全幅均值最大差都在第 73 帧，T04 由 0.210 上升到 0.224 码值。保留冷白雪面与暖窗的分离，不声称所有变化都变小。

![风雪四处时点，直出在上，T04 在下](../evidence/motion/reviews/B/peaks.png)

第 73 帧左下角有一片近雪掠过檐柱后出画。第 62 帧下方彩绘山花和瓦沟相对远墙横移。第 61 帧左侧暗檐上方有近雪。优先查第 160 帧脊饰附近的亮斑。保持原相机和快门，单独重渲第 158 至 162 帧雪粒通道，取左上角 (480, 576) 的 240 × 144 区域。

![金脊左边飞雪，成片与透明度](../evidence/motion/reviews/B/snow.png)

[雪层记录](../evidence/motion/reviews/B/alpha/report.json)与[实测位置](../evidence/motion/reviews/B/snow.json)显示，第 159 至 161 帧亮斑在透明度图中也从 (579, 615) 经 (566, 656) 移到 (550, 700)。金脊始终在雪斑右侧。这里记录透明度达到 48/255 的八连通区域，按面积独立选取，不能单凭这个数判定同一粒子的身份。雪层在深度剔除和边缘柔化之前，形状和最终白点不完全重合。

第二处疑点在三券门上方的朱墙。用世界坐标上的同一点回投，取 9 × 9 像素，[直出原图与透明度](../evidence/motion/reviews/B/wall.json)在第 77、78、79 帧的亮度分别为 33.50、51.39、33.34，覆盖率分别为 0、3.35%、0。一片雪从上往左下经过。墙面本身没有一起变亮。[取样](../showcase/films/B/source/surfaces/patches.json)中的尖峰是真实经过前景的飞雪，保留。其余瓦沟还有像素级明暗起伏，远殿斗栱在此距离已经辨不出单根，另看灯廊及静帧。

![墙前的短暂亮点及独立雪层](../evidence/motion/reviews/B/wall.png)

~~~bash
scripts/print-take.sh build/reel-B build/new-B build/print-B evidence/v3/S55/trajectory.json evidence/motion/surfaces/anchors/B.json T04 snow-b
scripts/cloud.sh scripts/peak_strips.py build/new-B build/test-B
scripts/cloud.sh scripts/snowcheck.py checkpoints/S55.blend build/test-B/alpha --frames 158:162 --crop 480 576 720 720
scripts/cloud.sh scripts/peak_alpha.py build/new-B build/test-B
scripts/cloud.sh scripts/snowcheck.py checkpoints/S55.blend build/test-B/wall --frames 76:80 --crop 560 568 720 680
scripts/cloud.sh scripts/snow_event.py build/reel-B build/test-B/wall build/new-B/source/surfaces/patches.json build/test-B/wall.png
~~~

S55 在本次全段渲染和独立雪层检查中均在退出时报告一个未释放块，约 8 字节。全段写完并记录 DONE，168 个文件的所有分辨率和摘要、相关天气位置、雪层与两条影片均已逐项核对。

### 万重宫阙 · S85

[七秒成片](../showcase/films/A/snow-a.mp4) · [直出](../showcase/films/A/source/snow-a-raw.mp4) · [印片配对](../showcase/films/A/receipt.json) · [逐帧相机](../showcase/films/A/check.json) · [十二格](../showcase/films/A/review/time.jpg)

保留暖日与深蓝阴影。镜头从中轴东侧向西斜向推进，视线保持朝向正殿。前门下沉，殿前的台阶、御路与门窗逐渐醒目。相机行程 43.99 米，每秒 1.02 至 8.78 米，中位 6.35 米，曝光固定 0.127。两版各有完整的 168 帧，时间戳逐格匹配，无重复。实际相机中心和焦点与轨道对上，最大朝向偏差约 0.000012 度。

先查雁翅和金脊的交叠，再查右侧冬树与格窗抖动以及瓦面明暗。五只灰雁的[形变与位置](../evidence/v3/S85/restored-flock.json)从工程读出，中心入画范围为第 46 至 153 帧，最近两只身体中心相距 3.63 米。下面跟拍的是队尾第 5 只，从 93 至 104 帧。第 98 帧翼尖几乎搭在鸱吻上。

![按雁的三维位置裁切](../evidence/motion/reviews/flight/wing.png)

取原图横 548–553、纵 145–149 的 30 条视线，在同一工程帧上先测真实场景，再临时隐藏这只雁复测。28 条先命中雁的翅膀，其中 17 条后面是脊饰，翅膀离相机 144.4–144.6 米，脊饰约 510.2 米，两层沿射线相隔 365.68–365.78 米。保留这次擦过。该[几何复测](../evidence/motion/reviews/flight/depth.json)只看针孔中心，不积分景深或快门。[原图像素放大](../evidence/motion/reviews/flight/depth.png)中仍可见运动模糊。

![切换前后最明显的原片及印片局部](../evidence/motion/reviews/A/peaks.png)

[四组峰值](../evidence/motion/reviews/A/peaks.json)多在右下两座歇山和冬树。第 50 帧朱墙露出的宽度改变，103 和 110 帧雪线与窗格向右下掠过，62 帧光流偏差最大的局部有暗枝和浅色覆雪瓦。T05 的局部补偿峰值从 5.55 降至 4.77，格窗跟踪点的 95 分位偏差从 1.13 降至 0.68。但全幅相邻平均亮度最大差由 0.241 增至 0.291 码值，屋面另一个点由 0.347 略增至 0.359。回看[六块实物](../showcase/films/A/surfaces/patches.png)，细树杈仍会随像素覆盖率轻微变化。远窗没有一齐跳暗，瓦沟仍分得开，保留 T05。

~~~bash
scripts/print-take.sh build/reel-A build/new-A build/print-A evidence/v3/S85/restored-trajectory.json evidence/motion/surfaces/anchors/A.json T05 snow-a
scripts/cloud.sh scripts/peak_strips.py build/new-A build/test-A
scripts/cloud.sh scripts/review_track.py build/new-A snow-a.mp4 build/test-A/wing.png wing 93 104 --columns 4 --size 136 94 --track evidence/v3/S85/restored-flock.json --index 4
scripts/cloud.sh scripts/wing_depth.py checkpoints/S85.blend build/reel-A build/test-A/depth.json
~~~

### 檐下灯 · S82

[七秒成片](../showcase/films/C/snow-c.mp4) · [直出](../showcase/films/C/source/snow-c-raw.mp4) · [印片配对](../showcase/films/C/receipt.json) · [逐帧相机](../showcase/films/C/check.json) · [十二格](../showcase/films/C/review/time.jpg)

[从 S68 换成 S82](#连续六帧核查台缘)后，按完整轨道重拍。相机沿廊前移 4.037 米，速度为每秒 0.095 至 0.850 米，中位 0.563 米。相机中心与焦点回放一致，最大朝向偏差约 0.0000141 度。曝光固定 0.162。[近裁面](../evidence/v3/S82/restored-trajectory.json) 0.1 米，第 31 帧抽样视线最先遇到 13.69 米外的额枋与雀替。起幅能看见左侧灯穗与铜炉之间的湿石地，落幅左柱的底座退出画面，远处的白栏和重檐仍能分开。

三个问题依次是廊尽头的亮缝会不会突然跳动、宫灯金边会不会随调色变成白环、右侧阶沿与雪层会不会再出现旧版的黑线。先检查亮缝。第 84 帧，沿图像纵坐标 247 取样，横坐标 1068 命中约 55.14 米处的朱柱，1070 见天，1072 命中约 61.25 米处的另一根朱柱。沿窄缝向下看， (1069,338) 能望到 147.7 米外的别殿下檐。柱后有真实透空。

![沿柱间空隙取样，依次为 1、28、56、84、112、140、168 帧。上排原图，下排 T02，最近邻两倍](../evidence/motion/reviews/S82-pillars/pillars.png)

[用工程中的收分柱网格回投](../scripts/pillar_gap.py)。在同一行找到两柱相对的边沿，再取中心左右各四列，上下各一行，找三行亮度均值最大的列。首幅开口约 4.88 像素，至第 84 帧为 3.40，最终 2.65。两版各 [168 个位置](../evidence/motion/reviews/S82-pillars/pillars.json)的局部亮峰均在开口里。直出最大相邻差为 3.00/255，T02 为 3.33/255。保留透空，细小亮边仍有像素变化。几何投影未模拟运动模糊、景深与遮挡。亮度取自编码前 RGB 按 Pillow L 的换算，和下文的解码数据分开。

![第 91–96 帧灯穗和金边，原图与 T02](../evidence/motion/reviews/S82-pillars/lamp.png)

[四处峰值](../evidence/motion/reviews/C/peaks.json)有三处指向第一盏灯。第 75 帧，灯座和穗子相对窗格向左移。第 93 帧，全画面和局部的光流补偿偏差同时最大，灯座的两条细金边正变亮。重看[六张相邻原像素](../evidence/motion/reviews/S82-pillars/lamp.json)，仍有反光变化，镂纹和中间的暗线没有一同消失。第 121 帧最大平均亮度差约 0.259/255，主要在右上角檐口和天色的交界。

![翼角与宫灯，逐对对照](../evidence/motion/reviews/C/peaks.png)

![第 121–126 帧踏步，原图与 T02](../evidence/motion/reviews/S82-pillars/steps.png)

[踏步逐帧](../evidence/motion/reviews/S82-pillars/steps.json)能区分上口留雪和靠栏的深色石面。阶沿与踏面一起平移，旧版那块黑斑没有在这组画面里重现。两份 168 帧影片均未发现完全相同的相邻帧。[六处材质](../showcase/films/C/surfaces/patches.png)的跟踪偏差 95 分位有下降，铜炉 2.01 → 1.39，铺地 1.97 → 1.12，窗棂 0.73 → 0.53。全片最大分块残差 6.75 → 6.35，但相邻画面平均亮度最大差由 0.206 增至 0.259。保留 T02。限制主要在灯座和檐角细节处，低采样下的高光还有细碎变化。

~~~bash
scripts/print-take.sh build/reel-C3 build/new-C build/print-C evidence/v3/S82/restored-trajectory.json evidence/motion/surfaces/anchors/C.json T02 snow-c
scripts/cloud.sh scripts/peak_strips.py build/new-C build/test-C
scripts/cloud.sh scripts/pillar_gap.py checkpoints/S82.blend build/reel-C3 build/print-C build/test-pillars
scripts/cloud.sh scripts/take_pair.py build/reel-C3 build/print-C build/test-C/lamp.png 91 96 373 76 539 301
scripts/cloud.sh scripts/take_pair.py build/reel-C3 build/print-C build/test-C/steps.png 121 126 1096 442 1272 590
~~~
