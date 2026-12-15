# 承霁殿 · 一间的拆解

承霁殿是为《雪落京华》设计的皇城主殿。下图从 [S10 单开间](snapshots/S10.json) 的同一批网格拆出构件，用正交相机、透明背景与三盏柔光灯实渲。剥掉覆雪和匾额，便于观察构件关系。层间空隙服务于拆解说明，安装位置以未移动的模型为准。

| 第一张 | 修正归组 | 板筒分开 |
|---|---|---|
| ![分组初稿](../evidence/studies/palace/small/bay.png) | ![装饰随椽移动](../evidence/studies/palace/b/bay.png) | ![筒瓦与板瓦分层](../evidence/studies/palace/c/bay.png) |

初稿的描金细点悬空，浅色高光盖住釉色，筒瓦叠在板瓦上难辨。先按原始高程与出檐距离重新归组，让椽花随飞椽、端饰随斗栱移动，同一面所有顶点必须同组。降低曝光后檐枋的蓝绿和金线分开，板瓦却仍像两层重影。第三张再调正交视点，拉开筒瓦与板瓦，隔扇略后退。石础和檐柱保持同轴。相机与位移有变化，三轮原件、边界和曝光见对应目录，早期试稿保留图证，重渲入口固定为第三张方案。

## 由下至上

| 层 | 设计选择 | 可核查的位置 |
|---|---|---|
| 柱础、檐柱 | 柱轴相隔约 6.18 m，石础自台面 8.10 m 起，朱柱上收，两端有箍 | [柱身和莲瓣](../scenes/v3/joinery.py) |
| 隔扇 | 门扇后退，先定槛与边梃，再排锦棂、绢心、兽面衔环和门簪。给檐下留过渡阴影 | [六扇门](../scenes/v3/joinery.py) |
| 额枋、雀替 | 两侧曲线收向柱身，矿物色底，中心团花和舒展的卷云让近景有停顿 | [彩画与木构](../scenes/v3/carpentry.py) |
| 斗栱、拽枋 | 柱头与跨中逐跳挑出。用斗、栱和纵横联系构件表现过渡，避免整条檐底成为单块暗带 | [分层与枋](../scenes/v3/carpentry.py) |
| 飞椽、瓦口木 | 出檐的椽头与檐口横向构件填实瓦口，单独保留椽端彩画 | [檐缘](../scenes/v3/roof.py) |
| 板瓦、筒瓦 | 凹面汇水，半圆瓦覆盖两行之间的接缝。下端用莲瓣瓦当与尖垂的滴水交替收边 | [曲面铺瓦](../scenes/v3/roof.py) |

此为镜头可见构造的原创设计，尺寸是模型坐标。未作实测考据和承重计算，图不用于施工。S10 局部试装只展示前檐一段，S11 起才扩展为整排，后续调整过重檐、脊线、匾额位置和材质。历史图参见[评审](production.md)与[参考边界](references.md)。

## 复核

在已验证的云端按[恢复方法](handoff.md)恢复 S10。运行以下命令，输出目录须为空缺目录以防覆盖旧帧。run.json 中给出原边界、相对位移和相机参数。split 取 0 可回看原位的可见构件，取 1 为拆解状态。

```bash
python3 scripts/restore.py S10
scripts/cloud.sh scripts/parts.py build/layers --height 1440 --samples 32
scripts/cloud.sh scripts/parts.py build/assembled --height 1080 --samples 24 --split 0
scripts/cloud.sh scripts/audit_frames.py build/layers build/assembled
```

## 高清实渲

| 保留原位 | 分层 |
|---|---|
| ![](../showcase/breakdown/assembled/bay.png) | ![](../showcase/breakdown/layers/bay.png) |
| 745×1080，24 样，76.11 秒 | 994×1440，32 样，89.84 秒 |

两图共用 S10 与正交视向，各自按边界取景。为展示构件剥离了殿身、墙体、相邻开间与背景。背面露空、隔扇居后和筒瓦层的缝隙可直接查看。列出的时间是有其他云端渲染并行时的单帧墙钟时间，不能按比例推算独占机器时的速度。原图包含透明通道。

[实物表面与同形试样](materials.md) · [主静帧](../showcase/stills/)

## 江南乌篷船 · 拆件与复装

取 [J56](snapshots/J56.json) 第 84 帧。东岸的廊柱与水面遮住了船底，剥离环境后才能看清搭板、舷边和桨的关系。[独立脚本](../scripts/skiff_study.py)在依赖图求值后把实际网格、材质、安装矩阵转到船身坐标。装配时保留船头灯、系绳和一筐橘子。七个空物体分别控制船壳与铆钉、舱骨与舷边、脚板与横凳、缆桩与提灯、弯弓与系帘、黑油篾席与里衬、长橹与舵枕。各组保留网格和材质可单独改。舟子、原场景的潮汐和橹的动作仍在母工程中。这里的分件表达设计关系，不能用作造船图。

