# 雪落京华 · 材质与积雪

从 [S68 灯廊](snapshots/S68.json) 读取八套实际使用的 Blender 节点，原样附加到直径 410 mm 的同形样件。中央是连续凸面，周围有窄缝、花瓣起伏和转折边。凸面看光斑的宽度，窄缝看暗部，转折处看不同材质的轮廓。材料用的世界坐标保持原单位。圆板摆位改变取样位置，三盏棚灯有距离衰减，成图用于摄影比较，不是反射率的实验室测量。

![八套实物节点在同形试件上的采光](../showcase/breakdown/swatch-snow/Enamel.png)

[1536×864 原图](../showcase/breakdown/swatch-snow/Enamel.png) · [可编辑试样工程，约 1.4 MB](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/0febec81c03e9a8ea132abb98d4d54ecace824c5/evidence/v3/PaletteS.blend) · [节点清单与颜色设置](../showcase/breakdown/swatch-snow/run.json) · [帧参数](../showcase/breakdown/swatch-snow/frames.jsonl)

## 八个位置

| 顺序 | 材料和所在构件 | 实际处理 | 回到建筑看什么 |
|---|---|---|---|
| 上左 | [朱髹](../scenes/v3/rubbed.py) · 檐柱 | 在旧底漆和木纹上叠加竖刷痕，按纹路驱动 0.392–0.627 粗糙度和凹凸，清漆权重 0.116 | [改前](../evidence/v3/S63/C-lantern-0168.png)与[改后](../evidence/v3/S64/C-lantern-0168.png)左侧最宽的一笔反光 |
| 上中左 | [石绿](../scenes/v3/pigments.py) · 檐下彩画 | 横向木纤维、灰尘、擦痕分层。底漆粗糙度基准 0.572，保留一点表面反光 | [檐下](../evidence/v3/S21/Inside.png)梁枋与朱柱之间的冷暖差 |
| 上中右 | [琥珀釉](../scenes/v3/pigments.py) · 筒板瓦 | 色相随烧制斑变化，以小孔和细疵扰动法线，清漆权重 0.361，保持非金属 | [原瓦](../evidence/v3/S22/Tile.png)与雪交界的反射。极近处的坐兽另用了[积釉和开片](../scenes/v3/kiln.py) |
| 上右 | [炉铜](../scenes/v3/censer.py) · 镂空炉腹 | 金属度 0.798，烟熏与局部青绿共用遮罩，细孔沿竖向压缩 | [透雕后的炉腹](../evidence/v3/S29/Vessel.png)，暗部和残留金褐色的分布 |
| 下左 | [金砖 · 黛](../scenes/v3/landing.py) · 檐下铺地 | 三套相邻石色之一。独立大尺度的湿斑改变粗糙度，低值 0.18、高值 0.648 | [路面](../evidence/v3/S65/C-lantern-0084.png)靠柱与积雪之间的断续反光 |
| 下中左 | [青白石](../scenes/v3/pigments.py) · 台基石作 | 石英斑点、不同尺度的凹坑和干湿分层，阴面留灰 | [栏杆和踏步](../evidence/v3/S24/Steps.png)比雪略暗，边缘有硬转折 |
| 下中右 | [初凝 · 河冰](../scenes/v3/ice.py) · 岸边 | 距离场产生不均匀裂线，近表层霜斑与气泡扰动反射 | [桥岸](../evidence/v3/S28/Water.png)仍露出一部分水道 |
| 下右 | [snow](../scenes/v3/drifts.py) · 雪皮 | 次表面权重 0.026、尺度 9 mm。噪声将大面积背风灰、硬壳和细粒分开 | [台阶](../evidence/v3/S26/Steps.png)中央露石，[榆枝](../evidence/v3/S25/Elm.png)粗处有雪脊 |

## 形体和表面分别解决什么

纹理不能修复漂浮的台阶。关掉材质和氛围，仍应看到瓦的凹面、檐口的厚度、栏板与石阶的承托。门边黑块的问题来自两条压边在同一个平面上，灯穿柱的问题来自没有按开间让出雀替的位置。

| 改前 | 改后 | 几何调整 |
|---|---|---|
| ![压条重叠](../evidence/v3/S22/Knocker.png) | ![压条收短](../evidence/v3/S23/Knocker.png) | 门裙边缩短 38.2 mm，去掉共面交叠 |
| ![悬边](../evidence/v3/S25/Street.png) | ![道牙侧面](../evidence/v3/S26/Street.png) | 填实道牙，通行区露出石面 |
| ![旧灯位](../evidence/v3/S27/Gallery.png) | ![按柱网定位](../evidence/v3/S28/Gallery.png) | 依照开间和灯冠半径重排，留下雀替余量 |

近处积雪使用有厚度的网格。扫过的路径、背风的柱脚与阶石各有边界。远屋沿用独立的[坡面程序](../scenes/v3/outer_snow.py)，中轴片中另对十片屋面作[差异调整](../scenes/v3/snowpatch.py)。这套做法是为指定镜头控制形状，没有求解整片皇城的积雪物理。灯廊近景、远眺与坐兽插镜分别保留各自版本。

## 三张试样

| 初试 | 同光换型 | 只调曝光 |
|---|---|---|
| ![](../evidence/studies/palette/v1/Enamel.png) | ![](../evidence/studies/palette/v2/Enamel.png) | ![](../evidence/studies/palette/v3/Enamel.png) |

