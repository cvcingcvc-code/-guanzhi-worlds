# 风过沙与檐 · P03 环境声

这是原 68 秒分镜的无乐声工作带。转向画中世界的叙事后，保留这版及各组声音，供重新剪接时取用。它没有覆盖后加的舞者动作。配乐、重剪同步、终混和成片验收均另记。

延续[前两卷声景](../music.md)的本地合成与读回方法。[物件发声](../../scenes/dunhuang/foley/sources.py)和[声场](../../scenes/dunhuang/foley/acoustics.py)由噪声、接触响应和衰减振动生成。没有导入外部音频、音色库、演奏片段、录音或旋律。项目内的机位、足点、碰撞和形变是定时依据。声速取每秒 343 米，反射、频谱和距离衰减属于拟音取舍，未在洞窟内测量。

## 画面与样点

每镜第一帧为当地第 0 秒。画面帧号从 1 计，采样点从 0 计。双声道各 48,000 Hz，每帧 2,000 个样点。整帧事件的 `sample` 取镜头起点加 `(frame - 1) × 2000`。风铎另以积分步长定位子帧。`arrive` 为加入空气传播后的近耳时刻。持续摩擦、风化、苇叶和水浪以此对准包络中段，起音可早于该点。镜头投影横坐标为 u，声像为 1.57 × (u − 0.5)，限于 ±0.79。等功率分配后另一耳再延迟，按声像绝对值乘 0.43 毫秒取整。镜外仍有声音。

| 原剪时间，秒 | 测得动作及处理 |
|---|---|
| 0–9 | [日沙](../../evidence/dunhuang/foley/dunes.json)的五匹驼、20 只足掌，共 2,634 次单足支撑帧。取摆动转入支撑的 127 个首帧，向地形投射验证高度。声源距视点 28.72–40.75 米，分别延后 4,020–5,702 个采样点。沙地上压实、擦过和抬尘的声音都较短。 |
| 9–18 | [月牙](../../evidence/dunhuang/foley/oasis.json)选三个水面顶点，跟踪 19 个局部波峰，另取三丛不同原型苇叶的 12 个速度峰。第一遍因投影视野筛选过窄，三组误取同一株。第二遍按底部画外延伸、根部相距超过 4 米及不同原型重取。波动高度范围约 59–64 毫米。微小气泡簇按各峰安排，未逐个模拟水滴。 |
| 18–27 | [崖楼](../../evidence/dunhuang/foley/cliff.json)六铎 17 次碰撞在听觉上聚成三阵。距镜头约 59–84 米，延后 8,261–11,792 个采样点。 |
| 27–32 | [檐下](../../evidence/dunhuang/foley/eaves.json)主铎两击，右侧约 32 米处另有两声。两镜各取挂钩处摆速绝对值的两个局部峰，给木构很轻的应力释放声。运动数据不意味着真实木材必响。 |
| 32–38、38–44 | 进入龛前和藻井时，减少高频风声，保留静隙。六次早反射随声道稍错开，晚反射的高频先衰减。延迟参考尺度为 6.5 × 8.6 × 5.9 米，衰减时间按 1.39 秒设计。 |
| 44–56 | [持莲](../../evidence/dunhuang/foley/flight.json)从 [F19 的 288 帧](../../evidence/dunhuang/flight/fit-288.json)取三条带尾、左掌和左踝，扣掉胸部平移，用九帧三次多项式局部导数求速度。每处选 4 个峰，重新投影到摄影机。有 10 个位于取景框外，近景时衣带仍从右侧经过。 |
| 56–65、65–68 | [夜沙](../../evidence/dunhuang/foley/night.json)的两组印迹形态键在当地第 45 和 81 帧回填最快。取各自代表点的距离和方向，薄沙移过，落款时只留衰减夜风。 |

风铎时间取自封存在工程中的 240 Hz 动力学记录。一步对应 200 个声音样点。重开后把球心投向最近铎壳面，获取位置和视点距离。画面动画每秒只保留 24 次姿态，子帧线性插值可能仍留小缝。主铎两次约 0.08、2.51 毫米，崖前远铎最大约 6.55 毫米。碰撞时间保留高频解算结果。铎口半径与厚度给薄环振动一个近似基准，另叠不同衰减的非整数分振动、轻微频率分裂、撞击和木檐回声。

