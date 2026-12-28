# 《从水里来》 · 画中七景的声音

[配乐与环境声](../../showcase/dunhuang/film/together.flac) · [单独配乐](../../showcase/dunhuang/film/music.flac) · [七景有声试剪](../../showcase/dunhuang/film/sketch.mp4)

水声先到，低弦从水底响起。白鹿侧耳时听见一口气，走到桥上才渐渐听清鼓槌。舞者转身，指尖的短音密起来。飞天从暗处出来时鼓声收住，长气越过画幅。落在水上的花开了，最后两声拨弦把开头的音程带回来。

## 从运动到声音

A0 沿用前两卷的[程序合成工作方式](../music.md)，专为本卷新写[乐谱、音色和混合程序](../../scripts/dunhuang_score.py)。所有事件都来自本片，音源由弦的振动、气流、膜振动、衰减与反射计算。无采样包、录音、已有曲谱、对白或外部音乐。A4 用运动数据制作[八层拟音](MURAL_SOUND.md)。声音是当代的想象，不能据此推断唐代的演奏法或古乐原貌。

全片 24 fps、48 kHz 双声道，62 秒，每声道 2,976,000 个样点。画面自 1 起算，第 n 帧从样点 `(n-1) × 2000` 开始。六声部共 [228 个事件](../../evidence/dunhuang/score/score.json)，长弦 51、短弦 59、气鸣 34、簧 38、鼓 40、铜磬 6。

| 秒 | 画面 | 配乐与拟音的关系 |
| --- | --- | --- |
| 0–9 | 白鹿入画 | 约 2.345 秒吻水、2.757 秒抬头。3.27 秒后弦声略退，给第 83 帧附近的吐息让位 |
| 9–15 | 双鸳与莲 | 水禽相随，瓣尖离开水面，磬尾留到下一镜 |
| 15–24 | 莲池飞鹤 | 桥后先传来鼓声。两位鼓手在三镜合计 40 次击拍，各镜起点加 `(0.125 + 0.5 × n) / 0.948` 秒，远处省去开头几拍 |
| 24–31 | 供花过桥 | 脚落木板较硬，风和衣带在笛声后面 |
| 31–43 | 反弹琵琶 | 右手每 16 帧一轮，三个手指的相位错开。39 个主音以指尖的屈伸峰为参照，另有三次短滚奏共 12 个音 |
| 43–55 | 飞天 | 收鼓，长音跟着飞行换气。衣帛擦过时，两端在空间上分开 |
| 55–62 | 归池月灯 | 触水处前景让给花托。57.38 秒附近的微焰和磬、拨弦连在一起，水声渐远 |

## 选择与复听

[H01](../../evidence/dunhuang/score/H01.json) 的 216 个事件在舞段留出的间隔偏大。[H02](../../evidence/dunhuang/score/H02.json) 加入短滚奏，整条配乐 −22.1 LUFS、−7.66 dBTP。A0 把它与 M08 浮点声带叠合。两版都保留落水前后的动态。

| 版本 | 综合响度 | 真峰值 | 响度范围 | 试听结果 |
| --- | --- | --- | --- | --- |
| [Mix01](../../evidence/dunhuang/score/Mix01.json) | −20.25 LUFS | −7.99 dBTP | 5.7 LU | 开场、画末水风较重，拨弦尾韵不易听清 |
| [Mix02](../../evidence/dunhuang/score/Mix02.json) | −20.25 LUFS | −7.82 dBTP | 6.3 LU | 随镜位下调持续背景，保留过桥、振翅和落水的近响。选用 |

A0 分段比较。A4 对 Mix02 全长做单声道复听，另取 15–24、31–43、55–62 秒对照 Mix01、H02 和 M08。用两声源短窗拟合估计拟音相对音乐约为 −6.7、−14.2、−4.5 dB，触水 55.96–56.28 秒拟音高约 16.8 dB。软限峰和包络使估计有误差。第 137 帧落毯较轻，听感未与鼓争拍。解析相位同 39 个主音和 40 次鼓击的取整偏差分别不超过 0.226、0.494 样点，未测每个指头在连续骨骼插值后的琴弦接触。立体声电平、相关性和单声道折叠已测，尚未实听独立扬声器或真机耳机。

[有声试剪](../../evidence/dunhuang/score/sketch.json)使用八段已有运动试片和对应时码的 Mix02。短切口有约 23、38 毫秒的声音淡入淡出。304 帧，12.667 秒，448×252，其中 R11 来自 416×234，F19 来自 320×180，其他片段 448×252。不同段的音乐在切口处跳时。正片使用连续 62 秒声带。

![实际解码的八段](../../evidence/dunhuang/score/views.png)

## 云端复做

在[授权制作环境](RECOVERY.md)使用未占用的目录名。重建消耗计算，直接试听用本页上方的两个 FLAC 即可。浮点声带加三角抖动量化成 16 位，逐样点核验 FLAC 解码与量化数据一致。随卷 FLAC 使用固定版本 FFmpeg，跨版本先比解码 PCM。

```sh
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python -m scenes.dunhuang.foley.mural fxcheck
python scripts/dunhuang_score.py hcheck --stems
python scripts/dunhuang_score.py mixcheck --mix hcheck fxcheck
cmp build/dunhuang/score/hcheck/music.flac showcase/dunhuang/film/music.flac
cmp build/dunhuang/score/mixcheck/together.flac showcase/dunhuang/film/together.flac
python scripts/dunhuang_sketch.py CheckSound
```

[H01](../../evidence/dunhuang/score/H01.diff)、[H02 与 Mix01](../../evidence/dunhuang/score/H02.diff)、[Mix02](../../evidence/dunhuang/score/Mix02.diff) 的补丁均由随卷源码指向对应试验版。Mix02 后仅更正白鹿呼吸的注释。试听片的全帧校验、素材路径和各段起始样点由[剪辑脚本](../../scripts/dunhuang_sketch.py)写出。