各轮用 640×360、8 样、5 次反弹和同一个随机种子。第一张的外圈过浅，雪高光接近白板，铜和金釉在照灯处略显类似。第二张在中间隆起和唇口之间做凹槽，把十六片外瓣抬起，暗缝已经能读，铜斑也与金釉有所区别。雪和离灯较近的瓦釉偏亮，灰石的差别靠近小图的分辨限。第三张只改相机曝光，从 +0.013 EV 收到 −0.365 EV，保留了雪面亮部，代价是炉铜下半面更暗。留第三张的布光与型面。高清版可见石绿颜料中的浅色擦痕、树脂状的暖釉高光、铜表面的深浅绿蚀斑、青白石的细孔。雪面较柔，仍有浅浅的凹凸，边缘颗粒在小图中难辨。

试样由脚本 `scripts/swatches.py` 独立生成，没有把原建筑重新上色。以下命令可在授权云端用已恢复的 S68 复查。

```bash
python3 scripts/restore.py S68
scripts/cloud.sh scripts/swatches.py build/relief --variant 3 --width 1536 --samples 20 --save
scripts/cloud.sh scripts/audit_frames.py build/relief
```


### 工程自包含与复开

首次打包后发现八个 `library_weak_reference` 指向 S68，虽然材质已经附加，仍未通过独立复开的路径检查。重新复制八个本地材质，对照节点类型和每一条输出、输入的连接，再保存试样。复开未发现外部路径。[正式工程](snapshots/PaletteS.json)为 1,398,181 字节，已在独立 Git 对象库回读核验。用回读的文件重渲 640×360 第三版，PNG 封装的摘要有差异，[解码 RGB 逐像素相同](../showcase/breakdown/swatch-snow/replay.json)。

```bash
python3 scripts/restore.py PaletteS
scripts/cloud.sh scripts/plates.py checkpoints/PaletteS.blend build/recheck --mode beauty --width 640 --frame 1 --samples 8 --bounces 5 --no-blur
scripts/cloud.sh scripts/verify_pixels.py evidence/studies/palette/v3/Enamel.png build/recheck/Enamel.png build/check-swatch.json
```

## 江南 · 从粉墙到茶案

直接从 J80 复制一组建筑、器物与船体材质，保留它们在原工程里的节点、连接和尺度。将材质分别赋给同一件直径 41 厘米、带十六瓣浮雕的试样。与雪景共用基座，八种材质按原样呈现，真实瓦缝、篾丝和刻柳仍要回到瓦面、船篷和壶身看几何。

|上排从左到右|下排从左到右|
|---|---|
|石灰白垩，白墙的竖向水痕|乌篷 · 油篾2，篾片受潮的油膜和交叉纤维|
|小青瓦 · 黛，封火墙和两岸坡顶的一档灰瓦|蓝印花布 · 靛青，布帘的底布|
|浸润石 · 2，低处常湿的驳岸与苔痕|提梁 · 紫砂，茶室器物的陶土色|
|旧杉 · 扇梃，门窗立梃的竖纹与湿光|茶罐 · 影青，釉面茶罐的底色|

|M01 · 雪景棚光|M02 · 侧向长光|
|---|---|
|![棚光](../evidence/studies/palette/r1/Enamel.png)|![侧光](../evidence/studies/palette/r2/Enamel.png)|

M01 取雪景第 3 版灯位、曝光和造型换一组原材质。瓦与油篾乍看都是黑亮色，靛蓝布面中部与周边反差小，漆木左边的纹路被宽高光盖住。M02 减少三盏柔光的功率，加一盏很低的长条形侧光，其他维持 768 × 432、8 样、5 次反弹、种子 731、曝光 −0.365 EV。瓦上出现较平滑的弧线，乌篷左上亮区能看到暖褐与深黑相间，湿石的绿点连成群。影青釉下半圈更暗。取 M02，保留两档试验。色泽受到灯光和坐标影响，不能直接当作建筑表面的纯反照率。

![江南原材质与侧光](../showcase/breakdown/swatch-river/Enamel.png)

1536 × 864，20 样，5 次反弹。[正式工程](snapshots/PaletteJ.json) 1,400,536 字节。独立对象库回读后，按 M02 的原始设置复拍 768 × 432，和 M02 初次输出的 331,776 个像素[逐一相同](../showcase/breakdown/swatch-river/replay.json)。高清图里瓦面高光连续平滑，油篾高光内有小片深浅变化。旧杉同时有浅竖纹与湿亮层，靛蓝织物大面积是窄小明暗丝。紫砂和影青的主要差别来自底色与粗糙度，这两项未加额外微观划痕。

```bash
python3 scripts/restore.py J80 PaletteJ
scripts/cloud.sh scripts/swatches.py build/river-colours --base checkpoints/J80.blend --id PaletteJ --variant 4 --width 1536 --samples 20 --save
scripts/cloud.sh scripts/plates.py checkpoints/PaletteJ.blend build/river-sample --mode beauty --width 768 --frame 1 --samples 8 --bounces 5 --no-blur
scripts/cloud.sh scripts/verify_pixels.py evidence/studies/palette/r2/Enamel.png build/river-sample/Enamel.png build/check-sample.json
```
