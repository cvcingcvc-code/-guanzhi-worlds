# 镜头与剪辑

[放映目录](../showcase/films/) · [分镜题字](../scripts/film_titles.py) · [剪辑与解码](../scripts/reel.py) · [声轨](music.md) · [24 秒拆解](making.md)

## 取景和节奏

希望观众先看到冬日皇城的中轴，视线越过宫墙，最后在檐下停住。转到江南，从近处的一盏茶向窗外看，借远焦引出石拱，再沿东岸看船靠近。雪景由远到近，江南由近到远再靠近。红灯和雨声连接两地。剪辑的画面时码从零起，工程内的每个运镜从第 1 帧起。

|开始时间|合辑帧区间|镜头与视线|设计意图|
|---|---|---|---|
|0 秒|0–167|万重宫阙，雁过上空|先看大殿，再读出轴上前门和台阶|
|7 秒|168–335|风雪长廊，越墙横移|飞雪和斜交近檐把纵深交给视差|
|14 秒|336–503|檐下灯，贴近柱廊|沿灯穗看向梁底和铜炉。画外渐起水声|
|21 秒|504–671|隔水问茶，近景转焦船灯|壶身刻柳与窗外真柳相望|
|28 秒|672–839|桨声过拱，低位靠近|桥洞框住人和篷顶，墙边暖窗保持很小|
|35 秒|840–1007|东廊听雨，后退让船近前|先留廊柱和埠头，再交给灯影。末段淡出|
|42 秒|1008–1079|观止·山河|片尾共三秒。只留两地题名和屋脊桥拱小印|