|M03 初分|M04 扩间距|M05 复核款|
|---|---|---|
|![](../evidence/studies/skiff/first/skiff-48.png)|![](../evidence/studies/skiff/clear/skiff-48.png)|![](../evidence/studies/skiff/rigged/skiff-48.png)|

- M03 首次按临时包围盒求取景，检查时发现一侧超出 27.7%，在开拍前中止。改用重载后实顶点，同镜向、同布光，按装配与拆件联合外框确定正交比例。首图船骨与壳体叠、上边空、灯架离开系缆点过远。先拉开竖向间距。
- M04 撑篷弯弓能看到内外两层，绑绳与缆桩回到前板边。长橹上端擦着篷架、手把有一块肤色、船壳纵向仍密。以接触部位辨识为先。检查[角色源文件](../scenes/jiangnan/ferryman.py)和材质，名为“摇橹 · 把手”的网格实际是握住柄的手指。
- M05 排除手指前校验舟子肤色，将橹朝船尾再推 36.2 厘米、提高 10.7 厘米。篷和橹之间可见空隙，灯和绳没有脱离。装配图上方留空偏多，为了在同镜头中看到连续拆解保留这个间距。关键帧 1、7 原位，42、48 完全分开，24 fps。[复开检查](../evidence/studies/skiff/rigged/run.json)含 23 件原始网格、局部矩阵、位移、材质和边界，首尾最大安装误差均为 0，三帧最小画边余量约 3.5%。

### P9 第一次复盘 · M01–M05

[材质组图 M01 与 M02](materials.md)固定球体形状让侧光显出起伏，拆船 M03–05 固定方向看构件承接。保留同一帧的材质和网格，先在独立小工程复开核对，再收录高清图。后续答辩图要把船的挂灯和竹篾放回河道里看，避免分件图离开原画以后无法说明用途。

```bash
python3 scripts/restore.py J56
scripts/cloud.sh scripts/skiff_study.py build/skiff-compare --variant 3 --frames 1 48
scripts/cloud.sh scripts/skiff_study.py build/skiff-plates --variant 3 --width 1280 --samples 20 --frames 1 48
scripts/cloud.sh scripts/audit_frames.py build/skiff-compare build/skiff-plates
```

### 1280 × 1382 原图

|原位 · 第 1 帧|展开 · 第 48 帧|
|---|---|
|![船](../showcase/breakdown/skiff/skiff-01.png)|![船体拆解](../showcase/breakdown/skiff/skiff-48.png)|

[可编辑 Skiff](snapshots/Skiff.json) · [分件矩阵](../showcase/breakdown/skiff/run.json) · [出图记录](../showcase/breakdown/skiff/frames.jsonl)

两次 Cycles CPU 同机位各 20 样、4 次反弹。展开后能沿着船首提灯找见横桩和铜环，从船侧看到三段篷的搭接方向。输出保留透明通道，适合放在浅灰或米白纸色上。

[独立回读与像素核对](../showcase/breakdown/skiff/verify.json) · 从证据分支取回 2,660,201 字节的 Skiff.blend，与生成时的工程逐字节比对，重新打开后复核装配矩阵和外框。重渲第 48 帧 1280 × 1382，PNG 文件因元数据不同而摘要不同，四通道解码后差异 0 像素。只核验了这一个高清帧的逐像素重现。

```bash
python3 scripts/restore.py Skiff
scripts/cloud.sh scripts/skiff_view.py build/check-boat
scripts/cloud.sh scripts/audit_frames.py build/check-boat
scripts/cloud.sh scripts/verify_pixels.py showcase/breakdown/skiff/skiff-48.png build/check-boat/skiff-48.png build/check-boat/verify.json
```

## 让明间逐层展开 · M06–M09

从 [S10](snapshots/S10.json) 接续。旧图分别给出装合、拆散两端。两端独立取景，切换时比例会跳，檐下彩画难以追到所属构件，顶上两层瓦在展开前又几乎重合。先在一个可编辑场景里完成全部动作。按 [parts.py](../scripts/parts.py) 的高度和出檐距离拆分额枋与彩画，同一多边形所有顶点必须随同一个空物体移动。按来源核对 16 个原件拆为 19 块后的顶点数和面数，保留门框、额枋、斗栱、拽枋的倒角修改器。每层有独立集合、轴心和位移动画。时间轴为 48 帧，24 fps，前后各留六帧不动。

