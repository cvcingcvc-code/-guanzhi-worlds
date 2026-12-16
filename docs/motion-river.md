# 江南 · 轻舟入画

[闭环记录](jiangnan.md) · [东廊 168 帧路径](../evidence/jiangnan/J56/qa/trajectory.json) · [听雨桥 168 帧路径](../evidence/jiangnan/J70/qa/trajectory.json)

## J56 · 中段试片

原生 1280 × 720、24 帧每秒。取第 68–89 帧连续 22 帧，0.917 秒，12 样、3 次反弹，Blender 4.5.17 LTS、Cycles CPU。画面记录临水一侧的廊柱遮住灯后街巷，篷船与岸的夹角缩小。试片目标是决定水纹与固定物细节的处理，不能据此确认七秒全段。

|原镜头|R02 与时序处理|
|---|---|
|[源序列直编](../evidence/motion/pilots/J56/source/river-test-raw.mp4)|[展示片](../evidence/motion/pilots/J56/river-test.mp4)|
|![原](../evidence/motion/pilots/J56/source/surfaces/patches.png)|![调色](../evidence/motion/pilots/J56/surfaces/patches.png)|

每行按自己的峰值取八幅原尺寸邻近格，不同版本的峰值位置可不同。实测 8 个三维锚点在 9 × 9 亮度窗内相对前后帧均值的绝对差，0–255 码值的 95 分位，含编解码、运动和灯光变化。桥额 0.66 → 0.38、系舟桩 2.59 → 2.10、右阶 2.07 → 1.39。茶寮木牌 1.61 → 1.64 略有回退，没看到边缘重叠。整体相邻图平均亮度变化的峰值也略升，0.134 → 0.157。镜头位移约 0.313 米，速度 0.322–0.393 米每秒，固定曝光 0.561，时间戳与相机记录检查通过。看[轨道与码流](../evidence/motion/pilots/J56/check.json)、[颜色与时基](../evidence/motion/pilots/J56/decode.json)、[双份校对](../evidence/motion/pilots/J56/receipt.json)、[原始锚点](../evidence/motion/surfaces/anchors/J56.json)、[点位测量](../evidence/motion/pilots/J56/surfaces/patches.json)。

![十二幅原始时间点](../evidence/motion/pilots/J56/review/time.jpg)

[局部光流变化](../evidence/motion/pilots/J56/flow.json)最高的位置在第 72 帧下缘船灯倒影。暖色反射随短波分开、收拢，右下角有一组独立扩散的水环。它不固定在像素格上。

![第 68 至 75 帧](../evidence/motion/pilots/J56/review/motion.png)

## 云端取回

使用已有授权的标准 GitHub 托管 Ubuntu 机器，每次只跑一个片段。每一帧都由 Cycles 独立渲染，传输临时使用无损 RGB 编码，按解码后的每帧像素 SHA-256 对照原图。恢复 PNG 时容器压缩及元数据会变，原始文件摘要与 RGB 摘要各自保留。片段按实际回收量记录，未用运动估计补帧。每段对应的 remote.json 给出运行号、代码 SHA、证据分支快照、工程 SHA 与传输文件摘要。画面记录在快照的 evidence/remote 目录中。取回工具核验来源、原始清单、码流和重存后的像素，遇到已存在的不同帧会拒绝写入。

```bash
python3 scripts/restore.py J56 J70
scripts/cloud.sh scripts/receive_clip.py J56 49550615843 1b59ef77f16d755c7eab70a553ca95d7c1d2cb33 build/reel-J56
python3 scripts/take_status.py build/reel-J56 --verify
scripts/cloud.sh scripts/pick.py build/reel-J56 build/test-J56 {68..89}
scripts/print-take.sh build/test-J56 build/test-issue build/test-grade evidence/jiangnan/J56/qa/trajectory.json evidence/motion/surfaces/anchors/J56.json R02 river-test 68 22
```

### 从快照复原

已在独立目录实测，首批 22 帧与首次接收的 PNG 清单逐字节相等。这个方法不依赖 Actions 的在线记录，使用 Git 中保存的只读快照。只在云端执行。仅列清单可省略 `--to`，要选一批用 `--runs` 后跟运行编号。原始取回的摘要对应的提交仍在证据分支的历史中。

```bash
git fetch --no-tags origin refs/heads/codex/s03-evidence:refs/remotes/origin/codex/s03-evidence
scripts/cloud.sh scripts/reassemble.py J56 --to build/recovered-J56
```

## 分段回读