每段由独立的真实三维相机拍摄。江南三段之间有[小段行程省略](motion-river.md#j90--窗前转焦)，保持硬切，不宣称连续穿过整段河道。J83 茶席高清和网页采用定焦位置，影片采用 J90 的同景运镜。片头不从黑场淡入，第一帧即显示宫阙。

## 剪辑 01–03 · 章名

三稿分别固定雪景第 46 帧和茶席第 84 帧。雪景用 A 原始 1280 × 720 帧预览 T05 曲线，茶席用 J90 的 640 × 360 试帧按 R02 曲线放大，后者只判断排版。片内从两段的第 11 格后逐渐出现文字，至第 95 格时完全消退。这里茶席题字已经开始变淡，最终使用连续影片原分辨率。

|版次|宫阙|江南|
|---|---|---|
|01|![横排](../evidence/motion/edit/cut01/snow.png)|![右侧横排](../evidence/motion/edit/cut01/river.png)|
|02|![竖排](../evidence/motion/edit/cut02/snow.png)|![竖排右](../evidence/motion/edit/cut02/river.png)|
|03|![落印](../evidence/motion/edit/cut03/snow.png)|![落印右](../evidence/motion/edit/cut03/river.png)|

第一版贴近城楼匾额，卷次小，字横跨几座屋檐。第二版改成竖排、去掉卷次和横线，宫阙中轴与壶嘴都让开了。左列压到一条亮瓦脊，右边印太靠船。第三版将字高从 53 调至 48 像素，略靠外，保留到边缘的安全距离，暗衬只在繁密的屋瓦处加重。保留第三版。章名与小印以三倍和六倍分辨率分别重绘，缩回画幅。字体为云端 Noto Serif CJK SC 和 Noto Sans CJK SC，字体源文件摘要见[题字记录](../evidence/motion/edit/cut03/proof.json)。字形源[采用 OFL 1.1](../web/THIRD_PARTY.md)，影片中只有栅格成像。原创小印取自[展示站标志](../web/site/mark.svg)。

## 剪辑 04 · 片尾实剪

[十秒片尾试剪](../evidence/motion/edit/ending/ending.mp4) · [播放核对](../evidence/motion/edit/ending/check.json) · [逐帧差异](../evidence/motion/edit/ending/comparison.json) · [剪接与编码参数](../evidence/motion/edit/ending/plan.json)

![末镜到落款](../evidence/motion/edit/ending/sequence.jpg)

这里用最先完成的 J56 全段和最后十秒母带做剪辑测试。查看近岸退场是否突兀、切到题字是否跳黑、最后一个音尾是否被截断。保留 13 帧退到深青，接 12 帧淡入题字，题名停留后淡去，尾音在结束前收净。试剪逐帧解码 240 格，切点均为关键帧，每秒核对一次音频波形。十个一秒窗口互相关峰值延迟均为零，最低相关系数 0.9973。AAC 读回多出的 256 个码器填充采样点单列。按 160 × 90 分区核对解码前后颜色，单帧平均绝对差最大 0.689 码值。该缩略检查只用于定位时序与色彩问题，细节另看原画面。

```bash
scripts/cloud.sh scripts/film_titles.py build/title-new 3
scripts/cloud.sh scripts/reel.py build/check-ending --closing --work build
```

上述命令分别要求未发布的雪景第 46 帧原图和东廊调色后目录。换机器请先恢复相应原件。也可省略第二行的 `--work build`，检查原片摘要后从已经发布到功能分支的无声展示片解码另做分发版，有一次额外有损转码。片尾预演时保存的测量数组不提交，后续程序改用内存核对。[早期题字差异](../evidence/motion/edit/lettering.diff)与[片尾预演脚本差异](../evidence/motion/edit/ending/script.diff)均可复原当时的源代码。

## 剪辑 05 · 可重开的四轨试片

[Blender 剪辑生成与复验](../scripts/cut_project.py) · [抽帧记录](../evidence/motion/edit/vse/edit.json) · [移位回读](../evidence/motion/edit/vse/relocation.json)

拆成四个通道，最下方用 48 kHz 无损母带，向上依次为原速分镜、章节印记与收暗底色、片尾题字。时间线从 1 开始，所有电影时码都加一帧。相对路径连接同一解压目录里的媒体，标题是透明 PNG，浓淡、淡出和落款亮度由原生关键帧控制。打开后把指针放在时间线上，按 Home 查看全片。题字本身用 [film_titles.py](../scripts/film_titles.py) 生成。改变文字需要重新出字图，移动或重定时可以直接在 Blender 中做。

先用已完成的 J90 与早期 J56 作测试，按实际 505 和 841 帧入点拼装，其余位置留空。三个风险是画面经过二次色彩转换、相对路径随解压位置失效、转场的帧号差一。先还原 Standard 和 sRGB，在 Blender 读取原生单镜头，逐帧检查透明度，再比对 FFmpeg 独立解码与离线题字公式。下图右下留空处没有采样，不占影片时长。

![江南段与落款，试用旧东廊](../evidence/motion/edit/vse/timeline.jpg)

先前混音按 1024 个采样写一块，读回多了 384 个采样。试过 1000 个一块，嵌入的 FFmpeg 写 WAV 失败，弃用。保留 128 个一块，仍会在末尾多写一块，幅度不超过一个 16 位码值，单独列出。只比对 45 秒有效时间。两种解码器对有符号 16 位原声分别使用 32767 和 32768 作浮点归一除数，按各自约定还原到整数后核对左右声道的全部采样。实际工程读取原 FLAC，不使用测试 WAV。退出前由脚本释放序列编辑器资源，避免嵌入式 bpy 在工作结束后停留。

打包试验发现复查器试图验证未在试片中引用的京华题字。让试片只生成并查验自身引用的素材。完整六镜另需上下两幅。试片解压到新目录后只凭相对路径读入所有镜头、章名及母带，以两个目录的完整渲染记录和时间格做字节比较。

~~~bash
scripts/cloud.sh scripts/cut_project.py build/test-edit build/test-read --trial
scripts/cloud.sh scripts/cut_project.py build/test-edit build/test-read-again --trial --check
cmp build/test-read/edit.json build/test-read-again/edit.json
~~~

### 第一次五轮复盘 · 剪辑 01–05

保留章名第三版的留白，第四版的暗底交接和第五版的分轨。茶壶远焦时，字仍能从右侧黑木上读出，末镜压暗时没有直接跳到亮标题。相机快门、题字时长、进出点和声音保持一套参数。使用独立镜头剪辑的代价是 H.264 已经转换为 4:2:0，重复输出会再编码。正式合辑用调色后的 RGB 原帧，交给剪辑师的时间线用体积更小的单镜头。J56 仅作试验，正式东廊使用 J133。

17 个时点的解码 RGB 与独立合成相比，最大平均绝对差为 0.563 码值，最大第 99 百分位为 5。Blender 写入 PNG 的时间与用时元数据会变化，逐帧取全部 RGB 字节核验，两次抽查完全相同。声轨比对全部通过。解压目录与原目录的 edit.json 及 timeline.jpg 也逐字节一致。

## 四轨成片 · 六镜与落款

[45 秒成片](../showcase/films/reel/guanzhi.mp4) · [剪辑表](../showcase/films/reel/plan.json) · [解码与声画](../showcase/films/reel/check.json) · [逐帧对照](../showcase/films/reel/comparison.json) · [四轨回读](../showcase/films/edit/edit.json)

![成片的章名、转场和落款](../showcase/films/reel/sequence.jpg)

第 168 帧之后由中轴切向斜檐，再从暗部切入朱柱。第 505 帧换到江南，壶口接住上镜宫灯的暖色，右侧题名避开窗子的天空反光。最后保留三秒落款。这里按 Blender 的一基帧号读图。每一剪都从原调色 PNG 取图，未用剪辑预览代替原帧。逐帧核时间戳并对缩小到 160 × 90 的编解码前后 RGB 比较，最大帧均差 0.806 级。1280 × 720，BT.709，24 帧每秒，共 1,080 帧。AAC 双声道 48 kHz，实测综合响度 −20.04 LUFS，真峰值 −3.87 dBTP。解码尾端另有 640 个填充采样。

![搬运版剪辑工程，四通道十一条片段](../showcase/films/edit/timeline.jpg)

四条轨道分别存声轨、影片、章名与转暗、落款。33 个时点独立解码与 Blender 渲染画面之间最大帧均差 0.8574 级，最差帧的第 99 百分位 9。声轨有效区每侧 2,160,000 个采样按整数核对相同，混音尾端多 128 个采样。标题图可替换，位置、淡入淡出和切点可在序列编辑器中调节。包内工程借同级目录读影片与原声，移动时连同上级目录一起移动。

### 在没有原序列的情况下复剪

![每对左边从原图剪辑，右边从存档短片复剪](../evidence/motion/edit/rebuild/matched.png)

从六条已提交的 H.264 和无损声轨重新剪辑，按[全尺寸解码回执](../evidence/motion/edit/rebuild/review.json)逐帧检查。顺序、时长与声音一致。每个 RGB 通道的平均差为 1.579 级，第 167 帧（从零计）平均差最高，2.539 级。檐下格扇、斗笠和逆光枝条的边缘有轻微软化。发布文件保留原图剪辑，仓库可独立恢复第二种交付，不保证重复压缩像素等价。

~~~bash
scripts/cloud.sh scripts/reel.py build/recut
scripts/cloud.sh scripts/rebuild_movie.py reel showcase/films/reel build/recut build/recut-compare
scripts/cloud.sh scripts/cut_project.py build/fresh-editor build/fresh-timeline
scripts/cloud.sh scripts/cut_project.py build/fresh-editor build/second-read --check
cmp build/fresh-timeline/edit.json build/second-read/edit.json
~~~

### 原样恢复剪辑文件

用同一份脚本分别新建两次工程，保存后的工程摘要分别以 `29787974`、`e53de209` 开头。两份回执除了工程摘要，11 个片段、33 帧解码、RGB 摘要、时间点、声音和时间格都一致。为能找到第一次保存的原件，将工程和四张题字与转场图单独保存为[剪辑归档](../showcase/films/edit/guanzhi-edit.zip)，883,395 字节。[清单](../showcase/films/edit/archive.json)列出原件和保存方式。影片与声音复用仓库内七个文件。

在新目录从这个小包与七份媒体恢复，时间线原件、媒体与标题共 12 个文件的摘要都对上。重新用 Blender 回读，完整回执和时间格与首次保存时逐字节相同。作品包已自带这些文件，只有单独取出剪辑时才需要下面的命令。

~~~bash
python3 scripts/edit_archive.py build/editor
scripts/cloud.sh scripts/cut_project.py build/editor build/editor-check --check
cmp showcase/films/edit/edit.json build/editor-check/edit.json
cmp showcase/films/edit/timeline.jpg build/editor-check/timeline.jpg
~~~

## 从两份原图包复剪成片

使用[交付的两组原图序列](../showcase/delivery/)和版本库中对应的脚本、标题、配乐与镜头回执，不读取首轮制作目录。实际从解压目录逐个核对 523 项和 525 项。用各镜头原有的代码版本再调色 1,008 帧，保留各次独立运行的耗时记录。全部新 PNG 与存档摘要匹配，其余逐帧字段也逐项一致。

重新合成标题、落款和 48 kHz 声轨，重新编码，逐字节对比 45 秒完整 MP4，包括音频。成片、缩略时间格和逐帧对照记录与原版完全相同。只在比较两份制作清单时消除不同目录导致的文件路径和对应清单摘要差异。[复剪记录](../showcase/delivery/recut.json)列出两个输入包签名、各镜头重新处理的耗时、原始日志与重算日志的摘要、成片校验值。该结果使用制作环境中固定的工具版本，换用其他编码器构建、字体或架构时应独立检查。

下例假定在云端项目根下已将两个 ZIP 展开到 `build/raw/`。用新输出目录，约需 1.4 GB 额外空间。只希望查看时直接播放[合辑](../showcase/films/reel/guanzhi.mp4)。

~~~bash
scripts/cloud.sh scripts/recut.py build/raw/guanzhi-snow build/raw/guanzhi-river build/print-recovery
cmp showcase/films/reel/guanzhi.mp4 build/print-recovery/reel/guanzhi.mp4
~~~