|M06 合拢|中途|展开|
|---|---|---|
|![底部留位](../evidence/studies/palace/motion1/bay-01.png)|![半程](../evidence/studies/palace/motion1/bay-24.png)|![末段](../evidence/studies/palace/motion1/bay-48.png)|

M06 试装保住了椽花、侧面的雀替和门扇，能分辨谁连着谁。几何位置未变，原来靠同一材质合批的细节改为随各自的层运动。下列对照均用 354 × 512，6 样，4 次反弹，透明通道保留。小图会丢失窄小金线，最后要看高清。

|同样的第 24 帧|展开后的第 48 帧|
|---|---|
|![移背光](../evidence/studies/palace/motion2/bay-24.png)|![移到侧面的背光](../evidence/studies/palace/motion2/bay-48.png)|

M07 板瓦中间的高光太白，筒瓦根部接近背景亮度，抬升中屋面和下层同步，缺少停顿。优先移灯。把后上方的圆盘灯移到侧面，扩大灯面、降功率，保留其他灯位和曝光。板瓦现在能看清一行行金色的凹面，底部偏暗，飞椽与斗栱之间的前后层次更清楚。保留。

|第 14 帧|第 24 帧|第 34 帧|
|---|---|---|
|![先起筒瓦](../evidence/studies/palace/motion3/bay-14.png)|![再提椽架](../evidence/studies/palace/motion3/bay-24.png)|![梁枋与隔扇离开](../evidence/studies/palace/motion3/bay-34.png)|
|![移近](../evidence/studies/palace/motion4/bay-14.png)|![跟随梁枋](../evidence/studies/palace/motion4/bay-24.png)|![逐渐拉开](../evidence/studies/palace/motion4/bay-34.png)|

M08 同步起落显得机械，中段瓦层交叠，门扇先于屋面抢眼。改成最高的筒瓦先抬起，下面各层依次延迟 2、4、6、9 帧，石础从开头向下退。第 24 帧的两层瓦交叠减少，柱头与额枋仍靠近原位。几何顺序更好读，前段仍偏下。

M09 前半段偏下、门格细、分件图最后要和印刷图接上。先改相机。正交尺度从 17.968 米放至 27.729 米，并同时沿相机局部竖向跟随屋顶和石础的中点，开头不再为尚未抬起的屋顶留出整片空白。[第 1 帧](../evidence/studies/palace/motion4/bay-01.png)隔扇、柱箍、椽花都比首版清楚。尾部回到既定全景，逐帧把每块网格投影回相机，最小留边约 3.53%。这组用来讲拆解顺序，尺寸对照仍看固定相机的 M08 与原件坐标。

```bash
python3 scripts/restore.py S10
scripts/cloud.sh scripts/bay_study.py build/follow --height 512 --samples 6 --variant 4 --frames 1 14 24 34
scripts/cloud.sh scripts/audit_frames.py build/follow
```

## M10 · 把分件放回展页

![乌篷船的第 24 帧，两种底色，以及第 48 帧的影片和展图](../evidence/motion/studies/skiff/handoff.png)

黑底看不清船底与橹梢，最后一格切回静帧时会有轻微锐度变化，透明细边在视频里容易混色。先确定底色。同一透明渲染分别覆在网页深灰与纸色上，暗色舱底和橹身在浅底分得开，篾条仍能看到亮面。影片用与展页相同的 #f4f0e7。右两格对照，展开件的相对位置一致，高清 WebP 上的舱骨更细。保留纸色和透明母版。

[七组构件的 48 帧位姿](../evidence/motion/studies/Skiff.json)从重新下载的 [Skiff.blend](snapshots/Skiff.json) 逐格求值。前 7 帧完全静止，42–48 帧也完全静止。中间 35 个帧间隔都发生真实运动。只渲第 7–42 帧的 36 张不同 RGBA，片头尾各延续 6 帧，未插帧。原件在 800 × 864、每像素 12 样、4 次反弹下渲出。[拆解片](../showcase/films/studies/skiff/skiff.mp4)按 24 帧/秒播放。[五格选帧](../showcase/films/studies/skiff/strip.png)从成片解码。首版 FFmpeg 输出没有保留原色和传递函数标记，已在滤镜输出明确设定，重编后 BT.709 三项、限幅、48 个时间戳和回读均通过。

### 第二次分件复盘 · M06–M10

明间先分出八层，移开高光，再调整升降次序，最后相机跟随。船的七组分件与明间沿用同样的浅底和独立时间轴。保持下载的工程可复开，讲解时先看合拢和交接，再停在展开图说明上下关系。第 42–43 帧的源图完全相同，但视频在最后一次切关键帧时有一次轻微的细节变化，继续对比编码位置。