|镜头|实收帧|回读与逐帧摘要|
|---|---|---|
|东廊 J56|68–89|[49550615843](../evidence/motion/transfers/J56/49550615843/remote.json)|
|东廊 J56|1–28|[49557374597](../evidence/motion/transfers/J56/49557374597/remote.json)|
|东廊 J56|29–55|[49568674109](../evidence/motion/transfers/J56/49568674109/remote.json)|
|东廊 J56|56–67|[49580216832](../evidence/motion/transfers/J56/49580216832/remote.json)|
|东廊 J56|90–109|[49570234388](../evidence/motion/transfers/J56/49570234388/remote.json)|
|东廊 J56|110–137|[49589568465](../evidence/motion/transfers/J56/49589568465/remote.json)|
|东廊 J56|138–168|[49596251995](../evidence/motion/transfers/J56/49596251995/remote.json)|
|听雨桥 J70|72–103|[49558939886](../evidence/motion/transfers/J70/49558939886/remote.json)|
|听雨桥 J82|80–104|[49575183340](../evidence/motion/transfers/J82/49575183340/remote.json)|
|听雨桥 J82|105–130|[49591236803](../evidence/motion/transfers/J82/49591236803/remote.json)|
|听雨桥 J82|131–156|[49601292774](../evidence/motion/transfers/J82/49601292774/remote.json)|
|听雨桥 J82|1–25|[49606085343](../evidence/motion/transfers/J82/49606085343/remote.json)|
|茶席 J90|120–136|[49610867284](../evidence/motion/transfers/J90/49610867284/remote.json)|
|茶席 J90|1–17|[49615650518](../evidence/motion/transfers/J90/49615650518/remote.json)|
|茶席 J90|137–154|[49620314589](../evidence/motion/transfers/J90/49620314589/remote.json)|
|茶席 J90|18–34|[49625019863](../evidence/motion/transfers/J90/49625019863/remote.json)|
|茶席 J90|155–168|[49630060795](../evidence/motion/transfers/J90/49630060795/remote.json)|
|茶席 J90|35–50|[49634725303](../evidence/motion/transfers/J90/49634725303/remote.json)|
|茶席 J90|96–119|[Codex Cloud](../evidence/motion/transfers/J90/cloud-0096-0119/cloud.json)|
|茶席 J90|51–67|[49643410656](../evidence/motion/transfers/J90/49643410656/remote.json)|
|茶席 J90|68–84|[49653047040](../evidence/motion/transfers/J90/49653047040/remote.json)|
|茶席 J90|85–95|[49661756318](../evidence/motion/transfers/J90/49661756318/remote.json)|
|东廊蓑衣 J133|1–33|[49641944511](../evidence/motion/transfers/J133/49641944511/remote.json)|
|东廊蓑衣 J133|34–59|[49648058531](../evidence/motion/transfers/J133/49648058531/remote.json)|
|东廊蓑衣 J133|60–87|[49657269537](../evidence/motion/transfers/J133/49657269537/remote.json)|
|东廊蓑衣 J133|88–120|[49666164774](../evidence/motion/transfers/J133/49666164774/remote.json)|
|东廊蓑衣 J133|121–145|[49673219867](../evidence/motion/transfers/J133/49673219867/remote.json)|
|东廊蓑衣 J133|146–168|[49681096402](../evidence/motion/transfers/J133/49681096402/remote.json)|
|听雨桥蓑衣 J134|1–26|[49669012319](../evidence/motion/transfers/J134/49669012319/remote.json)|
|听雨桥蓑衣 J134|27–44|[49676988205](../evidence/motion/transfers/J134/49676988205/remote.json)|
|听雨桥蓑衣 J134|45–68|[49684389561](../evidence/motion/transfers/J134/49684389561/remote.json)|
|听雨桥蓑衣 J134|69–94|[49691395442](../evidence/motion/transfers/J134/49691395442/remote.json)|
|听雨桥蓑衣 J134|95–100|[49695013595](../evidence/motion/transfers/J134/49695013595/remote.json)|
|听雨桥蓑衣 J134|101–134|[Codex Cloud](../evidence/motion/transfers/J134/cloud-0101-0134/cloud.json)|
|听雨桥蓑衣 J134|135–168|[Codex Cloud](../evidence/motion/transfers/J134/cloud-0135-0168/cloud.json)|

### 退回 J70 运镜 · 右侧券石随船亮起

[32 帧原片](../evidence/motion/pilots/J70/source/bridge-test-raw.mp4) · [R04 试片](../evidence/motion/pilots/J70/bridge-test.mp4) · [时间格](../evidence/motion/pilots/J70/review/time.jpg) · [相机](../evidence/motion/pilots/J70/check.json) · [取点](../evidence/motion/surfaces/anchors/J70-arch.json)

第 72–103 帧走了 0.935 米，速度 0.631–0.822 米/秒，曝光固定 0.561 EV。初查桥名、栏杆、窗、墙等十处，调色后九像素见方的局部亮度相对左右两帧均值的最大偏差为 2.282 个码值。实际看时间格，拱面右下方有白色三角从小变大。原来的取点没有覆盖那里，均值也可能掩盖一段持续变化。

![沿着五处异常和一处正常栏板追踪](../evidence/motion/pilots/J70/light/patches.png)

回到第 103 帧在原三维表面取五处异常点，外加扶栏作对照。[相机直编](../evidence/motion/pilots/J70/source/light/patches.json)中 (800,295) 在 84 至 103 帧从 73.28 上升到 163.25，而 (844,252) 从 74.51 到 74.07。[调色后](../evidence/motion/pilots/J70/light/patches.json) 分别为 76.38 → 170.32 和 77.23 → 76.21。均为 BT.709 8 位亮度的局部均值，像素点按三维姿态重投影。这段保留作问题示例，整条运镜另按 [J82](jiangnan.md) 的新灯位重做。J70 单帧留在静帧档，84 帧的白点很小，不能据此判断整段正常。

```bash
scripts/cloud.sh scripts/pick_surface.py checkpoints/J70.blend build/reel-J70 build/check-arch.json 103 789,254 794,270 800,295 805,307 814,322 844,252
scripts/cloud.sh scripts/material_motion.py evidence/motion/pilots/J70 evidence/jiangnan/J70/qa/trajectory.json build/check-arch.json build/check-arch
```

### J82 新轨检查

[J82 复开后的九项记录](../evidence/jiangnan/J82/qa/)均在取回资产上重新计算。逐项对比 J70，除了源工程、文件签名之外，测量值相同。第 71 帧栏杆顶留白最小，仍有画高的 3.57%。第 168 帧船底余量最小，为画高的 9.75%。帽心全程在拱内。船体对桥拱的保守间隔最小 0.557 米，未检出岸边实体相交。岸边距离搜索上限 0.46 米，不能据此断言真实最小值恰好等于上限。握橹、脚底、系缆、风动、雨线和尾波也继续成立。以下命令限授权云端，运动中的明暗变化仍要用片段单独检查。

```bash
python3 scripts/restore.py J82
mkdir -p build/recheck-arch
scripts/cloud.sh scripts/motionqa.py checkpoints/J82.blend build/recheck-arch/trajectory.json
scripts/cloud.sh scripts/voyageqa.py checkpoints/J82.blend build/recheck-arch/voyage.json --frame-guide
scripts/cloud.sh scripts/archview.py build/recheck-arch
scripts/cloud.sh scripts/archtop.py checkpoints/J82.blend build/recheck-arch
for key in rain scull wake arbor berth;do
  scripts/cloud.sh "scripts/${key}qa.py" checkpoints/J82.blend "build/recheck-arch/$key.json"
done
```

### J82 同一秒复验

![上行原灯，下行新灯，80、88、95、103 帧的无损输出局部](../evidence/motion/comparison/bridge/spot.png)

