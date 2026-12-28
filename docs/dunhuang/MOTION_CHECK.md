# 《千年敦煌》画中段的时序复验

## 复验入口

[时序检查器](../../scripts/dunhuang_motioncheck.py)读已经编码的本地 MP4。先由[出片抽查工具](../../scripts/dunhuang_review.py)核实 Cycles 逐帧回执、图像与机位，再用本工具从观众看到的解码画面找值得回看的帧。两次检查的颜色转换、缩放与采样均不同，数值适合在各自序列内比较。

在获准的云端仓库根目录使用已有 Python 3.11 环境。每次换一个未占用的检查名，首位是字母或数字，后续可包括下划线和连字符，总长不超过 64 个字符。

```sh
nice -n 10 /workspace/dh-env/bin/python scripts/dunhuang_motioncheck.py verify-test --self-test
nice -n 10 /workspace/dh-env/bin/python scripts/dunhuang_motioncheck.py verify-bridge evidence/dunhuang/within/P05/motion/motion.mp4 --first 112
nice -n 10 /workspace/dh-env/bin/python scripts/dunhuang_motioncheck.py verify-dance evidence/dunhuang/within/T05/motion/motion.mp4 --first 151
nice -n 10 /workspace/dh-env/bin/python scripts/dunhuang_motioncheck.py verify-bloom evidence/dunhuang/within/B05/motion/motion.mp4 --first 65
nice -n 10 /workspace/dh-env/bin/python scripts/dunhuang_motioncheck.py verify-turn evidence/dunhuang/revel/turn.mp4 --first 153
nice -n 10 /workspace/dh-env/bin/python scripts/dunhuang_motioncheck.py verify-lift evidence/dunhuang/flight/depart.mp4 --first 16
nice -n 10 /workspace/dh-env/bin/python scripts/dunhuang_motioncheck.py verify-pass evidence/dunhuang/flight/pass.mp4 --first 78
nice -n 10 /workspace/dh-env/bin/python scripts/dunhuang_motioncheck.py verify-return evidence/dunhuang/flight/return.mp4 --first 248
```

`--first` 默认为 1，指定片段首帧在原时间轴的帧号。`--cuts` 后用空格列出硬切后各镜首帧，由小到大，采用同一套帧号。例如第一镜 216 帧、第二镜 144 帧、首帧为 1 且均未裁切时，可在第三镜或更长的成片中写 `--cuts 217 361`。须以实际剪辑点为准。不要把摇镜、变焦、人物越过前景或淡入淡出计入硬切。

接受以下项目相对目录中的常规文件，拒绝符号链接、父级穿越、绝对路径、URL 及其他后缀。

* `build/dunhuang/` 的 `inspect`、`motion`、`M1`、`film`、`edit`、`making`。
* `showcase/dunhuang/` 的 `film`、`making`。
* `evidence/dunhuang/` 的 `within`、`revel`、`flight`、`river`。

沿用 `coordination.relay.guard()` 对云端、仓库与分支的本地校验。仅对 MP4 第一条视频流工作，接受 H.264 或 HEVC、3 至 14,400 帧、至多 4 GiB、长边不超过 3840、短边至少 64、宽高比在 1∶4 到 4∶1 内。FFprobe 检查标称及平均帧率均为 24，按显示时间戳排序后逐帧核对 1/24 秒网格，允许半个时基刻度的量化误差。FFmpeg 仅启用本地文件协议和 MOV 解封装，关闭外部轨引入，不接受额外命令、路径或滤镜。视频解码、缩放、光流和校验按单线程低优先级运行。音频未纳入检查。

每次结果只写入 `build/dunhuang/diagnose/<检查名>/`。`native.framecrc` 留解码原尺寸画面的快速校验值，`timeline.json` 留每帧指标，成功后才有 `summary.json`。摘要含输入 SHA-256、帧区间、异常帧号和三项运动峰值。除孤立闪烁取脉冲所在帧，跨帧量均记后帧。例如第 119 帧的色差比较 118 和 119。若进程中断，保留残件，另取检查名复验。

## 如何读结果

视频只解码一次，同时取原尺寸校验值和等比例长边 192 像素的 RGB 画面。对景别和色调变化有疑问时，以原片和大图为准。正常退出仅表示完成分析，仍须读 `events`。

