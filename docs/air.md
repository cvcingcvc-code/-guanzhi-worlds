# 柳梢的青边 · 逐样计算空气透视

## K01 · 雾量何时求平均

东廊原片 155 帧柳梢有高频跳点，听雨桥栏板上方的天空发白，远山和枝干交界有青色脏边。先找最显眼的逆光柳梢。保留原场景、12 样、分辨率、种子、光线与调色前的相机。一次 Cycles 渲染同时写出同一幅无合成画面、旧雾量、新雾量、命中率和两张合成图。局部渲染时自适应降噪的边界可能和原整幅渲染不同，逐张比较时使用这次渲染中的两个输出。

|同一渲染的输出|J56 第 155 帧，每格 448 × 192，左上角 320、0|
|---|---|
|原合成|![旧雾](../evidence/jiangnan/air/K01/old-0155.png)|
|新合成|![新雾](../evidence/jiangnan/air/K01/weighted-0155.png)|
|原雾量|![原雾量](../evidence/jiangnan/air/K01/previous-0155.png)|
|新雾量|![新雾量](../evidence/jiangnan/air/K01/alpha-0155.png)|

[无雾画面](../evidence/jiangnan/air/K01/clean-0155.png)上叶片完整。[几何覆盖率](../evidence/jiangnan/air/K01/hit-0155.png)半黑半白的位置正是雾量的异常峰。这里的灰度图经过显示变换，只看形状，不按灰度反推数值。原工程将世界的线性 Mist 通道乘回 2030 米，再将扣除 5.86 米近区后的正距离 d 映射成 `1 − exp(−0.01854 × d² / (d + 49.66))`。在密叶和天空交错处，一个像素中部分样本对着天，部分落在十几米外。先平均距离，可能得到几百米。此时雾量几乎为一，天空淡出又尚未开始。叶片因此被雾的颜色盖掉。

保留原消光曲线。通过 Blender 自定义数值输出通道 AOV 逐条相机光线记录雾量与表面覆盖率，天空按未命中部分补回原有 8% 雾色。排除雨丝等空气特效，不把它们当成遮挡后方全部几何的墙。光照、材质表面输出和雾色都未改。最后仍按估计出的平均雾量混合整像素的成像颜色。它没有逐路径计算雾中散射，也没有校正一个像素内雾量与亮度的协方差。远山交叠处仍有少量破碎的叶尖，下一步专查。

|同法检验听雨桥 J82，第 84 帧，704 × 396，7 样|结果|
|---|---|
|![原始](../evidence/jiangnan/air/K01arch/old-0084.png)|原顶栏开口和瓦线青边明显，柳树右缘过白|
|![样本](../evidence/jiangnan/air/K01arch/weighted-0084.png)|叶尖与拱顶轮廓变细，背景暖窗和船体暗部仍在，保留|

[东廊记录](../evidence/jiangnan/air/K01/run.json) · [听雨桥记录](../evidence/jiangnan/air/K01arch/run.json) · [脚本](../scripts/ray_mist.py)。两次渲染均完成六个通道的文件核验，退出时 Blender 报告两个未释放内存块合计 0.000130 MB，进程正常结束。单帧不能据此推断连续 168 帧的变化。

```bash
scripts/cloud.sh scripts/ray_mist.py checkpoints/J56.blend build/restudy-arcade
scripts/cloud.sh scripts/ray_mist.py checkpoints/J82.blend build/restudy-bridge --frames 84 --width 704 --crop 0 0 704 396 --samples 7
```

## K02 · 让雾色跟随叶片

K01 恢复了对天的柳梢，叠在远山前的小枝却仍有明显杂点，右下檐脊有亮锯齿，窗缝里的灯色也被雾量影响。尝试把每次相机命中的雾量直接乘在该次命中的着色结果上。保留原材质，加入只对相机方向起效的混合，未命中的天光部分仍由合成接回。

|逐样雾量，再混合像素|着色时逐次混合|
|---|---|
|![估计](../evidence/jiangnan/air/K01/weighted-0155.png)|![逐次](../evidence/jiangnan/air/K02/ray-0155.png)|

同一个工程、帧、裁切、种子和曝光。山前青色碎块减少，原檐脊的亮点收束，叶子显得略软。需要重新渲染，材质变化也改变了采样过程，不能把两图逐个像素相减当作只有雾色的差异。计算出现副作用。加入的颜色端口让原本不会发光的物件也有机会参与光源树构建。进程峰值从 1942.57 MiB 上升到 3781.34 MiB。[第二次渲染日志](../evidence/jiangnan/air/K02/frames.jsonl)。把雾量公式集中到同一个可编辑着色器节点组，后续检验两条路径。

## K03 · 八帧逆光柳

