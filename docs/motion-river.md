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