| 标记 | 触发条件和建议 |
|---|---|
| `black` | 缩图平均亮度不超过 1.5、RGB 峰值不超过 4。暗场保留微光或墨线通常不会触发。检查片首片尾及硬切处的黑场安排。 |
| `repeat`、`near_repeat` | 前者要求原解码帧校验值相同且缩图逐像素相同。后者要求 RGB 平均绝对差至多 0.10、峰值至多 5。后者包括极慢动作和有压缩残差的静帧，两者都需核查定格意图。 |
| `flicker` | 三帧内平均亮度反转，前后变化都至少 6，且 16 × 9 区域中至少 56% 同时对两侧升高或降低超过 2。两侧亮度均低于 45 时门槛降至 3。重点检查单帧跳亮和连续明暗交替。 |
| `motion_spike` | 算 Farnebäck 光流速度的第 95 百分位、按光流重采样后的 RGB 平均绝对残差和直接 RGB 平均绝对差。局部参照取前后各 2–8 步，避免同一错帧出入两步互相掩盖。至少有 4 个参照，指标同时超过中位数的 2.3 倍、中位数加 7 倍绝对中位差、中位数加对应下限 1.8、3.5、5，以及参照最大值的 1.2 倍，才标出。`cause` 记录首个触发指标。 |
| `cut`、`possible_cut` | 已知硬切由命令指定。若 16 档通道值直方图总变差至少 0.31、RGB 色差超过 17、光流补偿残差超过 12，且跨两步粗图差仍超过 11，列为待确认切点。硬切、疑似切点与主要异常界面隔开局部参照。已知切点仍查黑场。 |

## 独立的小样抽查

7 段共 232 帧，均为 24 fps。按原片首帧为 1 标记位置。每段 SHA-256、首尾帧和解码数量与原有回执相符。下列光流是缩图像素每帧，色差为 8 位通道值，括号内是原时间轴上读数最大的帧。七段均未标出上述异常。片段内部没有申报剪辑点。

| 原始摘要 | 帧区间 | 光流峰值 | RGB 色差峰值 | 平均亮度范围 |
|---|---:|---:|---:|---:|
| [B05 莲池](../../evidence/dunhuang/diagnose/B05.json) | 65–88 | 2.9761（69） | 15.9641（66） | 99.64–106.70 |
| [P05 曲桥](../../evidence/dunhuang/diagnose/P05.json) | 112–135 | 3.7989（121） | 26.8879（119） | 107.72–109.39 |
| [T05 水台](../../evidence/dunhuang/diagnose/T05.json) | 151–174 | 1.5496（152） | 13.4754（152） | 122.37–123.68 |
| [R13 舞者独拍](../../evidence/dunhuang/diagnose/R13.json) | 153–216 | 1.0474（214） | 2.4853（165） | 180.90–181.68 |
| [F19 离壁](../../evidence/dunhuang/diagnose/F19-depart.json) | 16–63 | 0.7657（59） | 4.3457（56） | 50.05–56.06 |
| [F19 过袖](../../evidence/dunhuang/diagnose/F19-pass.json) | 78–93 | 1.6765（92） | 8.3182（93） | 51.07–54.34 |
| [F19 归壁](../../evidence/dunhuang/diagnose/F19-return.json) | 248–279 | 0.6965（254） | 3.9698（254） | 28.00–52.30 |

[P05 原图回执](../../evidence/dunhuang/within/P05/motion/inspection.json)的最大色差在第 120 帧，解码小图在第 119 帧。逐张复看 118–122 帧，桥栏持续横移，右下笛手和笛管顺势进入。121 帧前后光流依次为 3.71、3.80、3.77，符合持续移动。[T05](../../evidence/dunhuang/within/T05/motion/inspection.json)和[B05](../../evidence/dunhuang/within/B05/motion/inspection.json)的最大色差定位均与原图相符。[R13 独拍](../../evidence/dunhuang/revel/turn.json)单色底，适合看抬足和披帛，不能替代合景检查。[F19 归壁](../../evidence/dunhuang/flight/return.mp4)中第 248 至 279 帧整体转暗，花和飘带仍可分辨。

[隔离测试](../../evidence/dunhuang/diagnose/dry-02.json)固定种子 407，用内存中的平移纹理模拟 101–124 帧。稳定平移和暗场平移均未触发。第 111 帧分别插入暗场亮闪、精确重复、单通道微差重复、黑场、日景亮闪、横跳 6 像素、未声明硬切和已声明硬切，结果逐项命中。横跳在 111、112 两处产生相反的突变，均被标出。另有十项路径、检查名、帧率与时间戳拒绝测试。此处用内存数组检验判断，解码链由上述七个实有 MP4 另测。