[直编](../evidence/motion/pilots/J82/source/bridge-fix-raw.mp4) · [R04](../evidence/motion/pilots/J82/bridge-fix.mp4) · [选帧](../evidence/motion/pilots/J82/review/time.jpg) · [相机回读](../evidence/motion/pilots/J82/check.json) · [同表面与拍摄条件核验](../evidence/motion/comparison/bridge/comparison.json)

J82 用缩小并移近船身的反射补光。逐帧核对两次试片交集第 80–103 帧，1280 × 720，24 帧，曝光、相机位姿、焦距、渲染种子和采样一致。镜头走过 0.718 米。原始 PNG 裁片左上角 680,191，大小 190 × 200。第 88 帧的亮线、95 帧的白角和 103 帧盖住券石的大块亮面都消失，桥缝保持连续，仍能从篷顶读到灯色。

![J82 与旧版相同位置的五处目标和一处参照](../evidence/motion/pilots/J82/light/patches.png)

相机位置回放把第 103 帧的六个取样点投回两个镜头。五处异常石面的 9 × 9 均值在共同 24 帧内的极差，原为 83.02–105.48，现为 1.17–4.27，栏板参照由 2.87 到 2.51。以 (800,295) 为例，[直编](../evidence/motion/pilots/J82/source/light/patches.json)从第 84 帧的 72.65 到第 103 帧的 71.88，[R04](../evidence/motion/pilots/J82/light/patches.json)从 75.88 到 75.28。这个结论只覆盖该区间，水纹、雨点与其他时段仍按整段复核。保留 J82 继续输出。

```bash
# 只读受控试片的日志，无需重新计算三维
scripts/cloud.sh scripts/bridge_review.py
# 另可在恢复两段无损 RGB 序列后，加 --rgb build/spot-check.png 生成同样的八块对照
```

## J90 · 窗前转焦

|起镜|船头初现|收镜|
|---|---|---|
|![壶盖](../evidence/jiangnan/J90/J-after-0001.png)|![茶气](../evidence/jiangnan/J90/J-after-0084.png)|![转焦](../evidence/jiangnan/J90/J-after-0168.png)|

[已恢复的独立快照](snapshots/J90.json) · [渲染设置](../evidence/jiangnan/J90/run.json) · [第 37、38 次复盘](jiangnan.md)。这些首中尾图用 640 × 360、7 样、3 次反弹。窗前朱泥向深色木柱靠近，壶嘴到收镜时仍与蒸汽有短暂重叠。纸灯与篷面仍在画内，船头靠近右边框。

- [相机轨迹](../evidence/jiangnan/J90/qa/trajectory.json)有 168 个不同位置，24 fps，7 秒，位移合计 19.42 厘米，每秒 0.98–3.71 厘米，转角速率每秒 0.19–0.86 度。相机曝光固定 0.561 EV。间隔六帧的九点视线最先命中近处的蒸汽包围盒，不能用它代替窗框净距。对[逐帧窗框检查](../evidence/jiangnan/J90/qa/window.json)另核实实际相机和 J86 解析轨道一致。最近相距 80.25 毫米，未检出相交或近裁切入。
- [镜头与蒸汽回放](../evidence/jiangnan/J90/qa/focus.json)逐帧取出实际焦距、焦点、灯位、体积噪声偏移和相位。对焦距离从 0.614 米转到 9.269 米，再跟随来船到 8.585 米。按 1280 像素宽、圆形入瞳估算，壶盖与船灯的弥散圆都超过两像素的时段为第 105–115 帧。估算忽略八片光圈、像素滤波与遮挡，供定位看片。第 96 帧到第 119 帧先做连续试片。船上的反射补光盘在这一段水路没有进入桥体厚度的采样范围。
- [舟迹与桥岸](../evidence/jiangnan/J90/qa/voyage.json)逐帧检查 5.790 米行程，近岸抽样到 0.46 米上限，101 帧有船体部分经过拱下，内缩拱口的最小保守余量为 1.126 米。另测[橹与舟子](../evidence/jiangnan/J90/qa/scull.json)、[水迹](../evidence/jiangnan/J90/qa/wake.json)、[细雨](../evidence/jiangnan/J90/qa/rain.json)、[岸柳](../evidence/jiangnan/J90/qa/arbor.json)、[系缆与埠头](../evidence/jiangnan/J90/qa/berth.json)。这里只验证轨迹、位置和参数，画面的连续性仍需看片。
- 拟按 J90 → J82 → J56 剪辑。相邻两镜的第 168 帧与第 1 帧，船体原点沿前进方向分别跨过约 0.553 米与 0.643 米。三个镜头分别有完整的摇橹周期片段和独立水纹时间，切换机位时保留这段时间省略。不要插入溶解或帧间补算来假装这是一条不间断的航程。

```bash
python3 scripts/restore.py J90
mkdir -p build/tea-reopen
for key in motion voyage rain scull wake arbor berth;do
  scripts/cloud.sh "scripts/${key}qa.py" checkpoints/J90.blend "build/tea-reopen/$key.json"
done
scripts/cloud.sh scripts/tea_clearance.py checkpoints/J90.blend build/tea-reopen/window.json
scripts/cloud.sh scripts/tea_focus.py checkpoints/J90.blend build/tea-reopen/focus.json
scripts/cloud.sh scripts/take.py checkpoints/J90.blend build/reel-J90 --frames 96:119 --width 1280 --samples 12 --bounces 3
```

### J90 跟踪六处实物

第 96 帧拍摄时卷起的水汽包围盒覆盖了不少屏幕坐标。直接查中心射线，首个命中通常是“白气”这个透明体积的外壳。在复开的临时场景中只对定位射线隐藏这一物件，重新确认[壶身、提梁、木盘、桥石、老柳与杯釉](../evidence/motion/surfaces/anchors/J90.json)。出片不变。射线走针孔模型，画面仍包含真实景深、蒸汽和光源，焦点转动时固定点周围的颜色也会变。