| 主铎 | 当地帧 | 角速度 rad/s | 全片源样点 | 空气传播 | 近耳到达 |
|---|---|---:|---:|---:|---:|
| 第一击 | 18 | 0.8750 | 1,330,000 | 409 | 27.716854 秒 |
| 第二击 | 68 + 0.3 | 1.1318 | 1,430,600 | 375 | 29.811979 秒 |

## 三轮试听

| 轮次 | 实听与处理 | LUFS | dBTP | LU |
|---|---|---:|---:|---:|
| [P01](../../evidence/dunhuang/foley/P01.json) | 正式铎镜未定，先试远铎。第一阵风偏满，泉水末段听起来离人过近，披帛像接续的长风。 | −28.02 | −11.38 | 14.4 |
| [P02](../../evidence/dunhuang/foley/P02.json) | 加入 E03 近铎，减风和水花，缩短衣料包络。远铎可听出远近。近铎后两下木响太齐，衣料的颗粒太硬，近似揉纸。 | −28.00 | −11.16 | 11.8 |
| [P03](../../evidence/dunhuang/foley/P03.json) | 取用。近铎余振加重较低的腔响，压短高频，木声少而弱。摩擦改用平滑接触密度控制，展带和回腕能听出不同轻重。 | −28.00 | −10.62 | 11.6 |

听辨使用云端按段解码的 22.05 kHz 单声道节选，监听增益另调。未用实体音箱或耳机验证定位。各镜原始立体声与单声道折叠数据在测量文件。FFmpeg 的 loudnorm 只读输入测值。总线为 33 Hz 高通与单一线性增益，P03 增益 16.0 dB，无限制器、自动压缩或抖动。WAV 为 32 位浮点，左右各 3,264,000 个样点，共对应 1,632 个画面帧。SciPy 与 FFmpeg 各自读回后和源 PCM 逐样本一致。

## 重建

在已授权云端的敦煌分支根目录，按[项目版本](../../scenes/dunhuang/requirements.txt)准备环境。以一个 CPU 执行。默认读入上述六份运动记录，跳过工程重算。保留的工作带在 `build/dunhuang/foley/field/foley.wav`。下列命令使用新的输出目录，`--stems` 另存总线处理之前的八份浮点声部。

```sh
python -m scenes.dunhuang.foley check03 --stems
cmp evidence/dunhuang/foley/P03.json build/dunhuang/foley/check03/foley.json
sha256sum build/dunhuang/foley/check03/foley.wav
```

需复核动作来源时，使用[提取入口](../../scenes/dunhuang/foley/motion.py)重开[原工程](../../showcase/dunhuang/projects/)。不触发图像拍摄。

```sh
python -m scenes.dunhuang.foley.motion positions dunes oasis cliff eaves flight night
for shot in dunes oasis cliff eaves flight night
do
  cmp "evidence/dunhuang/foley/$shot.json" "build/dunhuang/foley/positions/$shot.json"
done
python -m scenes.dunhuang.foley rebuild03 --logs positions
```

前两轮的[第一版差异](../../evidence/dunhuang/foley/P01.diff)、[第二版差异](../../evidence/dunhuang/foley/P02.diff)均从 P03 反向生成，在各自的空白副本中用 `patch -p0` 恢复，并与独立保存的试验源码逐字节核对。P01 用 `--draft` 暂缺近铎，P02 和 P03 都使用正式近铎工程。脚本、输入与 PCM 的 SHA-256 见各轮的 JSON。

用 `python -m scenes.dunhuang.foley P03 --stems` 后另开进程执行 `python -m scenes.dunhuang.foley field`。两次分别用时 129.062、93.840 秒，包括并行任务等待。WAV、JSON 均逐字节相同，WAV 的 SHA-256 为 `6d8bd873b7d4b5e8dae9c251e3c971544e8c22f8a94adeac845b728983a132d9`。分轨保留在 `build/dunhuang/foley/P03/`，`ridge`、`caravan`、`pooling`、`architecture`、`cast`、`chamber`、`costumes`、`return` 分别是日风、驼与沙、月牙、木与崖风、铜铎、室内、衣动和归夜。