初测后为疑似切点补了后续画格的持续性判断。七段原始直方图总变差最高约 0.01683，均未达到这一分支的 0.31 门槛。改后从 `build/dunhuang/inspect/P05/motion.mp4` 重读，原尺寸校验表和逐帧指标与初测逐字节相同。复读这一秒片段耗 CPU 约 1.73 秒，当时有其他镜头并行，实际等待 19.91 秒。

细勾线局部闪烁、同色调硬切、持续多帧的曝光改变、分段边界和微小动作都可能漏报。运动参照不足时保留峰值供复看。校验和相同只提供重帧线索。抽查范围不包含完整成片的裁切、衔接、声音或高清细线。

## 人工复看

在工作区逐一比对归档工程和试拍原件的 SHA-256。T05 的 `revel.blend`、P05 的 `procession.blend`、F19 的 `flight.blend` 分别与各自的试拍工程逐字节相符。三者的完整摘要见[舞者](../../evidence/dunhuang/within/T05/run.json)、[曲桥](../../evidence/dunhuang/within/P05/run.json)、[飞天](../../evidence/dunhuang/flight/clips.json)。M09 读当轮关键帧和[投影记录](../../evidence/dunhuang/within/M09/projection.json)。此次未执行工程内代码、重拍画格或改变剪辑。

1. **优先复看穿池拉远。** `build/dunhuang/within/M09/pond/pond-*.png` 共看第 1、16、36、61、108、145、176、194、216 帧。莲瓣赭线、浮叶背影和殿柱倒影将近处水面引到舞台，第 108 帧三鹤从檐前分层掠过。第 16–61 帧约 1.88 秒内，镜头由 51.69 毫米变至 24.09 毫米，视点同时后退约十米。第 61 帧左上鹤翼被顶边截断。A0 已在后续 M10 调整鹤翼位置，复查应以新版原速运动为准。本次只看 M09 关键帧，无法据此判定这处拉远是否过快。第 216 帧交给 P05 第 1 帧时，[两处记录](../../evidence/dunhuang/within/P05/projection.json)的 32 个交接矩阵逐项相同。
2. **优先复看飞天接色。** [T05 第 288 帧](../../evidence/dunhuang/within/T05/revel-0288.png)由亮朱、蛤粉和青绿主导，接[F19 第 1 帧](../../evidence/dunhuang/flight/flight-0001.png)会突然变暗。建议保留两个画面中向右舒展的披帛，在实际剪接处试短暂压低台面高光，并保持飞天初帧的青绿轮廓可辨。第 60、85、100 帧近手和远袖已经分开，浅绫仍短暂掠过踝部。[第 145 帧](../../evidence/dunhuang/flight/flight-0145.png)托掌、花瓣与回眸清楚，脸与臂的圆滑明暗是这组画面里最接近立体彩塑的部分。建议先试轻赭轮廓，保留肌理。另看[第 222 帧](../../evidence/dunhuang/process/C03-final.png)和[第 288 帧](../../evidence/dunhuang/flight/flight-0288.png)的回壁姿态。实际成片接点尚待复核。
3. **次看曲桥遮挡。** `build/dunhuang/within/P05/procession/` 看第 1、43、84、107、125、148、158、168 帧。第 [84 帧](../../evidence/dunhuang/within/P05/procession-0084.png)后排团扇遮住从侍半张脸，宜试略转扇面。第 [158 帧](../../evidence/dunhuang/within/P05/procession-0158.png)横笛贴近眼鼻，先查原尺寸眉眼和吹口是否仍分得开。右下笛手随桥栏从前景入画，交给 T05 的鼓手和舞者。T05 单独组景省去过桥行列，宜在鼓点切开，避免两侧桥头叠化时人物重影。
4. **保留反背举足。** `build/dunhuang/within/T05/revel/` 看第 1、53、128、157、177、196、245、288 帧。第 [128 帧](../../evidence/dunhuang/within/T05/revel-0128.png)琴头与栏杆柱近乎同色，可只压低后景栏杆亮度。第 [177 帧](../../evidence/dunhuang/within/T05/revel-0177.png)琴头、脚尖、舞毯关系完整。前面双脚暂时出框属于脸和手的特写。在[连续片](../../evidence/dunhuang/within/T05/motion/motion.mp4)中，上身倾斜、右膝提起与绸带回卷都有相对运动。投影记录只核边框与足点，未据此判定所有三角面之间的遮挡或穿插。