```bash
scripts/cloud.sh scripts/pick_surface.py checkpoints/J90.blend build/reel-J90 build/check-tea-hits.json 96 290,420 261,209 217,608 692,178 508,124 436,602 --through-steam
```

## J56 东廊听雨全片

[七秒展示版](../showcase/films/J56/river-stern.mp4) · [调色前直编](../showcase/films/J56/source/river-stern-raw.mp4) · [逐帧原件配对](../showcase/films/J56/receipt.json) · [时间格](../showcase/films/J56/review/time.jpg) · [同镜头高清静帧](../showcase/stills/river/J56print/J-stern.png)

从柱后退开时，前景先露出右侧埠头的竹篮，乌篷由几乎迎面转向横过桥洞。近柱出画快、远桥缓移，船首灯下的金色倒影被水纹打断。第 124 帧前后全画面均值变化最大，对应左下水面，16 × 9 分区中变化最大的格在第 3 列第 9 行，平均上升 4.75 码值。第 166 帧绝对变化最大，近岸已大部出画。没有复帧。[光流](../showcase/films/J56/flow.json)指向第 155 帧顶部逆光柳梢，那里有短促的青白细边和碎点，另做[局部试验](air.md)，保留全片作同条件对照。

|原片与展示版|原片|R02|
|---|---:|---:|
|[原片解码](../showcase/films/J56/source/decode.json)与[展示版解码](../showcase/films/J56/decode.json)的文件字节数|10,133,973|9,168,980|
|相邻帧全画面平均亮度差最大值，0–255|0.307|0.301|
|光流对齐后全画面残差中位数|1.904|1.686|
|最强局部残差峰值|12.295|12.570|
|桥额、拱肩、缆绳 9 × 9 窗的偏差 95 分位|0.87、0.70、2.31|0.61、0.56、1.99|

相同 168 个不同原始画面。固定 0.561 EV，12 样，3 次反弹。相机行进 2.792 米，最慢每秒 0.179 米，最快每秒 0.736 米。核对 24 帧每秒，逐帧时间戳相等，BT.709，1280 × 720。[相机复核](../showcase/films/J56/check.json) · [原片锚点](../showcase/films/J56/source/surfaces/patches.json) · [展示版锚点](../showcase/films/J56/surfaces/patches.json)。调色保留当前帧细边，前后实际帧只在同向且相近的地方少量混合，没有插帧。整体变化变小，最强局部柳叶略变大。

### 台阶亮了一帧

[八行局部图](../showcase/films/J56/surfaces/patches.png)的最后一行，第 105 帧比前后帧均值亮 8.21 码值，原片同一点相差 10.12。初看疑似廊柱遮挡。放大后发现柱身在测点左边。复开同一工程，向第 105 帧右下角发出 30 条针孔射线，[5 条命中距相机 3.33 米的余雨斜丝 2，另 25 条命中石阶](../showcase/films/J56/review/rain-edge.json)。在 1255、479 处先遇雨丝，向左和向右各偏两像素都回到 6.7 米以外的踏垛。与[雨丝位置和方向](../evidence/jiangnan/J56/qa/rain.json)相符，保留这次经过，不做局部抹除。射线不包含透明叠加和镜头散焦，无法给出精确能量占比。

```bash
scripts/cloud.sh scripts/pick_surface.py checkpoints/J56.blend build/reel-J56 build/step-check.json 105 {1253,1255,1257,1259,1261,1263},{475,477,479,481,483}
scripts/print-take.sh build/reel-J56 build/test-issue-J56 build/test-grade-J56 evidence/jiangnan/J56/qa/trajectory.json evidence/motion/surfaces/anchors/J56.json R02 river-stern
```

## 两种云端的无损片段

托管运行器只传输自己实际完成的连续帧。对由 Codex Cloud 承担的茶席中间段，保留原机位、帧记录与压缩为一条 RGB 样片的独立证据。先用第 96–98 帧在临时目录试装、回读，三帧逐像素相同，片段 2,135,465 字节，不上传三帧试件。接片程序仍能从旧 Git 批次 49606085343 单独恢复听雨桥 1–25 帧，25 张 PNG 与原接收结果逐字节相同。

```bash
scripts/cloud.sh scripts/cloud_clip.py J90 build/reel-J90 96 98 build/check-pack
scripts/cloud.sh scripts/reassemble.py J82 --to build/readback-first --runs 49606085343
```

只在本项目已有的云端授权内操作。打包命令默认只在 build 中写文件。指定 `--archive` 时只允许江南未归档的短片段，拒绝带有远端或复用标记的帧，追加到现有证据分支并在独立镜像取回校验。Codex Cloud 记录为 cloud-起帧-止帧，与托管作业 ID 分开。不得将临时测试当成正式移交。

## 衣袖与原声同步

东廊 J91 和听雨桥 J92 的高清图里都能看到肩上的一小块青蓝。两份工程各自派生一个独立版本，复用[近岸 J124](cove.md)的肩部轮廓和移重，不动两条原有相机与橹支点，也不把南岸反光带进桥洞。两份文件都已独立拉取，解压后与保存的 .blend 逐字节相等。先交叉核对轨迹和工程，成片需另做画面验证。J91 的排队任务在开始前已由 J133 替换。

|镜头|近景前后|复核|
|---|---|---|
|东廊 · 2.792 米|[J91](../evidence/jiangnan/J91/J-stern.png) → [J133](../evidence/jiangnan/J133/J-stern.png)|[七项与配乐同步](../evidence/jiangnan/J133/qa/compare.json) · [肩部](../evidence/jiangnan/J133/qa/mantle.json)|
|过桥 · 5.147 米|[J92](../evidence/jiangnan/J92/J-archway.png) → [J134](../evidence/jiangnan/J134/J-archway.png)|[九项与配乐同步](../evidence/jiangnan/J134/qa/compare.json) · [肩部](../evidence/jiangnan/J134/qa/mantle.json)|

按 168 个整数帧检查，袖顶两环至蓑衣内胎表面最小内向距离均约 4.153 毫米，受检肩面与内胎三角形没有相交。轨迹与摇橹、船路、雨丝、船波、柳梢和系泊均检查。过桥另核对画幅及斗笠中心投影。第 71 帧上边界最窄，留 3.57% 画高。第 158 帧斗笠中心最接近桥洞投影边缘，中心仍在拱内。此值单独不能证明整个笠沿的可见度。