```bash
python3 scripts/restore.py Skiff Mingjian
scripts/cloud.sh scripts/hold_check.py checkpoints/Skiff.blend build/Skiff-check.json
scripts/cloud.sh scripts/assembly_view.py build/Skiff-move --asset-id Skiff --frames 7:42 --width 800 --samples 12
scripts/cloud.sh scripts/assemble_study.py build/Skiff-move build/Skiff-check.json build/ship-skiff skiff
scripts/cloud.sh scripts/study_compare.py skiff build/Skiff-move build/print-check
```

复算时使用空的输出目录。study_compare.py 检查仓库内的实际发布片和同一批运动帧，需原图摘要吻合。不同环境重渲产生的 PNG 文件摘要可能变化，换机应先对照各自的日志与解码图像。

## M11 · 将最后一个关键帧提前一格

![上行 M10，下行 M11。停下、第一个静止间隔、最终帧](../evidence/motion/studies/skiff-lock/stop.png)

M10 的最后一个关键帧落在 43，上格刚停下，舱骨暗面的色阶跟着动了一次，开头第 7 帧有较轻的同类变化，逐帧定位又需要短的关键帧间隔。优先改关键帧。保留每一张源图、颜色转换和 CRF 14，将最长间隔由 6 格改为 9 格，在最后一张独立渲染的第 42 帧强制放关键帧。用 ffprobe 读出实值。图中依次为 42、43、48 帧，取旧片 42→43 变化最大像素附近的 188 × 144 区域，放大两倍。

舱骨没有跟着移动，两版本的轮廓差别很小。[解码记录](../evidence/motion/studies/skiff-lock/check.json)可以量到压缩变化。42→43 的 RGB 平均绝对差由 0.772774 降到 0.002276，变化像素从 214169 降到 573，局部单通道峰值从 35 增至 41。保留改后版本，片尾与[展图](../evidence/motion/studies/skiff/handoff.png)的接点另查。首版 983498 字节，[现版](../showcase/films/studies/skiff/check.json) 951742 字节。

```bash
# 先在空目录取回旧版本，再比较与最新版的真实时间戳、源图清单和静止区间
mkdir -p build/first-study
git archive 21ff641 showcase/films/studies/skiff | tar -x -C build/first-study
scripts/cloud.sh scripts/hold_transition.py build/first-study/showcase/films/studies/skiff showcase/films/studies/skiff build/hold-diff
```

## M12 · 明间从合到分

[看 2 秒短片](../showcase/films/studies/joinery/joinery.mp4) · [时序核验](../showcase/films/studies/joinery/check.json) · [可编辑工程](snapshots/Mingjian.json)

![随相机后退，瓦陇、板瓦、椽和斗栱依次离开](../showcase/films/studies/joinery/strip.png)

M09 的三张样图没覆盖瓦面刚分离的间隔、半程窗格的辨认和最后一格的接片。沿用 M11 的实测关键帧位置，在恢复的明间工程逐格渲染第 7–42 帧。先核对[两端的相机与分件矩阵](../evidence/motion/studies/Mingjian.json)，首尾各延续 6 帧。片长 48 帧，24 fps，706 × 1024，H.264 BT.709。第一处倾斜的金色亮面是上层筒瓦。两层黄瓦刚分开时还能看见中间一线深色，展开后两面齿口错开。半程朱柱与门格仍有一段叠在一起，结合站内拖动看最后 7 帧更容易辨认。保留收镜的高分辨率静帧。

![从左到右为半程深浅底、收镜解码和海报](../evidence/motion/studies/joinery/handoff.png)

[解码回查](../evidence/motion/studies/joinery/handoff.json)里收镜与高清透明原片在底纸上缩至同一规格，8 位 RGB 通道的平均绝对差为 1.8042，与页面 WebP 为 1.7089。第 42 帧和最后一帧的平均绝对差为 0.0004，峰值 42，少量压缩差仍在。网页首尾均使用浅纸，左图深色只用来看瓦口亮边与透明边界。

```bash
python3 scripts/restore.py Mingjian
scripts/cloud.sh scripts/hold_check.py checkpoints/Mingjian.blend build/Mingjian-check.json
scripts/cloud.sh scripts/assembly_view.py build/Mingjian-move --asset-id Mingjian --frames 7:42 --height 1024 --samples 12
scripts/cloud.sh scripts/assemble_study.py build/Mingjian-move build/Mingjian-check.json build/ship-bay joinery
scripts/cloud.sh scripts/study_compare.py joinery build/Mingjian-move build/joinery-compare
```