K02 未解决灯光计算，K01 还需确认跳变幅度、细叶的保留及局部暗化。固定 J56 的第 151–158 帧，每帧只渲原画面左上角 320、0 起的 448 × 192 区域。每次向新的雾量组和原合成同时送入同一幅 12 样的 Cycles 成像。第 155 帧六张 PNG 的解码 RGB 均与 K01 相同，包括原始光照和两种雾量。文件中另有时间等信息。

![第 151 至 158 帧，原来](../evidence/jiangnan/air/K03track/old.png)
![第 151 至 158 帧，更新后](../evidence/jiangnan/air/K03track/weighted.png)

青白虚边消退，亮天里的叶尖在移动中能沿枝条追下去。下方建筑边有些细叶仍被空气颜色淹没。用同一份未加雾的连续影像估计两侧光流，回投两版邻帧。对图示 224 × 128 中间内收 8 像素的区域，按中心帧灰度与两侧配准灰度均值的差值绝对值统计。六次平均值的中位数从 6.828 降到 5.149，差大于 25 码值的像素占比从 6.10% 降到 1.93%。这只是第二到第七格的局部结果，遮挡、风、景深和插值都会计入。[原始记录](../evidence/jiangnan/air/K03/frames.jsonl) · [逐帧统计](../evidence/jiangnan/air/K03track/tracking.json) · [核对脚本](../scripts/willow_review.py)

## K04 · 只采样原有光源

优先检查 K02 改动是否意外改变间接照明，再看檐脊、柳条。递归检查材质中的发光节点和 Principled 发光强度、颜色，已有发光材质保留原采样设置。只有因相机雾色引入新端口的其余材质关闭发光面直接采样。第 155–157 帧重新实算，峰值 1930.37 MiB。[逐帧日志](../evidence/jiangnan/air/K04/frames.jsonl)。不以耗时断言效率，几次计算都和整片渲染共享 CPU。

|第 155 帧|第 156 帧|第 157 帧|
|---|---|---|
|![柳梢一](../evidence/jiangnan/air/K04/ray-0155.png)|![柳梢二](../evidence/jiangnan/air/K04/ray-0156.png)|![柳梢三](../evidence/jiangnan/air/K04/ray-0157.png)|

比上一种方案，柳枝遮住山的位置没有大块青色亮片，远屋的翘角更完整。白墙和侧窗压暗程度接近，最细的叶子仍会随去噪出现软化。下一轮看全画面中的灯、拱后和船身变化。

```bash
scripts/cloud.sh scripts/ray_mist.py checkpoints/J56.blend build/ray-emission --premix
scripts/cloud.sh scripts/ray_mist.py checkpoints/J56.blend build/ray-eight --frames 151 152 153 154 155 156 157 158
scripts/cloud.sh scripts/willow_review.py build/ray-eight build/ray-tracked
scripts/cloud.sh scripts/ray_mist.py checkpoints/J56.blend build/ray-surface --frames 155 156 157 --premix --keep-lights
```

## K05 · 全幅取舍

升到全幅检查窗格、斗笠、船篷轮廓。优先排除局部的柳枝改善伤到主角的可能。两组均用第 84 帧、704 × 396、7 样、3 次反弹、种子 3527。两列都用真三维求值。光照和取景相同，右侧改变了材质通路，所以随机采样的光路和降噪条件会有差异。

|只增加雾量通道|相机着色阶段混合|
|---|---|
|![拱下左](../evidence/jiangnan/air/K01arch/weighted-0084.png)|![拱下右](../evidence/jiangnan/air/K05/ray-0084.png)|
|![东廊左](../evidence/jiangnan/air/K05base/weighted-0084.png)|![东廊右](../evidence/jiangnan/air/K05river/ray-0084.png)|

放大比较，右版远山交界更柔和，但后巷窗口附近多出明灭细线，船夫斗笠的尖顶和斗笠右沿比左侧软，篷架亮边也更模糊。左版的船、桥洞、远处牌楼和暖窗更稳。保留左版。现阶段不把拍摄相机专用颜色接到材质表面。两版都保留手工设定的原雾色曲线，不改变时间、镜头或航线。

```bash
scripts/cloud.sh scripts/ray_mist.py checkpoints/J82.blend build/arch-premix --frames 84 --width 704 --crop 0 0 704 396 --samples 7 --premix --keep-lights
scripts/cloud.sh scripts/ray_mist.py checkpoints/J56.blend build/stern-weight --frames 84 --width 704 --crop 0 0 704 396 --samples 7
scripts/cloud.sh scripts/ray_mist.py checkpoints/J56.blend build/stern-premix --frames 84 --width 704 --crop 0 0 704 396 --samples 7 --premix --keep-lights
```

