# 风过一江 · 合辑的声音

[带乐声的双声道母带](../showcase/films/soundtrack/wind.flac)　[仅环境声](../showcase/films/soundtrack/water.flac)　[合成程序与音符](../scripts/soundscape.py)　[时间、声像与读回](../showcase/films/soundtrack/wind.json)　[环境声测量](../showcase/films/soundtrack/water.json)

单镜头各自保留无声，答辩时可以分开讲。合辑的声音从冬日宫门开始。雪景第一声低音向上走到高八度，风从屋面上经过。灯廊里余音收短，进江南前先听到细雨，随后才看到窗台和壶。过拱后水声转到镜头右侧，最后把尾音留给题名。没有人声或对白。

## 设计依据

- **乐句。** 28 次独立触弦，用 D、E、升 F、A、B 五个音级，另有三次轻微的钟声。每次用两组接近的频率、弦长位置决定的分音幅度、不同衰减和短促木腔响应模拟余振。少数音在起音后滑回目标音高。钟声分音含非整数倍频。这里的音色和旋律是程序合成的原创设计，没有采样真实乐器。
- **风与雨。** 将不同频段的噪声按时间调制。中轴风较远，城墙迎风侧增强，移进廊下减弱。水声有两侧各自的细碎变化，另加较近的檐滴。雨点按固定种子生成，没有逐一绑定每一片三维雨丝。
- **摇橹。** 从三个原始场景的相机和橹杆记录读入 504 个时刻。按每秒 24 帧计算橹角速度，取每镜第 24、55、84、113、144 帧附近的五次速度绝对值局部峰。用支点与橹叶之间的线段求平均水面高度 z = 0 的交点，以相机矩阵投影到取景框，以横坐标确定左右声像。船在前两镜的橹声偏左，换至东岸后偏右。交点到镜头约 12.97–17.04 米，按 343 米每秒延后 1816–2385 个采样点，给出 15 次划水的声音中心。遇水的时长和强弱是听感设计。这里不拟合浪尖、墙壁反射或水下传声。
- **声场。** 乐句的左右声道使用不同短反射和衰减尾音。合成过程中有轻微的软限幅，随后只设一个全片增益。未按镜头自动调整增益。声道折叠到单声道的电平均保留在数据文件。制作未引入外部曲目、录音、音色库、声音模型或付费服务。

## 三次试配

|版本|听辨和取舍|积分响度 LUFS|真峰值 dBTP|响度范围 LU|
|---|---|---:|---:|---:|
|[01](../evidence/motion/sound/wind01.json)|低音偏长，风里高频过满，檐滴有些像连续冒泡。减风、放开水声间隔|−20.00|−4.92|5.1|
|[02](../evidence/motion/sound/wind02.json)|能听清起音，但个别音头偏硬，低音延续过长。用两种衰减分开触弦声和持续音|−21.17|−2.84|5.5|
|[03](../showcase/films/soundtrack/wind.json)|选用。复听起镜、过水和落款，低音收住后能听见水和木质的短响|−20.00|−3.91|6.1|

听辨来自云端生成的节选，单声道 22.05 kHz，未用实体监听设备验证立体声定位。数字来自 48 kHz 双声道成品的 FFmpeg 读回。45 秒，FLAC 16 位，每声道 2,160,000 个采样点，每帧对应 2,000 个。每次生成都把解码后的 PCM 和写入前逐样本比较。视频封装中的 AAC 另做同步与响度核对。

```bash
scripts/cloud.sh scripts/soundscape.py build/rescore --ambience
cmp build/rescore/wind.flac showcase/films/soundtrack/wind.flac
cmp build/rescore/water.flac showcase/films/soundtrack/water.flac
# 查旧试配时只把差异输出到新的文件，保留现有程序
patch -s -o build/first-mix.py scripts/soundscape.py <evidence/motion/sound/draft01.diff
PYTHONPATH="$PWD/scripts" scripts/cloud.sh build/first-mix.py build/first-mix
```

两次旧版与当前脚本的[首版差异](../evidence/motion/sound/draft01.diff)和[第二版差异](../evidence/motion/sound/draft02.diff)已分别还原并与原脚本逐字节核对。使用与离线渲染相同的 NumPy 1.26.4 环境和系统 FFmpeg 7.1.5，具体命令与版本见脚本和测量文件。

在新的输出文件夹中再次执行合成脚本，带乐声版本的 FLAC 文件和 JSON 测量记录都与归档逐字节相同。独立运镜没有混入这条声轨。