第一次比较停在 J134 的射线命中计数。复开 J92 与 J134 后，对 29 帧的画面中心、四角与四条边中点分别重放[261 条射线](../evidence/jiangnan/J134/qa/sleeve-rays.json)。起点和方向逐一相同。七条中心射线的首个落点变化，第 115、121、127、133、139 帧仍落在不同层的草蓑上，第 145、151 帧由袖子变成了草蓑。落点前移约 8.1–10.1 厘米。校验程序单独核对每个变化及累计首个落点统计。其余 254 个记录完全相同。两条轨道每帧眼点、朝向、焦距、焦点、曝光与两份原始摇橹记录符合[音轨清单](../showcase/films/soundtrack/wind.json)，继续沿用原声时间点。

```bash
python3 scripts/restore.py J92 J133 J134
scripts/river-dailies.sh J133 build/east-dailies
scripts/river-dailies.sh J134 build/arch-dailies
```

## 跨片段的画面连续性

先用已完成的 J56 验证审片工具。逐一配对远程批次清单与各帧镜头参数、图像摘要，核对已编码的两份短片共 336 帧及各自的解码记录。每行四帧，中间留一道较宽的间隙标出分段点。每组上排为源片，下排为调色片，两排都显示调色片中光流残差较大的同一处。用同片其他帧间的变化作参照，保留每个接缝的亮度和画面变化记录。

[J56 接缝参数](../evidence/motion/seams/J56/seams.json) · [六个位置的未缩放画面](../evidence/motion/seams/J56/cuts.png)

六处分段起点为第 29、56、68、90、110、138 帧。前三处看到的是灯笼倒影和短浪。90 帧在水上，最大整幅平均亮度变化约 0.173 码值。后两处都是旧版逆光柳梢，仍然可见树叶边的淡青闪点。原版为历史对照，更新雾量后的画面需单独检查。

```bash
scripts/cloud.sh scripts/seams.py J56 build/review-J56-seams
```

## 茶烟之后 · 第 96–130 帧

第 96 至 119 帧由 Codex Cloud 生成，原始 PNG 共 25,107,055 字节。将[24 帧原色](../evidence/motion/transfers/J90/cloud-0096-0119/rgb.json)编码成 17,548,475 字节的无损 RGB，推送至证据分支，在独立仓库取回检验完整文件，另从快照重建 24 个 PNG，逐帧通过。第 120 至 130 帧取自托管运行器。比较以下静态拼图时使用两处原始 RGB，不做插帧、缩放或调色。

![壶钮、杯沿与船灯](../evidence/motion/seams/J90-focus/pull.png)

从左到右是第 96、102、106、111、116、118、119、120、121、125、129、130 帧。每个局部以真实相机的[投影位置](../evidence/jiangnan/J90/qa/focus.json)为中心。前几格船灯还藏在券石后，后几格已露出灯骨和岸台。第 111 帧的壶钮和灯都稍软，茶面仍能看出隐约的一缕热气。第 119→120 帧焦距不变，对焦距离由 2.952 米变为 3.349 米，整幅平均亮度下降约 0.063 码值。灯影和杯沿都顺着之前的方向在移，没看到明显的明暗断口。记录[逐帧坐标、对焦距离和局部细节](../evidence/motion/seams/J90-focus/frames.json)。杯沿高频量降低、灯影高频量上升与观察一致，但船灯露出面积本身在变化，不把数值变化单独当作光学测量。

```bash
scripts/cloud.sh scripts/reassemble.py J90 --to build/focus-source --runs cloud-0096-0119 49610867284
scripts/cloud.sh scripts/tea_cut.py build/tea-study build/focus-source
```

### 一秒的转焦回放

[第 96–119 帧 · R02](../evidence/motion/pilots/J90/river-tea.mp4) · [原色](../evidence/motion/pilots/J90/source/river-tea-raw.mp4) · [时间轴](../evidence/motion/pilots/J90/review/time.jpg) · [材质细节](../evidence/motion/pilots/J90/surfaces/patches.png)

原定相机在这段内前移和侧移合计 33.40 毫米。位置、对焦距离逐帧一致。看时间轴时先能读清缠篾提梁，再出现拱下的灯火。转到远处时，杯沿由硬变软，桌沿和石缝没有忽然跳位。[解码检查](../evidence/motion/pilots/J90/decode.json)未见重复帧，最大整幅平均亮度差 0.220 码值。光流补偿后第 118 帧的局部变化最大。[第 112 至 119 帧](../evidence/motion/pilots/J90/review/motion.png)右下方有一圈水纹靠近岸石，倒影随水纹断开。提梁处的纤维有细碎抖动，和浅景深下的采样有关，需在七秒版回头检查。

```bash
scripts/print-take.sh build/reel-J90 build/pilot-tea build/pilot-grade evidence/jiangnan/J90/qa/trajectory.json evidence/motion/surfaces/anchors/J90.json R02 river-tea 96 24
```

## 蓑衣 · 两镜高清回看

J133 和 J134 从证据分支复原工程后，各用第 84 帧、36 样、4 次反弹重新输出 1920 × 1080，保留景深，关闭快门模糊。对照时锁定两版相机位置、旋转、移轴、焦距、随机种子和曝光。画面都是同一位置的原像素。上行看肩头，下两行检查改动以外的位置。[裁切坐标与文件摘要](../evidence/jiangnan/garment/prints/check.json)。

### 东廊 J91 → J133

![肩头、逆光树梢与廊窗](../evidence/jiangnan/garment/prints/M01.png)

此前衣袖的青色在左肩成片露出。修正后草束从领边斜落，肘以下留出抓桨的衣袖。肩膀比原先宽一些，边缘仍在桥洞里的亮雾中。下两行没有看到屋脊或廊柱轮廓发生位移。继续使用 R02。[J133 高清](../showcase/stills/river/J133print/J-stern.png)。

### 听雨桥 J92 → J134

![肩头、桥额与船灯](../evidence/jiangnan/garment/prints/M02.png)