## 雾量第一轮五次复盘 · K01–K05

两个原镜头的柳梢、栏板、瓦线都出现过异常浅边。K01 与 K03 找到并隔离非线性消光引起的边缘跳变，逐帧点位资料和无雾图都保留。K02 与 K04 的相机着色路线虽有局部优势，仍会改动表面路径，保留代码作对照。K05 将权重通道定为新片路线。代价是需要重出使用本合成的画面，无法从旧 PNG 精确分离各深度的样本。J90 使用独立的茶汽和焦外雾量逻辑，不将它套到这套配置中。

J91 从 J56、J92 从 J82 直接继承镜头。恢复原版后按下列命令生成新文件，旧版和新工程的同名帧不能混放。各材质中新增两个数值输出，在同一份“从水面到远山”节点组内修改透视。合成器保留原始 Mist 分支，便于 A/B 检查。改雾色时同时检查天光混合与两支的颜色常量。

```bash
scripts/cloud.sh scripts/river.py build/arcade91 J-stern --id J91 --revision 91 --sky brook --base J56 --frames 84 --width 704 --samples 7 --bounces 3 --save
scripts/cloud.sh scripts/river.py build/arch92 J-archway --id J92 --revision 92 --sky brook --base J82 --frames 84 --width 704 --samples 7 --bounces 3 --save
```

## 双工程回读 · 同尺寸复核

从证据分支还原两份独立可编辑文件，校验路径和原版 SHA，再按相同参数复开。704 × 396 第 84 帧的[东廊](../evidence/jiangnan/J91/J-stern.png)与[听雨桥](../evidence/jiangnan/J92/J-archway.png)逐点等于 K05base、K01arch 对应的 weighted 帧。两份工程均无外链依赖。对照[原始记录及核对结果](../evidence/jiangnan/air/reopen.json)，相机、船路、柳梢、雨丝、摇橹、尾波、系泊，以及过桥的斗笠轮廓与净空，共 16 份检查在相同投影设置下全部相符。轨道与桨位所用原始文件摘要也与[声音母带](../showcase/films/soundtrack/wind.json)一致。

检验第一次停在东廊的取景余量。原 J56 存成 608 × 342，新工程为 704 × 396。两者算得的左界为 0.2248383203 与 0.2248382916，逐帧投影取七位小数后的最大差折合 1920 画面 0.000192 像素。保留[新尺寸结果](../evidence/jiangnan/J91/qa/voyage.json)，只把 J91 的检查用投影宽度改回 [608](../evidence/jiangnan/J91/qa/voyage-608.json)，168 帧画幅余量与轨迹均精确复现。工程文件没有改动。

```bash
python3 scripts/restore.py J91 J92
scripts/cloud.sh scripts/voyageqa.py checkpoints/J91.blend build/align-608.json --frame-guide --guide-width 608
scripts/cloud.sh scripts/air_verify.py build/air-compare.json
```

## K06 · 东廊 1080p 复查

原高清图中柳丝顶端苍白，塔脊有重影，靠右的檐角带锯齿。先比较分离雾量后的柳叶。J56、J91 同取第 84 帧，36 样、4 反弹、同机参数、R02，左原右新。以下每格 384 × 188，不做放大与降噪。

![柳丝、塔尖和蓑衣，左 J56 右 J91](../evidence/jiangnan/air/prints/K06.png)

枝梢重新落回深青，逆光细叶可以顺着枝条追到末梢。塔尖从两侧深浅线变成一道轮廓，右侧檐瓦不再有亮点。枝条在暗瓦处显得更软。斗笠依然能看见竹筋，撑篷的弧线和帽顶的距离没有变化。取 J91。

## K07 · 过桥 1080p 复查

原桥栏的白斑最亮，栏板圆孔有锯齿，天空旁的柳叶有青边。先看栏杆。J82 和 J92 同一机位，同样 36 样、4 反弹，用 R04。

![桥顶、匾额与舟子，左 J82 右 J92](../evidence/jiangnan/air/prints/K07.png)

第二行的圆孔内缘连续，顶栏和望柱之间不再有一道青线，右起「听雨桥」笔画和两侧的椭圆刻边留下来了。石榴头边缘比前一版柔。桥下蓑衣的暗部没有被提亮，仍然把人当作一块逆光剪影。取 J92。两组工程分处两台已授权云执行器，固定 Blender 版本、参数和种子。以画面判断取舍，不能把所有色差都归于一个节点。

[两次原图与展示版的 SHA 和坐标](../evidence/jiangnan/air/prints/check.json)。复核用 `scripts/cloud.sh scripts/air_prints.py build/print-data`。两张新原图墙钟 1832.018 秒与 1928.719 秒，同期另有多项制作，不能与独占机器比较速度。