从另一侧能看到袖布在绳圈下露出一道弧线。新版由草束盖住，上臂与袖口之间留出弯曲空间。斗笠下沿仍能辨出脸部侧影。桥额上的刻字、船灯和篷口看不出明显形变。继续使用 R04。[J134 高清](../showcase/stills/river/J134print/J-archway.png)。两张图只验证这一帧。其他姿势的检查归入[整段运动复核](#衣袖与原声同步)。

```bash
scripts/cloud.sh scripts/air_prints.py build/shoulder-check --series shoulder
```

### 转焦物面复验

给高处机位抽取公共射线函数时，将水汽体的名字留在了函数作用域之外。只在跳过透明水汽壳寻找杯沿等固体时会出错。把水汽的操作和备注归回同一处，用 J90 第 96 帧和原像素复测。六处命中物体、三维坐标、材质和图源签名都与[原记录](../evidence/motion/surfaces/anchors/J90.json)逐字节一致。渲染始终保留水汽。

```bash
scripts/cloud.sh scripts/pick_surface.py checkpoints/J90.blend build/reel-J90 build/check-cup.json 96 --repick evidence/motion/surfaces/anchors/J90.json
cmp evidence/motion/surfaces/anchors/J90.json build/check-cup.json
```

默认重取必须使用原工程。若要沿用早期试片的像素检查改模后的结果，另传 `--matched-source` 指向早期试片的 source 目录。先核验旧工程、旧帧摘要、相机位置、转角、偏移、焦距与像素尺寸，重新投射射线，单独保存新工程结果。用同一 J90 的试片凭据检验此路径，结果也相同。

### 东廊 · 在六张连续原图上复查

云端从 J133 的无损记录还原第 60–87 帧。先看 59→60 的接缝，再看 82–87 的肩头、柳梢和桥栏。桥与廊的相对位移延续上一帧，船头灯的倒影分成几段，橹在船后方入水。复查第 84 帧，用早期 J56 取样记录逐项核对相机后，对[八处表面](../evidence/motion/surfaces/anchors/J133.json)重新取点。桥额、砖石、远店铺、缆绳、近柱和石阶命中的物体和坐标均与原记录相同。

上下两排为原始的 J56、J133。每列是同一帧，从 82 到 87。像素尺寸、镜头、曝光、色彩管理、反弹、种子和采样一致，未调色。

![在橹手转动时看肩部](../evidence/motion/comparison/J133/shoulder.png)

[肩头](../evidence/motion/comparison/J133/shoulder.json)上方那块蓝袖子被草束遮住。第 86、87 帧向下伸出的胳膊仍能看见衣袖和木橹，手指在这个距离已合在一起。

![逆光的柳梢](../evidence/motion/comparison/J133/willow.png)

[柳梢](../evidence/motion/comparison/J133/willow.json)由一团比天空更浅的青色碎片变为从枝条向下垂的暗叶，风中细梢的方向更容易跟。迎空的叶尖仍有轻微软化。这里同时换了衣物和空气透视。拆开验证雾量的试验见[同一份采样的局部对照](air.md#k03--八帧逆光柳)。这段只代表六帧，不把此前的局部比例套到整条影片。

```bash
scripts/cloud.sh scripts/pick_surface.py checkpoints/J133.blend build/reel-J133 build/anchors-east.json 84 --repick evidence/motion/surfaces/anchors/J56.json --matched-source evidence/motion/pilots/J56/source
cmp build/anchors-east.json evidence/motion/surfaces/anchors/J133.json
scripts/cloud.sh scripts/take_pair.py build/reel-J56 build/reel-J133 build/shoulder.png 82 87 688 329 810 445
scripts/cloud.sh scripts/take_pair.py build/reel-J56 build/reel-J133 build/willow.png 82 87 372 0 558 137
```

### 茶席 · 两种 PNG 记录

茶席第 96–119 帧在 Codex Cloud 的首次写出与 Git 证据包的 RGB 还原使用不同的 PNG 压缩方式。逐一打开两边对应的 24 张图，在相同的 1280 × 720 RGB 排列中逐字节比较，全部相同。原始 PNG 的摘要和还原后的文件摘要分别记录，印片统一使用还原后的序列。用第 96 帧重取物面时，除图像文件 SHA-256 外，[首次写出](../evidence/motion/surfaces/anchors/J90.json)与[无损还原](../evidence/motion/surfaces/anchors/J90-rgb.json)的所有字段一致。

### 隔水问茶 · 十段合成七秒

[成片](../showcase/films/J90/river-tea.mp4) · [直编](../showcase/films/J90/source/river-tea-raw.mp4) · [轨道](../showcase/films/J90/check.json) · [首尾原图](../evidence/portfolio/tea/) · [九处接缝](../evidence/motion/seams/J90/seams.json)

![镜头从桌沿移向水面](../showcase/films/J90/review/time.jpg)

取 J90 同一工程的十段 RGB，含云端的 96–119 和九段托管执行器回传。重新从档案还原 168 张，先核对每帧 RGB、轨迹、曝光、焦距、采样和工程摘要，再全段一起做 R02，调色没有在分段处重新开始。1280 × 720，12 样，3 次反弹，24 fps，时长 7 秒。光轴略上移，壶盖下落至画面左下。第 89 帧可见船头，105 前后灯笼进入视野，121 帧前景已柔，船舱外缘转清晰。尾幅壶身仍保留轮廓。实走 0.1942 米，速度 0.0098–0.0371 米每秒，0.561 EV 固定曝光。轨道与[重放](../showcase/films/J90/decode.json)通过，画面无完全重帧。

- 逐格看[九个剪接点](../evidence/motion/seams/J90/cuts.png)。每两排是未调色与调色解码，同一处各取交界前后两格。18 和 35 帧周围的提梁和倒影连续。85 交界的全画面平均亮度差在九处中最大，0.1439 个码值，低于 121 帧的 0.2197。两次跨机器切换 96 和 120 的差为 0.0229 和 0.0134。水纹和灯的位移都能在交界两边接上。
- 三个可疑处先查提梁。分别对照[直编测量](../showcase/films/J90/source/surfaces/patches.json)、[印片测量](../showcase/films/J90/surfaces/patches.json)和[邻帧](../showcase/films/J90/surfaces/patches.png)。9 × 9 亮度窗对前后邻格均值的绝对差，篾丝的 95 分位 5.37 → 5.41，峰值 9.41 → 8.84。[94–101 原尺寸](../evidence/motion/comparison/J90/handle.png)上直出下印片。弧顶细线有轻微游动，转焦后渐软，没看见两道边。板石 95 分位 1.17 → 0.81，树皮 0.51 → 0.61。保留印片，未加重全局降噪。
- 第二处是第 128 帧的[局部运动峰值](../showcase/films/J90/review/motion.png)。亮线来自灯影边缘的水圈，向外扩开，右下石边没有同样的抖动。第三处是最后的 155 接缝。[151–158](../evidence/motion/comparison/J90/lantern.png)灯笼上细黑线在八格里横过灯罩，能向上接回柳梢。影子短时遮住灯面，和船头移动的方向分开。此处保留遮挡。百分位不排除局部纹理闪烁。

在已取回证据分支的干净输出目录重建，接缝程序直接读取已提交的片和回执。

```bash
scripts/cloud.sh scripts/reassemble.py J90 --to build/reel-J90R
scripts/print-take.sh build/reel-J90R build/screen-J90 build/graded-J90 evidence/jiangnan/J90/qa/trajectory.json evidence/motion/surfaces/anchors/J90-rgb.json R02 river-tea
scripts/cloud.sh scripts/seams.py J90 build/check-tea
scripts/cloud.sh scripts/take_pair.py build/reel-J90R build/graded-J90 build/handle.png 94 101 171 165 347 284
scripts/cloud.sh scripts/take_pair.py build/reel-J90R build/graded-J90 build/lamp.png 151 158 893 130 1081 286
```

### 茶席转焦与水面 · 全片峰值复查

![全幅变化最大时对应的局部，上排为直出，下排为 R02](../evidence/motion/reviews/J90/peaks.png)

沿用[六镜检查方式](motion.md#六镜成片检查)和[四项定位](../evidence/motion/reviews/J90/peaks.json)。第 121 帧右下水面，浅反光随视点退至画外。第 58 帧在焦外的暖灯倒影被水纹打散。第 128、129 帧主要是转焦后的雨圈扩开，金色半环离岸边几道暗波还有距离。原片已经有这些形变，R02 保留亮边，压低水色后右侧暗波的区分略弱。保留对焦在船灯的落点，不再把高反差雨圈当作去噪目标。

### 听雨桥 · 檐篷后露出的铜色

![上排 J82，下排 J134，101 到 106 帧](../evidence/motion/comparison/J134/crossing.png)

取云端渲出的 [101–106 帧](../evidence/motion/comparison/J134/crossing.json)和早版 J82 的同一时间，逐帧比较镜头、位姿、焦距、曝光、种子、采样与像素来源。先看领口向右侧延伸的青色袖片是否漏出，再看篷沿右侧橙色的小点、船后波纹与桨叶的交界。上排的蓝灰袖闪到亮雾中，下排是连续的褐色草束。颈侧深色属于头巾，留着这条暗边。

第 103 帧的[十条采样射线](../evidence/motion/comparison/J134/hand.json)中，(664,379) 和 (664,380) 落在橹柄上的淡竹，(658,382) 和 (660,382) 落在铜钉。离相机约 12.20–12.24 米。左侧 (653,383) 落在篷口压边，约 11.28 米。这里对比的是相邻视线上的距离。细亮点跟随橹柄运动，保留。针孔抽样不含景深和快门积分。

![同样的两条轨迹，106–111 帧](../evidence/motion/comparison/J134/lower.png)

[水下与艇侧](../evidence/motion/comparison/J134/lower.json)看得到倒影随水波断开，两版桨和船的相对位置没有可见的错位。受遮挡和低反差影响，深色桨叶入水处与倒影有少量粘连。复验旧的两镜券石对照表逐字节相符，裁图的 PNG 编码字节不同，解码 RGB 与旧图相同，摘要为 `d63de8b8c82683dd2f0e938c063753072eb4864b534cc248bd9a76c06e38eff8`。

~~~bash
scripts/cloud.sh scripts/take_pair.py build/reel-J82 build/local-J134 build/shoulder.png 101 106 552 309 684 439
scripts/cloud.sh scripts/take_pair.py build/reel-J82 build/local-J134 build/water.png 106 111 444 395 605 535
scripts/cloud.sh scripts/pick_surface.py checkpoints/J134.blend build/local-J134 build/near-handle.json 103 664,379 664,380 660,382 658,382 653,383 636,374 622,375 628,353 503,518 528,497
~~~

### 听雨桥 · 对齐拱肩和石券

在实际归档并回读的第 103 帧上重新发射六条相机射线。从[旧桥 J82](../evidence/motion/surfaces/anchors/J82-arch.json)到[蓑衣版 J134](../evidence/motion/surfaces/anchors/J134-arch.json)，相机记录通过核对。六个像素命中拱肩、券眉、三处合拢石或券石及扶栏，世界坐标差均为零。此处只验证取样位置，亮度变化还要看连续帧。

~~~bash
scripts/cloud.sh scripts/pick_surface.py checkpoints/J134.blend build/reel-J134 build/arch-samples.json 103 --repick evidence/motion/surfaces/anchors/J82-arch.json --matched-source evidence/motion/pilots/J82/source
cmp build/arch-samples.json evidence/motion/surfaces/anchors/J134-arch.json
~~~

### 东廊听雨 · 六段合成七秒

[放映 R02](../showcase/films/J133/river-stern.mp4) · [直出编码](../showcase/films/J133/source/river-stern-raw.mp4) · [两套回执](../showcase/films/J133/receipt.json) · [六段五处接缝](../evidence/motion/seams/J133/seams.json) · [八个固定位置](../showcase/films/J133/surfaces/patches.json)

![东廊七秒十二个时间点](../showcase/films/J133/review/time.jpg)

首帧船在桥心，柱与廊灯在右。船身转横，左岸的槛窗和枕河茶寮进入画面，片尾小舟和桥洞的暖色倒影分开。保留蓑衣版。1280 × 720，24 fps，第 1–168 帧，12 样、3 次反弹，沿原轨道移动 2.792 米，速度 0.179 至 0.736 米每秒。两片时码精确，曝光 0.561，位置和对焦距离偏差为零，旋转最大差小于 0.000017 度。两次解码均无整帧重复。

[五处接缝](../evidence/motion/seams/J133/cuts.png)各看前后两帧，按直出和展示交替排列。34、60、121 帧在灯下碎影，88、146 帧在银白水纹。146 的全屏平均亮度变化为 0.234 级，邻域中位数 0.066。仔细看尾部的两处冷光水面，波峰持续分开，暗部没有整块抬起。全片最大均值变化为 124 帧的 0.294 级，画面左下有浅色反光。

[四种峰值的五帧窗口](../evidence/motion/reviews/J133/peaks.png)同时看直出和展示。166 的帧间差集中在左岸横移的窗棂，165 的运动补偿残差集中在水面。第 35 帧的局部残差最高，恰在一次交接后，对照 33–37 帧，船灯倒影先窄后宽，灯影外的水纹和桥身连续。低采样下，倒影里仍有极细碎的亮点。不能把有运动的反光直接判成不连续。

### 石阶上的雨 · 第 105 帧

[踏垛测点](../showcase/films/J133/source/surfaces/patches.json)在出画前 111 帧可见，第 105 帧对前后两帧的 9 × 9 邻域平均亮度差为 9.45 级。整体曝光和石阶本身都没有关键帧切换。在同一份 J133 中保持运动模糊、相机、种子、采样、反弹、雾和水面不动，只关闭余雨网格，分别重渲右侧 160 × 216 像素。

![上排原始 103 至 107 帧。下排完整画面裁切、同设置局部重渲、隐藏余雨及四倍差分](../evidence/motion/comparison/J133/step105/step.png)

[重渲记录](../evidence/motion/comparison/J133/step105/run.json) · [采样和视角](../evidence/motion/comparison/J133/step105/frames.jsonl) · [带雨](../evidence/motion/comparison/J133/step105/wet.png) · [隐藏](../evidence/motion/comparison/J133/step105/hidden.png) · [四倍差分](../evidence/motion/comparison/J133/step105/difference.png)

中心在 (1257.681, 478.954)。原始 PNG 亮度 63.36，保留余雨局部重渲 63.29，关雨后 55.44。裁切重算与原图在全裁切区的通道平均绝对差为 0.55 级。两次重渲之间有 96 个像素的至少一个通道变化大于 10，阶沿上方两条倾斜短雨迹清楚分开。保留原图。此结论限于该位置和时间。

~~~bash
scripts/cloud.sh scripts/reassemble.py J133 --to build/river133-restore
scripts/cloud.sh scripts/rain_outlier.py build/river133-restore build/step105-test
scripts/cloud.sh scripts/seams.py J133 build/stern-joints
scripts/cloud.sh scripts/peak_strips.py showcase/films/J133 build/stern-pairs
~~~

### 桨声过拱 · 七段合成七秒

[原色](../showcase/films/J134/source/river-arch-raw.mp4) · [R04](../showcase/films/J134/river-arch.mp4) · [十二格](../showcase/films/J134/review/time.jpg) · [输入与输出配对](../showcase/films/J134/receipt.json) · [解码](../showcase/films/J134/decode.json)

七段归回 J134 的同一相机，1–168 各一张。1280 × 720，每秒 24 帧，曝光 0.561。[轨道](../showcase/films/J134/check.json)全程 5.147 米，速度 0.293–1.329 米每秒。片头桥字挨着树枝，灯光从桥洞里分离，片尾橹柄转向画面中部，右边的沿街檐口进入。柳叶仍会有细密的亮暗变化。没有重复帧。

![七个独立渲染段的相邻帧](../evidence/motion/seams/J134/cuts.png)

第 27、45、69、95、101、135 帧是新段起点。[六处接缝](../evidence/motion/seams/J134/seams.json)全画面均值差最大 0.1481 级。第 69 帧碰巧也是[光流回读](../showcase/films/J134/flow.json)补偿后全幅平均残差最高的一帧。检查[峰值前后](../evidence/motion/reviews/J134/peaks.png)，柳叶在天空前交迭，石栏依次离开叶丛，轮廓延续。第 165 帧的亮度变化最大，约 0.398 级。第 166 帧相邻画面平均差最大，6.099 级，均落在桥下倒影随水流偏移的位置。十个[材质样区](../showcase/films/J134/surfaces/patches.png)中亮窗在 165 帧也有跳变，局部峰值 6.804。保留细节并标注这一边缘。

![同一段拱肩，上中下为 J70、J82、J134](../evidence/motion/comparison/J134/arch.png)

[二十四帧六处复查](../evidence/motion/comparison/J134/arch.json)中取坐标 (789,254) 的 R04 亮度极差，原 J70 的 105.480 收到 J82 的 1.172，J134 为 1.268。图上 J70 石券有三角形亮斑，后两版保留石缝与暗部色温，三角亮斑消失。[J134 跟踪点](../showcase/films/J134/light/patches.png)和[原色复查](../showcase/films/J134/source/light/patches.png)独立留存。采用 J134。

[江南三镜原图归档](../showcase/delivery/#烟雨江南--504-张原图)时，脚本版本核对挡下了首次打包。J134 成片时调色代码已有整幅坐标裁切选项，J90、J133 沿用较早版本。保留两份实际用过的脚本，逐一核验源码摘要，用解压出来的对应脚本各重做一张，三镜的调色结果、原图和相邻帧记录都对上。各序列不依赖在线取帧。

~~~bash
scripts/cloud.sh scripts/seams.py J134 build/bridge-seams
scripts/cloud.sh scripts/peak_strips.py showcase/films/J134 build/bridge-peaks
scripts/cloud.sh scripts/bridge_review.py --output build/bridge-check.json --rgb build/bridge-check.png --final
~~~
