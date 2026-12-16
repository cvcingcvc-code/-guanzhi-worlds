# 回望水巷 · 南岸

[江南主线](jiangnan.md)选了前景的灯、船与桥洞。主镜头都朝北，从这些角度看不清转弯后的两岸高差。用同一处河湾向南看，在屋顶、白墙和桥的关系里寻找另一幅静帧。保留 J91 原工程及三条正在输出的运动轨道，以下均为独立分镜。

## J93 · 沿弯水寻找视点

东廊正前方的雾和桥挤在一起，茶席画面只给水面留了一角，白墙没有形成轮廓。先处理最后一点。沿弯水试五个视点，相同第 84 帧、496 × 279、4 样、3 反弹。在 [J91](snapshots/J91.json) 内复用同一份北向航道和双通道雾量。

|机位|观察|
|---|---|
|[桥南瓦上](../evidence/jiangnan/J93/J-rooftop.png)|柳干压住石桥的左半面，两侧山墙都被切掉。|
|[桥顶朝北](../evidence/jiangnan/J93/J-headland.png)|弯水第一次明显，但近岸瓦房在右侧贴边，中间水面太空。|
|[弯心朝北](../evidence/jiangnan/J93/J-turn.png)|近瓦占了右下近四分之一，灯窗对着大块水，左岸生活物太少。|
|[北岸俯拍](../evidence/jiangnan/J93/J-rainwall.png)|两侧屋檐框住石桥，下方河面适合放船。留作俯视参照。|
|[河湾回望](../evidence/jiangnan/J93/J-cove.png)|灯窗引出东侧层层叠起的粉墙，桥洞里只有半条船，桥上露出块状旧远景。保留。|

## J94 · 船灯从哪儿进入

桥前缺运动，北岸缺近景，原船只在桥洞里露出半片。先将船沿原弧长轨道移动到 −15.862 米，连带船尾迹、橹叶入水扰动和舟子，不拉伸时间。[雨墙同角度](../evidence/jiangnan/J94/J-rainwall.png)中船灯把视线引向桥洞，代价是船尾和人被截在下沿。向高处后退看[近瓦](../evidence/jiangnan/J94/J-tiles.png)、[上游](../evidence/jiangnan/J94/J-upriver.png)和[弯心上空](../evidence/jiangnan/J94/J-bight.png)。桥两侧粉墙有了前后，仍只能看见船头，南岸直排窗在高处越来越明显。放弃继续升高，保留船路，转向较低的河湾。

```bash
scripts/cloud.sh scripts/river.py build/shores J-rooftop J-headland J-turn J-rainwall J-cove --base J91 --revision 93 --width 496 --samples 4
scripts/cloud.sh scripts/river.py build/high-bank J-rainwall J-tiles J-upriver J-bight --base J91 --revision 94 --width 496 --samples 4 --station -15.862
```

## J95 · 转弯的岸线

前几次升高使屋脊占到了画面中央，远窗像一堵墙，船还被截了一半。先把船、人、橹影放回画内。用 J94 的同一路径与第 84 帧，和 J93 比较。

|原船位|船灯移到桥前|
|---|---|
|![旧位](../evidence/jiangnan/J93/J-cove.png)|![新位](../evidence/jiangnan/J95/J-cove.png)|

右幅能顺着左侧粉墙向右读到灯笼，视线再移到船。窗后有光，近埠的石阶也留住了。比较[正对桥孔](../evidence/jiangnan/J95/J-oxbow.png)、[偏西檐下](../evidence/jiangnan/J95/J-north.png)和[更紧焦段](../evidence/jiangnan/J95/J-lintels.png)。第二个机位近柱和前檐太重，第三个在下沿截掉橹，先留 J-cove 和 J-oxbow。

回到 J-cove 复建相同场景、相机、焦距、船和帧号，[测 13 条针孔射线](../evidence/jiangnan/J95/hits.json)。右侧天空之下 328、69 和 349、72 两条正好落在南岸联排窗，距摄影机约 64 米。上方 344、55 落在同一物件的瓦面。左上 102、55 则落在正对镜头的东六房粉墙上，距镜头 20.01 米。沿用原场景材质，先调整更显眼的远岸。

## J96 · 南埠茶棚

桥后楼顶齐平，灯窗像矩形开孔，天际线空白。先改南岸。将原来的远景单体留在文件内、在此分镜隐藏。按河岸错开八座小楼与茶棚，临水设柱，出挑的坡顶让墙面有深浅。后面复用三个山体网格，转向水巷南侧。其余物件、曝光、同一雾量节点、船路和时间不变。

|原版|南埠|
|---|---|
|![旧河湾](../evidence/jiangnan/J95/J-cove.png)|![南岸新屋](../evidence/jiangnan/J96/J-cove.png)|
|![旧正桥](../evidence/jiangnan/J95/J-oxbow.png)|![远灯入拱](../evidence/jiangnan/J96/J-oxbow.png)|

远屋的坡线和亮窗有了错位，屋顶落在前后两层，第一组桥拱内多了断续的灯影，岸后不再是一面白屏。但新山在第一组冲出上边，在第二组几乎占满天空。保留水埠，继续降低南岭。

```bash
scripts/cloud.sh scripts/river.py build/j95audit J-cove J-oxbow J-north J-lintels --base J91 --revision 95 --width 496 --samples 4 --station -15.862
scripts/cloud.sh scripts/recce.py evidence/jiangnan/J95 J-cove build/cove-recheck.json 28,43 102,55 104,112 166,187 328,69 349,72 344,55 310,54 342,31 270,95 389,115 450,144 241,266
scripts/cloud.sh scripts/river.py build/j96audit J-cove J-oxbow --base J91 --revision 96 --width 496 --samples 4 --station -15.862
```

## J97 · 把天还给白墙

J96 新山压顶，东六房白墙太整，船和拱仍有同心感。先处理山线。只改新复制的三块山网格的转向和垂直比例，分别降至 59%、65%、68.8%。[河湾](../evidence/jiangnan/J97/J-cove.png)左侧的马头墙重新能和天空分开，山凹承接茶棚的坡顶。[正桥](../evidence/jiangnan/J97/J-oxbow.png)最高处仍顶着上边，右侧建筑暗，船与桥在同一轴上。选前者，补东六侧墙。重现时将 J96 命令的版本改为 97，另指定空目录。

### 反向取景第一次复盘 · J93–J97

船原来在桥后，只露半边篷。先升高再后撤会截掉船尾。J95 放低后，画面两侧从近处窗口和埠头读到桥洞，又能看到船。通过射线定位旧简模后，临水茶棚比一排窗更能延续住宅沿岸的层次。J97 留足亮天，保留该高度。接下来把精力放在画左大墙、近岸和手摇橹的行进方向。三架主运动相机不随这项试验变化。

## J98–J99 · 八瓣花窗

J97 东六房粉墙空白，檐线切向墙心，侧光下窗和瓦的深浅相近。按这间房自己的局部坐标复用原八瓣花窗做法，在灰砖套内排八个木圈与中间十字棂。第一版居中，半径 0.643 米，偏深的窗纱不另加光源。

|角度|J98|J99|
|---|---|---|
|河湾|![近檐切窗](../evidence/jiangnan/J98/J-cove.png)|![檐尖与窗分开](../evidence/jiangnan/J99/J-cove.png)|
|正桥|![截到窗边](../evidence/jiangnan/J98/J-oxbow.png)|![刚好纳入画幅](../evidence/jiangnan/J99/J-oxbow.png)|

J98 能读出木棂，但是整圈被屋檐切掉，下方一排花格发黑，正桥上只见一弧。先保证看得见。J99 调整至 0.524 米，向河一侧移 1.235 米，抬高 77 毫米。河湾中整圈与檐尖分开，靠近檐线处的粉墙仍可以看到雨水痕迹。正桥左缘仍挤。保留 J99。

## J100 · 从船尾转到船侧

原来离橹太近，船仍然顺着镜头中线，桥后的新楼顶正贴着船灯。先平移机位看船舷。船、橹、风、雾量和花窗都不动。

|试片|观察|
|---|---|
|[东埠](../evidence/jiangnan/J100/J-forebay.png)|斗笠从暗篷里抬出来，船首离开圆拱中心。代价是左边挡住山墙，右上只见半排亮窗。|
|[东岸后撤](../evidence/jiangnan/J100/J-downstream.png)|摇橹和左侧灯影都能看见，圆窗重新被左框切掉，视线被亮墙吸走。|
|[西岸](../evidence/jiangnan/J100/J-marsh.png)|临水灯窗回到完整画幅，但船尾与桥洞同心，橹杆被下沿截断。|
|[贴水侧后方](../evidence/jiangnan/J100/J-starboard.png)|船夫、舱灯和水里的橹最明白。石拱与柳干贴近，右岸上层牖扇显得单薄。单独留作近景参照。|

```bash
scripts/cloud.sh scripts/river.py build/j98check J-cove J-oxbow --base J91 --revision 98 --width 496 --samples 4 --station -15.862
scripts/cloud.sh scripts/river.py build/j99check J-cove J-oxbow --base J91 --revision 99 --width 496 --samples 4 --station -15.862
scripts/cloud.sh scripts/river.py build/j100check J-forebay J-downstream J-marsh J-starboard --base J91 --revision 100 --width 496 --samples 4 --station -15.862
```

## J101 · 把橹尖留在水上

贴水能看清船夫，但失掉了近处街巷、对岸石阶和花窗。先把拍摄位置移上东岸，在相同船位、帧、天气下以 35.12 毫米左右重排两岸。选[瓷白](../evidence/jiangnan/J101/J-porcelain.png)。船从下方偏右指向桥下的水路，粉墙与远处小窗有三层距离，檐角下能看见完整花窗。[停泊](../evidence/jiangnan/J101/J-moor.png)截掉橹尖，[家书](../evidence/jiangnan/J101/J-letter.png)左上压住瓦檐，右岸只见深色墙脚。留瓷白，贴水作细节检查。

[反查 16 条视线](../evidence/jiangnan/J101/hits.json)。左近木栏和粉墙属于东八、东七，左下两个采样点都是东七铺地。右岸上层是西六临河的木楼，右下压水的暗部是西七入水石阶。

## J102 · 晾蓝布

右侧二层木格重复、左岸空、西七石阶太暗。先在西六的木栏上搭两块不同宽度和垂长的湿布，顶折按横木高度回绕，边缘独立滚边，蓝布带下摆和碎菱。沿用船舱的靛青和象牙边，避免把相同母题重复铺满河岸。

|原栏|加布|
|---|---|
|![船侧](../evidence/jiangnan/J100/J-starboard.png)|![晾布](../evidence/jiangnan/J102/J-starboard.png)|
|![两岸](../evidence/jiangnan/J101/J-porcelain.png)|![远看](../evidence/jiangnan/J102/J-porcelain.png)|

同条件贴水检查，蓝布落在暖窗左侧，向外垂下，隔开二层木格和楼下披檐。瓷白远景只剩一处冷色，白布和暗部边缘相融。保留，不为读出纹样放大布面。

```bash
scripts/cloud.sh scripts/river.py build/j101check J-moor J-letter J-porcelain --base J91 --revision 101 --width 496 --samples 4 --station -15.862
scripts/cloud.sh scripts/recce.py evidence/jiangnan/J101 J-porcelain build/porcelain-hits.json 12,124 32,169 72,189 91,218 139,199 106,236 136,240 58,258 418,96 425,152 444,177 455,201 468,220 445,243 445,265 386,198
scripts/cloud.sh scripts/river.py build/j102check J-porcelain J-starboard --base J91 --revision 102 --width 496 --samples 4 --station -15.862
```

### 第二次复盘 · J98–J102

J98 居中嵌窗，近檐却切掉整圈。J99 顺墙面移动后才看见窗。J100 的贴水机位能检验船侧和岸上悬物，J101 高位保留从船到石桥再到白墙的视线。J102 只改檐下局部，船灯仍是船侧的第一亮点。下一步让东七铺地有人使用的迹象，复查右岸暗部与雾中过分整齐的窗光。

## J103 · 青盆与一篮秋柑

东埠铺地空，右侧暗阶看不清，远窗太白。先看最靠近观众的左下角。[J102](../evidence/jiangnan/J102/J-porcelain.png)四排石材的颜色近似。用实测铺地坐标放一篮柑和一盆绿叶，篮沿错编，叶长、下垂和叶色独立。落脚处仍有余地。[J103](../evidence/jiangnan/J103/J-porcelain.png)篮与盆分开，冷绿和热橙沿石岸依次走向檐灯，位置没有压到水面。保留。

## J104 · 灯照石阶

石阶下端没入水中，上端与墙脚一样暗，暖窗正下方却少一块投光。先让人读出落脚处。用原纸灯构件在西七的上岸平台造一架小灯，灯罩、骨架、竹杆与点光源分开。

|原阶|试灯|
|---|---|
|![原阶](../evidence/jiangnan/J103/J-porcelain.png)|![高机位](../evidence/jiangnan/J104/J-porcelain.png)|
|![船侧](../evidence/jiangnan/J102/J-starboard.png)|![灯紧贴桩头](../evidence/jiangnan/J104/J-starboard.png)|

高机位看见两点同高的亮光，近景灯压住系船桩。按出图参数恢复工程，用求值后的实际网格在世界坐标下计算面相交。[竹编与流苏有 64 对面和系船桩相交](../evidence/jiangnan/J104/clearance.json)，灯罩没有相交。退回这次摆位。

## J105 · 抬灯入岸

流苏会碰桩，灯光压在船灯同一高度，投在上岸处的光不够。先按原平台边界向岸内移 0.503 米，同时沿阶口挪 0.279 米，竹架提高 0.387 米。换较深的红笺，用较大的纸罩和稍强的近照。[复开原始网格](../evidence/jiangnan/J105/clearance.json)检查，灯笼三件和桩的相交面均为零，流苏最低处 1.723 米，桩最高处 1.413 米。这里测了两组网格的表面相交及高度差，未做运动碰撞模拟。

|远处|近处|
|---|---|
|![高位](../evidence/jiangnan/J105/J-porcelain.png)|![贴水](../evidence/jiangnan/J105/J-starboard.png)|

高位画面中灯在上岸处，浅橙光扫过平台。近处可以辨认挑臂和立架，右岸暖窗往下和岸灯连成一组。仍然有重叠的风险，留到更高分辨率查看。保留放置和投光。

## J106 · 压低南埠的两扇窗

灯已分开，南埠两个高亮的长方形很像开洞，右侧柳枝与桥栏融在一起，船夫的蓑衣暗。先让窗光退后。改变暖纸的发光强度，较高建筑用 0.347、矮屋 0.526，原来均为 0.838。未改变开间和屋顶。[瓷白机位](../evidence/jiangnan/J106/J-porcelain.png)窗光低于近处的檐灯，[贴水](../evidence/jiangnan/J106/J-starboard.png)远岸倒影也淡下去，保留。细看那两扇窗的格子依然太大。下一步先比较换一个方向的斜照。

```bash
scripts/cloud.sh scripts/river.py build/j103check J-porcelain --base J91 --revision 103 --width 496 --samples 4 --station -15.862
for i in 104 105 106; do
  scripts/cloud.sh scripts/river.py "build/j${i}check" J-porcelain J-starboard --base J91 --revision "$i" --width 496 --samples 4 --station -15.862
done
scripts/cloud.sh scripts/quay_fit.py evidence/jiangnan/J104 build/before-fit.json
scripts/cloud.sh scripts/quay_fit.py evidence/jiangnan/J105 build/after-fit.json
```

## J107 · 迎光和背光

船夫的肩膀陷入暗处，右岸石阶暗，左岸和桥过于均匀。把相同功率和色温的主光由 −30.87° 转到 149.54°，同步重定向天空中太阳的反射。海拔角、空气通道、显色和镜头均不改。

|J106|J107|
|---|---|
|![亮桥](../evidence/jiangnan/J106/J-porcelain.png)|![阴桥](../evidence/jiangnan/J107/J-porcelain.png)|
|![左光](../evidence/jiangnan/J106/J-starboard.png)|![右光](../evidence/jiangnan/J107/J-starboard.png)|

瓷白的花窗和门前果篮失去层次，远景大面积落在阴影里，退回 J106 用于高位。贴水机位出现新的重点，船篷上横向的光沿弧线滑落，水里看到石阶，下层竹帘和上层晾布分开，船夫的斗笠也更明亮。问题是右侧木窗的亮部压过小船，桥面显平。保留两版，用更偏北的光角比较。

```bash
scripts/cloud.sh scripts/river.py build/j107check J-porcelain J-starboard --base J91 --revision 107 --width 496 --samples 4 --station -15.862
```

### 第三次复盘 · J103–J107

实测地面位置后，果篮、青盆让视线从街道进到河湾。J104 的暗桩和流苏远处几乎粘成一体，重开网格才证实相交，J105 已修。J106 的远窗亮度让出船灯。高处选 J106，贴水选 J107 继续。两个角度都要留一段清楚的橹和水，加窗格并调整照射方向，优先确认高位的白墙、桥、船能否同时保留质感。

## J108 · 让光穿过窗棂

远窗空、岸灯和木窗挤、转身看斗笠时左界有半根柱子。先解决南埠。回到 J106 的 −30.87° 光角，给每片亮窗补一竖两横。岸上[白墙左面的两处亮点](../evidence/jiangnan/J108/J-porcelain.png)有了深浅。近水角度正对[拱内](../evidence/jiangnan/J108/J-starboard.png)，能看出一竖把原先的纸分开，保留。准备时一次试算仍用了 J107 的设置，复核两图解码后和 J107 完全相同，记作[空白对照](../evidence/jiangnan/J108/control.json)，不计迭代。正式记录的目录名为 J108v，设置含 `lattice`。

## J109–J112 · 桥的两面

比较同一方向的街巷与船侧。每组左边为瓷白，右边为贴水。除太阳方位角和同步转动的天空高光外，光能、色温、云、雾、种子、采样、相机、水面、船位和时间不变。

|试拍|高位|贴水|
|---|---|---|
|J109，19.74°|![J109](../evidence/jiangnan/J109/J-porcelain.png)|![贴水 J109](../evidence/jiangnan/J109/J-starboard.png)|
|J110，−152.10°|![J110](../evidence/jiangnan/J110/J-porcelain.png)|![贴水 J110](../evidence/jiangnan/J110/J-starboard.png)|
|J111，−8.38°|![J111](../evidence/jiangnan/J111/J-porcelain.png)|![贴水 J111](../evidence/jiangnan/J111/J-starboard.png)|
|J112，−15.74°|![J112](../evidence/jiangnan/J112/J-porcelain.png)|![贴水 J112](../evidence/jiangnan/J112/J-starboard.png)|

- J109。J108 的右边暗，蓑衣没有细节，人物和肩后屋檐连在一起。先把光转向右岸。亮檐下能看清茶色的蓑衣、靛青裤脚和竹篷骨。青盆沉进阴影，留作贴水首选。
- J110。前一轮船沿偏亮，水面缺少天光，左侧地面暗。试从桥后给船轮廓光。水面和篷顶有了亮边。但橹下冒出一小块近白的光，石阶与桥都没入暗部。退回。
- J111。要保住石拱厚度、斗笠和水面，优先把陡峭逆光改成沿水道的顺光。近壁上的窗纹、石栏和斗笠都容易读。中间桥拱的亮面连成一整片，左下篮子仍有点暗。
- J112。还差东岸的木色、石面和果篮的区分。小幅转向 J108。花窗下落地处的铺地重新亮起来，船夫斗笠依旧分明，桥右侧见阴影。贴水机位的斗笠下又开始发暗。

### 第四次复盘 · J108–J112

高位选择 J112。画面左侧的窗格、篮与盆和桥面都能读到，右侧留一架小灯。按 800 × 450、10 样复查。船侧选 J109，继续处理左沿的半根暗柱、右下的橹尖余量和船篷橙色过亮的问题。没有将几套不同光照拼接到一幅画里。

```bash
for i in 108 109 110 111 112; do
  scripts/cloud.sh scripts/river.py "build/j${i}check" J-porcelain J-starboard --base J91 --revision "$i" --width 496 --samples 4 --station -15.862
done
scripts/cloud.sh scripts/river.py build/j112-saved J-porcelain --base J91 --revision 112 --id J112P --frames 84 --width 800 --samples 10 --bounces 3 --station -15.862 --save
```

## 高位复开 · J112P

[快照](snapshots/J112P.json)基于 J45，新增差分 3,090,986 字节。保留全部原始对象、材质、分镜、雨景和两项空气输出。存盘时的文件用 Zstandard 压缩，直接对照压缩前后的字节不相同。独立取回后，把原始保存文件展开再与恢复的 .blend 对照，152,920,033 字节完全相同。

```bash
python3 scripts/restore.py J112P
zstd -dc build/j112-saved/J112P.blend | cmp - checkpoints/J112P.blend
```

800 × 450、10 样、3 次反弹的[原片](../evidence/jiangnan/J112P/J-porcelain.png)在回读刚保存的工程后渲染。逐次试色仅用这一帧，均通过原件和调色表校验。

|R02|R04|
|---|---|
|![瓷白](../evidence/jiangnan/J112P/R02/J-porcelain.png)|![暖纸色](../evidence/jiangnan/J112P/R04/J-porcelain.png)|

R04 在甲板和瓦面留下较多暖色，左侧白墙也偏黄。选 R02，明处保留雨天暖灰，右边青蓝水面和灯影分开。在近岸仍然能辨出果篮边和栏杆绞纹，白墙上的细流痕、石阶和橹尖转入高清审图。

## J113 · 舟子回到近处

J109 左缘有一截悬空的廊柱，南岸灯窗少了一段，橹尖离下沿太近。先降低相机，向水里移出半步。以下五轮保持 J91 的原航道、南岸新屋、方位 19.74°、第 84 帧、496 × 279、4 样、3 次反弹，改变的量在每轮单列。

|[原机位](../evidence/jiangnan/J109/frames.jsonl)|[水边](../evidence/jiangnan/J113/frames.jsonl)|[纤道](../evidence/jiangnan/J113/J-towpath.png)|
|---|---|---|
|![原](../evidence/jiangnan/J109/J-starboard.png)|![低机位](../evidence/jiangnan/J113/J-weir.png)|![纤道](../evidence/jiangnan/J113/J-towpath.png)|

水边没有左侧断柱，橹尖下面的水面也多了。纤道低处仍然太贴边。原来另选的一个相机名 J-scull 与旧分镜重名，读回发现[实际用了旧机位](../evidence/jiangnan/J113/J-scull.png)，这幅不能当新机位对照。

## J114 · 抬头能否看清山

低处的桥背有些平，山只露出一角，斗笠和窗柱还相接。补拍上轮因重名漏掉的斜角。新机位 [J-sweep](../evidence/jiangnan/J114/J-sweep.png) 高 2.322 米，左侧多出两层山脊，代价是船夫的头和石桥的下坡方向重叠，脚下水面变少。暂保留两个角度查光。

## J115 · 降低斜照功率

重点是船板沿篷边的橘色过强，其次是桥背受光连成一段，右边墙面亮过后窗。只降物理光源功率 2.784 → 2.021，曝光不变。

|高度|修改前|修改后|
|---|---|---|
|1.591 米|![原](../evidence/jiangnan/J113/J-weir.png)|![改](../evidence/jiangnan/J115/J-weir.png)|
|2.322 米|![原](../evidence/jiangnan/J114/J-sweep.png)|![改](../evidence/jiangnan/J115/J-sweep.png)|

两张船篷的褐色都降下来，暖窗占得住右边。高角度还是把橹尖压向下边，低位留下更长的倒影。取低位。

## J116 · 从左岸和右岸再各移一步

剩下的问题是斗笠和檐柱粘连，桥洞偏左，船尾与石桩撞在同一条线上。先从机位找空隙。

|[向左](../evidence/jiangnan/J116/frames.jsonl)|[向右](../evidence/jiangnan/J116/frames.jsonl)|
|---|---|
|![近湾](../evidence/jiangnan/J116/J-creek.png)|![码头](../evidence/jiangnan/J116/J-wharf.png)|

向左，桥洞被切得更多，斗笠仍有竖线。向右，石阶退到画外，橹的位置反而更低。两张都没有超过 J115。改动船而保留水边的岸线。

## J117 · 顺航道等船

仍是檐柱贴帽顶，船头灯刚擦过柳梢，船侧与石桩太近。保留 J115 的相机和光线，沿原曲线将起始偏移从 −15.862 米移至 −16.573 米，同时更新尾迹与橹叶切水点。两幅都在同一帧截取。

|J115|J117|
|---|---|
|![原](../evidence/jiangnan/J115/J-weir.png)|![船靠近](../evidence/jiangnan/J117/J-weir.png)|

斗笠移到柱间，左窗后的暗面使帽沿轮廓更清楚。船头灯比原来靠右，留下一条较完整的金色反光。代价是橹尖离下沿略近，船尾衣服和背后的木墙都偏暗。

### 第五次复盘 · J113–J117

取 J117 的水边，和 J112P 的高处一起看。前者说明人、橹与石阶的大小，后者能看出河湾如何变窄。试拍证实左右换机位会牺牲船头或石阶。在同机位上调整船经过檐柱的时刻，比继续换相机更合适。转入高分辨率后检查握橹、瓦面、阶角和倒影。既有运镜的航速和相位未改。

```bash
scripts/cloud.sh scripts/river.py build/j117-saved J-weir --base J91 --revision 117 --id J117P --frames 84 --width 800 --samples 10 --bounces 3 --station -16.573 --save
```

## 水边复开 · J117P

[可编辑工程](snapshots/J117P.json)从 J45 做单次差分，3,081,447 字节。经另一份 Git 库取回后独立还原，和本次原件解压后 152,947,268 字节一致。没有外部依赖。[800 × 450 原帧](../evidence/jiangnan/J117P/J-weir.png)可见右手落在橹上，袖角没有穿过船舷，远处桥洞留有暖窗。

|R02|R04|
|---|---|
|![近岸灰蓝](../evidence/jiangnan/J117P/R02/J-weir.png)|![近岸浅金](../evidence/jiangnan/J117P/R04/J-weir.png)|

R04 中衣袖与木板的暗部稍松，水中倒影偏黄。R02 在右下橹头保留了更暗的水，竹篾与水面的明暗更分明。取 R02。小尺寸不能确认手指与系绳的细节，另出高清核对。

```bash
python3 scripts/restore.py J117P
zstd -dc build/j117-saved/J117P.blend | cmp - checkpoints/J117P.blend
```

## 南埠高位 · J112P 高清

[相机输出](../showcase/stills/river/J112P/J-porcelain.png) · [R02](../showcase/stills/river/J112Pprint/J-porcelain.png) · [逐帧参数](../showcase/stills/river/J112P/frames.jsonl) · [复算](../showcase/stills/river/J112Pprint/receipt.json)

在云端重开 J112P，第 84 帧，35.12 毫米，1920 × 1080，36 样、4 次反弹，无运动模糊。并发运行，耗时 1,601.221 秒，CPU 累计 1,221.616 秒，最高驻留 3,299.89 MiB。核对原始 PNG 和调色回执。高处可以同时看到水中被船尾打断的灯影、右岸石阶与左下提篮。远处层叠的屋顶有了窗户的疏密变化。原尺寸下山顶线转折很硬，坡面像一块蓝纸，右侧伸出的梁头也偏方。优先调整上沿的山。

```bash
python3 scripts/restore.py J112P
scripts/cloud.sh scripts/plates.py checkpoints/J112P.blend build/porcelain --mode beauty --width 1920 --frame 84 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/finish.py build/porcelain build/porcelain-print R02 --still
scripts/cloud.sh scripts/verify_print.py build/porcelain build/porcelain-print build/porcelain-print/receipt.json
```

## J118–J122 · 山谷与林线

使用 Cycles 的画框区域渲染保留原相机投影，左上起算。先复算 J112P 作为 [J118a 原位基线](../evidence/jiangnan/J118a/frames.jsonl)。每次都是第 84 帧，1280 × 720 画框，左上角 (336, 0)，区域 704 × 216，6 样、3 次反弹，种子 3527，不改变主光、天气和船位。边缘去噪的上下文与整幅略有不同，最后再回到全幅。复现时每轮使用新目录。

```bash
python3 scripts/restore.py J112P
scripts/cloud.sh scripts/river.py build/ridge-test J-porcelain --base J112P --revision 122 --id J122 --station -15.862 --frames 84 --width 1280 --samples 6 --bounces 3 --crop 336 0 704 216
```

**J118**　旧轮廓折得很硬，遮住山谷，远处的瓦顶也太齐。按实际地面距离制作三条独立的[坡面](../scenes/jiangnan/southern_range.py)，沿河道约 70、115、182 米。不同尺度的石脊向山脚错位伸出。第一次能看到左侧一条低谷，但最高点几乎顶到边。

|J118a · 远山旧版|J118 · 三条山脊|
|---|---|
|![旧山顶](../evidence/jiangnan/J118a/J-porcelain.png)|![分岭](../evidence/jiangnan/J118/J-porcelain.png)|

**J119**　先看山巅与上沿，另两处是中岭和远山粘连、近坡没有起伏。按横向位置降低中远两道山，主峰上方从约 3 像素恢复到 34 像素。中间山口露出来，但山脚仍一片平涂。

**J120**　先改山脚的空气，再判断山腰与沿河屋顶的关系。复制三块材质，各自读取原先的逐样本雾量。用世界高度和纵向压缩的噪声调整透射率。屋顶与柳丝仍走原有节点。现在左坡有一道较白的水汽，远山脚下和茶坡能分开，山脊还显得光秃。

|J119 · 保留天际|J120 · 山脚的雾|
|---|---|
|![主峰高度](../evidence/jiangnan/J119/J-porcelain.png)|![分层水汽](../evidence/jiangnan/J120/J-porcelain.png)|

**J121**　近坡裸露，山脊均质，最右侧小楼檐口几乎与山贴合。在近、中坡面上直接取点，长出杂树和零星高木。小图里出现整排圆头，左侧几株大过了前街房间的尺度，还盖住山腰。退回 J120 的坡面继续做。

**J122**　缩小树丛、打散植株间距、打破圆顶三者一起解决。将树冠分为主干、斜向小枝和偏侧的树梢，删去矮密的小树，只保留少量高木。灰蓝林线与白雾相接，近处两坡遮住中段，中央低谷和山后留白还在。

|J121 · 树冠过大|J122 · 小片杂木|
|---|---|
|![圆冠](../evidence/jiangnan/J121/J-porcelain.png)|![疏林](../evidence/jiangnan/J122/J-porcelain.png)|

### 第六次南岸复盘

选 J122。首先是变换了地形，较淡的水汽和林线使山脚读得出来。J120 是没有杂木的备选。原来的山在工程中隐藏，转回北方的镜头和前面已确认的运镜均未更动。全幅要复核的还有木梁端部、两侧瓦白与船桨约占画面的大小。

### 高位整幅回读与近岸高清对照

[疏林高位快照](snapshots/J122P.json)差分 7,266,273 字节，从独立 Git 库回读，解压还原后与首次保存的工程 167,805,563 字节逐字节相同。两版同为 800 × 450、第 84 帧、10 样、3 次反弹。新山口落在两进屋顶的缝里，廊柱与窗格的位置保持不变。暖窗在凉雾里仍有明暗层次。保留 J122P 的山。

|J112P|J122P|
|---|---|
|![旧坡](../evidence/jiangnan/J112P/R02/J-porcelain.png)|![疏林](../evidence/jiangnan/J122P/R02/J-porcelain.png)|

```bash
scripts/cloud.sh scripts/river.py build/valley J-porcelain --base J112P --id J122P --revision 122 --station -15.862 --width 800 --samples 10 --bounces 3 --frames 84 --save
python3 scripts/restore.py J122P
zstd -dc build/valley/J122P.blend | cmp - checkpoints/J122P.blend
```

**J117P · 贴水近岸**　[高清原图](../showcase/stills/river/J117P/J-weir.png) · [R02](../showcase/stills/river/J117Pprint/J-weir.png) · [参数](../showcase/stills/river/J117P/frames.jsonl) · [复算](../showcase/stills/river/J117Pprint/receipt.json)。30.561 毫米，1920 × 1080，36 样、4 次反弹，第 84 帧。用时 1,577.662 秒，CPU 累计 1,206.609 秒，最高驻留 3,301.09 MiB。两手压在橹柄上，拱石和近岸的苔色都有细节。原尺寸看斗笠下方，舟子靠镜头一侧的青袖穿过蓑衣，在肩背上露出一块方形蓝色。膝部偏直，手肘转折偏硬。先解决这处穿插，再输出两侧的交付图。保留高清原件供对照。

```bash
python3 scripts/restore.py J117P
scripts/cloud.sh scripts/plates.py checkpoints/J117P.blend build/near-water --mode beauty --width 1920 --frame 84 --samples 36 --bounces 4 --no-blur
```

## J123–J127 · 蓑衣与短褐

全幅 1920 × 1080，局部从左上 (1008, 432) 开始，360 × 384，3 次反弹，第 84 帧取 12 样。摇橹向两侧分别看第 69、99 帧，10 样。第一次旧版和新版都写出 361 × 384，尺寸断言主动拦下。原因是 Blender 中单精度的 `1008/1920` 乘回宽度只得到 1007.999939，截断后多了一列。修正 [river.py](../scripts/river.py)，仅在向下舍入会丢像素时取下一个单精度数。验证了从 704 到 3840 的七个常用边长的全部整数边界。下列图全部按正确尺寸重渲，档案的 `size`、`crop_xywh` 和原始画幅可交叉核对。

**J123**　同一件蓑衣有肩头的蓝孔，袖褶过硬，腿肚笔直。先解决第一处。蓑衣内胎、长草和盖在外面的短草共同沿肩线撑起。两肩收进领口，袖口与握橹处仍按原动画。画面已不见蓝洞。复查网格却发现，袖子仍从内胎穿出，尤其是手臂向船头伸出的一刻。把视图和测量放在一起才能判断。

|J123b · 未改|J123r · 垫肩|
|---|---|
|![肩头蓝色](../evidence/jiangnan/J123b/J-weir.png)|![草蓑盖住袖子](../evidence/jiangnan/J123r/J-weir.png)|

**J124**　优先把袖根与手掌分开，兼顾头部姿态和手指位置。旧的上臂随着长柄旋转，回橹时跟着手腕向前伸。现在肩线跟身体走，下一圈袖布分担一部分转动，前臂保留原始握姿。第 99 帧两张图看起来很接近，仅有 85 个像素在至少一个通道相差超过 12 级。这一回的收益是解决了衣下隐藏的穿插，在侧面没有损失原来的轮廓。

|J123 · 回橹|J124 · 回橹|J124 · 反向|
|---|---|---|
|![原始袖根](../evidence/jiangnan/J123s/J-weir.png)|![抬臂时](../evidence/jiangnan/J124/J-weir-0099.png)|![反向](../evidence/jiangnan/J124/J-weir-0069.png)|

[网格复核](../scripts/mantle_qa.py)逐帧评价两侧最上两圈布料与肩头的封口，共 38 个面。以连续蓑衣内胎为参照，对相交三角形做检测，另取 72 个顶点与最近面间的法向有向距离，正号表示内侧。距离仅指采样点。外层细草、衣摆和椭圆袖口不在检测范围内。

|版本|168 帧中有相交的帧数|单帧最多相交对|最小法向间距|帧号|
|---|---:|---:|---:|---:|
|[J117P](../evidence/jiangnan/garment/J117P.json)|168|65|−81.12 mm|98|
|[J123](../evidence/jiangnan/garment/J123.json)|168|18|−46.09 mm|98|
|[J124](../evidence/jiangnan/garment/J124.json)|0|0|4.15 mm|129|

**J125**　优先消除膝头直角，另外检查小腿粗细和衣摆。把贴身衣裤的面作两级细分。膝盖转弯柔和了，小腿却像套了胶管。保留衣摆，重做裤腿。

**J126**　对应前后脚单独布线，让裤脚压到绑腿边缘，膝上拉直，膝下余布出现斜褶。旧裤腿用顶点组遮罩保留，新布沿用原来两侧移重的形态键和动画。膝头下方的褶子有厚度，但两边都横向堆出接近的三道深纹，拖慢了腿部动作的阅读。

|J124b · 直折|J125 · 细分|J126 · 压褶|
|---|---|---|
|![膝弯](../evidence/jiangnan/J124b/J-weir.png)|![光滑](../evidence/jiangnan/J125/J-weir.png)|![厚褶](../evidence/jiangnan/J126/J-weir.png)|

**J127**　先调整褶痕的位置，兼顾小腿的体积和布靴交接。按左右腿分别错开褶峰，减小宽度和厚度。前腿在膝下有一条向外走的斜纹，后腿更暗。没有把袖口或鞋底一并细分。

|J126|J127|
|---|---|
|![原先的横纹](../evidence/jiangnan/J126/J-weir.png)|![不同走势的裤褶](../evidence/jiangnan/J127/J-weir.png)|

### 第七次南岸复盘

保留 J124 的披肩和上臂动作，J125 的衣摆，J127 的膝褶。第 69 和 99 帧里两手仍落在橹上，上身左右移重时袖口跟着手掌走，肩膀保持在蓑衣里。靠镜头的肘部偏直，三圈袖褶像硬质箍带，斗笠底下人脸较暗，继续做近景检查。

```bash
python3 scripts/restore.py J117P
scripts/cloud.sh scripts/river.py build/rower J-weir --base J117P --revision 127 --id J127 --station -16.573 --frames 84 --width 1920 --samples 12 --bounces 3 --crop 1008 432 360 384
scripts/cloud.sh scripts/mantle_qa.py checkpoints/J117P.blend build/inward.json --trial 124 --check
```

## 近岸的光与衣褶

**J128**　手肘方，袖口的平行线偏硬，膝弯衬得衣袖过于光滑。给原来的袖子加挽袖，明确向手腕收拢的拉力，保留里面的青灰袖边。中段的斜褶变得可辨。沿用原来的两种运动形态和握橹位置。

**J129**　帽檐下的脸几乎全黑，领口也暗，草蓑层次不太清楚。把这条船在岸边机位的反光从侧前改到斜下，靠船尾。光照亮了眉眼，但肤色过于鲜亮，草蓑的颜色和橙色灯光太近。退回试光。

**J130**　反光从 10.922 W 降到 3.183 W，向前移动，直径从 0.833 m 变为 1.096 m，降低黄红比例，仍然能看到眉、鼻尖和胡须之间的层次。保留这盏柔光用于近岸。远镜里过桥时的光不动。

|J128 · 挽袖|J129 · 强反光|J130 · 柔光|
|---|---|---|
|![宽窄袖褶](../evidence/jiangnan/J128/J-weir.png)|![太亮](../evidence/jiangnan/J129/J-weir.png)|![减光](../evidence/jiangnan/J130/J-weir.png)|

近岸原图揭示的穿插在[东廊](../showcase/stills/river/J91print/J-stern.png)和[拱下](../showcase/stills/river/J92print/J-archway.png)的 1080p 版也可见。为这两条运动镜头独立转用 J124 修正，保留各自已验证的 AOV、袖口、船与相机曲线和原主光。远镜编号 J133、J134，近岸仍用 J131、J132 作最后的对照。

**J131**　蓑衣内胎的下沿切成一条弧线，背面露出整块黑色衬里，肘部和衣袖的交接处偏硬。在下摆两个已有环之间插值，从靠内一环长出 123 束草，每束各有三至六根独立的梢，向外弯折，再顺重力向下。每根都跟随移重的两套形态键。右肩的轮廓有了变化，但前面的尖梢过于齐长，几乎盖住袖子，后尾也像一排长刺。

**J132**　保持原束数、间距、雨向和肩宽，把相邻湿草梢向束心收紧，减小尖端截面，留几根伸出。背后只剩窄窄的黑内衬。靠双手的蓝袖重新露出来，肘弯和腿褶也能分开。

|J130|J131|J132|
|---|---|---|
|![整块](../evidence/jiangnan/J130/J-weir.png)|![长尾](../evidence/jiangnan/J131/J-weir.png)|![收细](../evidence/jiangnan/J132/J-weir.png)|

### 第八次南岸复盘

近岸保留 J128 的挽袖、J130 的柔光和 J132 的蓑脚。头巾下的脸仍偏暗，角色只承担河上的生活与尺度参照。没有为了照亮面部再加大原来的反光。与两条远镜共用 J124 的肩袖修正，近岸两幅的补光和草束单独保存。检查 800 宽全幅后，以同角度 1920 宽回看披肩、倒影和山脊。

## 南岸双机位回读

[J132P](snapshots/J132P.json) 与 [J132H](snapshots/J132H.json) 都从证据分支恢复，用 zstd 解开最初的源工程，再用 cmp 逐字节比较。低位 154,834,711 字节，高位 169,693,004 字节。下面两组都是展色前 800 × 450、10 样、3 次反弹、第 84 帧。

|视点|原图|修正|
|---|---|---|
|临水|![J117P](../evidence/jiangnan/J117P/J-weir.png)|![J132P](../evidence/jiangnan/J132P/J-weir.png)|
|楼上|![J122P](../evidence/jiangnan/J122P/J-porcelain.png)|![J132H](../evidence/jiangnan/J132H/J-porcelain.png)|

临水看，肩头的蓝孔消失，挽袖、手腕和橹柄都能读出来。楼上看，蓑衣形成一块连续的暗色。船艏灯和堤上灯的间距没变，高位保留 J122P 的山林。下一步按[低位](../evidence/jiangnan/J132P/R02/J-weir.png)与[高位](../evidence/jiangnan/J132H/R02/J-porcelain.png)的 R02 分色出高清。

```bash
python3 scripts/restore.py J117P J122P
scripts/cloud.sh scripts/river.py build/landing-low J-weir --base J117P --revision 132 --id J132P --station -16.573 --frames 84 --width 800 --samples 10 --bounces 3 --save
scripts/cloud.sh scripts/river.py build/landing-high J-porcelain --base J122P --revision 132 --id J132H --station -15.862 --frames 84 --width 800 --samples 10 --bounces 3 --save
```

**复开检查**　用恢复后的两个工程，分别复算 168 个整数帧的肩面、橹轴、袖口和脚底，再用每帧 385 个样本检查随船的反光盘。两机位的发光面都在桥身范围之外。近岸检查没有覆盖洞内的行船状态，过拱的判断仍以[实际过桥镜头](motion-river.md)为准。[低位](../evidence/jiangnan/J132P/qa/landing.json)与[高位](../evidence/jiangnan/J132H/qa/landing.json)的蓑脚都与披肩内胎共用动作，膝褶与短褐同样。两处肩面受检区域的最小内向余量均约 4.153 毫米。

```bash
python3 scripts/restore.py J132P J132H
for p in J132P J132H
do
  mkdir "build/bearing-$p"
  scripts/cloud.sh scripts/mantle_qa.py "checkpoints/$p.blend" "build/bearing-$p/mantle.json" --check
  scripts/cloud.sh scripts/landing_qa.py "$p" "build/bearing-$p"
done
```

## 从水面到楼上 · 两张 1080p

从已验证的两个工程直接出图，各取第 84 帧、36 样、4 次反弹，关闭运动模糊，同用 R02 输出。印片校验完成后在 1920 × 1080 原分辨率对照。两张的[参数、各格裁切坐标和签名](../evidence/jiangnan/garment/landing/check.json)可回读。

[临水原片](../showcase/stills/river/J132P/J-weir.png)里能看到系橹的绳套和转动的支点。挽袖在肘下，草束顺着肩头盖住了蓝布。没有因改衣而移动手掌或入水的橹尖。石阶在右侧停住，给橹与水波留出一条斜线。[楼上原片](../showcase/stills/river/J132H/J-porcelain.png)看桥后，最远的山脊由一条硬线变成远近交叠的树冠。前景白墙左上贴着画框有一处深色断面，需要另查。

| J117P 与 J132P | J112P 与 J132H |
|---|---|
| ![肩与橹尖](../evidence/jiangnan/garment/landing/M03.png) | ![树梢与蓑衣](../evidence/jiangnan/garment/landing/M04.png) |

```bash
scripts/cloud.sh scripts/air_prints.py build/landing-check --series landing
```

## 墙头和两重檐 · J135 起

从独立复开的 [J132H](snapshots/J132H.json) 继续。固定 35.12 mm 镜头、船的位置、天光与第 84 帧，在 1920 × 1080 上截两个局部，每个 7 样、3 次反弹，保留边界降噪影响。这组只调整楼上静帧。下图同排比较。

**J135 · 脊入封火墙**　画面顶边有一块黑色断口，近处的望板穿出瓦舌，圆窗远看像八枚圆币。从相机向 (177,2) 和 (177,8) 发射射线，先撞到东六号房的上翘脊头，往下 (180,13) 才到白墙。保留三道连续清水脊，只取下两端本应藏进墙内的挑头。白墙上缘连起来了，瓦下的直板仍然抢眼。

**J136 · 近檐**　檐口有一块直板露出，板瓦在端部悬空，望板下的圆椽被遮住。先修最靠近画面的东八号。检查原来八段截面的每个顶点与所在房屋的方位，保留后坡和封火墙，临水面换成连续的弧面。共用小青瓦的举折和翼角曲线，从排水边后退 49 毫米。檐角随瓦面抬起，下面露出一段木椽。新板的灰面仍然像一块整料。

| 调整前 | 调整后 |
|---|---|
| ![脊头穿出](../evidence/jiangnan/J135a/J-porcelain.png) | ![上缘留白](../evidence/jiangnan/J135/J-porcelain.png) |
| ![直板尖角](../evidence/jiangnan/J135/J-porcelain.png) | ![弯曲望板](../evidence/jiangnan/J136/J-porcelain.png) |

**J137 · 低檐**　下一重瓦也有直板，山墙前有一小段透空，影子分成两层。用东七号的房屋尺寸单独算曲线。原先的尖口收回去了，斜面下的阴影完整，圆窗与上沿的空白不变。这座只有 79 厘米出挑，不能把上面约 170 厘米的挑檐直接缩放过来。下口还很平，檐板和瓦片难以分辨。

| 原先露板 | 低檐修正 |
|---|---|
| ![旧低檐](../evidence/jiangnan/J135b/J-porcelain.png) | ![新低檐](../evidence/jiangnan/J137/J-porcelain.png) |

**J138 · 两道封檐板**　灰色面太宽，缺少防水的收边，前后两道檐缺乏冷暖区别。按原椽距布钉，两端顺瓦唇起翘，保留上沿和下方滴水，封檐板共高约 16 厘米。取横梁原有的旧木湿纹。上层的钉头和细小竖痕在斜光里可见，下层木色融入檐廊，在明亮的墙上还能看清挑出的瓦。上层竖痕稍直，先看整幅权重。

**J139 · 梭形花棂**　圆窗像八个封死的孔，格心偏硬，暗面和廊下窗的色相过于接近。沿着每个小圆的半径接入一对梭形小棂，用一张单独的窗纱材质模拟下方偏心的灯光。木色与旧杉窗梃有别。保留中央方格，外圈能分辨八片花瓣，亮色从下面透出，没让砖圈发光。梭形与入墙方式是原创构造试验，窗外有砖圈，窗后是封闭的纱面，不作为能穿过房间的漏窗。

| 上层收边 | 下层收边 |
|---|---|
| ![滴水与钉头](../evidence/jiangnan/J138/J-porcelain.png) | ![旧木檐口](../evidence/jiangnan/J138b/J-porcelain.png) |

| 同一扇窗 | 加花棂与透光 |
|---|---|
| ![平圆](../evidence/jiangnan/J138b/J-porcelain.png) | ![梭花](../evidence/jiangnan/J139/J-porcelain.png) |

### 第九次南岸复盘

墙顶穿脊、挑檐悬空、板端伸出都可以从对应的结构找到原因。保留 J135–139，不改河道、船、披风和取景。复核时 J135a 是 132 版的原位对照，J135b 是改完脊头后的下层。用上层 (0,0,468,285) 和下层 (60,250,504,430) 两个框看变化，再看完整画面，最后检查高清图里两片灰瓦有没有压入檐板。用下列入口在新目录复拍。

```bash
python3 scripts/restore.py J132H
scripts/cloud.sh scripts/river.py build/head J-porcelain --base J132H --revision 132 --id head --frames 84 --width 1920 --samples 7 --bounces 3 --station -15.862 --crop 0 0 468 285
scripts/cloud.sh scripts/river.py build/lower J-porcelain --base J132H --revision 139 --id lower --frames 84 --width 1920 --samples 7 --bounces 3 --station -15.862 --crop 60 250 504 430
scripts/cloud.sh scripts/river.py build/attic J-porcelain --base J132H --revision 139 --id J139P --frames 84 --width 800 --samples 10 --bounces 3 --station -15.862 --save
```

![整幅小样](../evidence/jiangnan/J139P/J-porcelain.png)

800 × 450 小样从新工程复开。左侧两条檐线不再顶出方角，花窗的亮度低于船头和对岸灯笼。上方第一段檐口只占小片暗角，近裁切看到的木纹不会挤到画面中心。留作大图候选。

[可编辑工程 J139P](snapshots/J139P.json) 依托 J45 的 8,576,600 字节差量从独立存储取回。展开后 170,368,644 字节，与保存件解压结果一致。用[相机射线和网格检查](../scripts/eaves_review.py)比对两次打开的结果，13 个取样点一致。[测试记录](../evidence/jiangnan/J139P/edge.json)保留原始 J132H 作为参照。(260,179) 和 (457,551) 已经能看到后面的白墙，原先露出的两截尖角消失。(142,148) 和 (243,608) 落在新木板。两重望板和两道封檐板的每条边各有两个绕序一致的邻面，检查封闭性和体积，不代替穿插目检。

```bash
python3 scripts/restore.py J132H J139P
scripts/cloud.sh scripts/eaves_review.py checkpoints/J139P.blend build/eaves-check.json
```

### 楼上望桥 · 高清檐口

[J132H 原构件](../showcase/stills/river/J132Hprint/J-porcelain.png) · [J139P 采用图](../showcase/stills/river/J139Pprint/J-porcelain.png) · [原片](../showcase/stills/river/J139P/J-porcelain.png) · [同条件核对](../evidence/jiangnan/garment/eaves/check.json)

![左边原构件，右边改完檐口与花窗](../evidence/jiangnan/garment/eaves/M05.png)

用独立恢复的工程重出第 84 帧，35.12 毫米，1920×1080，种子 3527，36 样、4 次反弹。并行时墙钟 1369.011 秒，峰值 RSS 3435.99 MiB。[相机回执](../showcase/stills/river/J139P/frames.jsonl)与[分色记录](../showcase/stills/river/J139Pprint/receipt.json)分存。两边同为 R02，没在画面上补形。

上排，原来压在瓦口下的平直灰板换成随檐弧抬起的木板。钉头小于瓦口，白墙上沿孤立的小灰角也消失了。中排，花瓣围住方格，窗纸与右岸长窗呼应。下排能见到瓦片往下卷、木板在下面收进去，末端投影的方向跟随翘角。缩回整幅时这扇圆窗先于盆兰引人注意，左墙的重量上升，但仍弱于船头灯和桥拱的明暗交界。采用 J139P。对岸上层和远端的檐板仍有几段较直，画幅边缘的简化留作可见限制。

```bash
scripts/cloud.sh scripts/air_prints.py build/arc-check --series eaves
```

## 展板上的舟子 · J140–J144

放到原生 3840 × 2160 时，蓑衣、篾条与面部之间的精细度落差从局部变成了印刷问题。单开 J132P 的展板分支。以下都从同一工程重载，舟行站位 −16.573 米，J-weir 第 84 帧，16 样、四反弹，R02。另用三倍线性分辨率与 24 样复查眼角。以 [U144 的四处对照记录](../evidence/exhibit/landing/U144pick/print.json)核准裁切区仍取整幅的暗角坐标。下文的放大检查不计入交付画幅。

![左至右为原稿、J143、J144 的原生局部](../evidence/exhibit/landing/U144pick/print.png)

- J140。原稿眉毛像两根板条，耳朵只有外轮廓，胡须在下巴结成一球。先做眼眉和颅面。沿帽轴下方取截面，以鼻翼、颧弓、眼窝和口轮匝的起伏改变截面，另接眼睑和耳轮。[放大](../evidence/exhibit/landing/U140close/print.png)后看得见眼眶，眼耳却有灰蓝漏底，暂不采用。
- J141。新眼发灰、耳甲发蓝、胡髭盖嘴。先查合成。[复看](../evidence/exhibit/landing/U141close/print.png)发现新材质没有写入 AirWeight 和 AirSurface，改从已有面部材质继承两路输出后冷斑消失。保留材质修复，继续处理须形。
- J142。下颌整球过重、唇线看不到、八字髭折向僵硬。隐藏原件，沿下巴布分束渐尖的短须，单独建唇与髭。[小样](../evidence/exhibit/landing/U142pick/print.png)能辨认嘴唇，代价是鬓角倒刺，铜色细丝过密，须尖也太长。
- J143。优先把上翘的须根收进头巾下，再缩短两侧和压低亮色须的比例。[小样](../evidence/exhibit/landing/U143pick/print.png)下颌的体积合适了，直线分段在下巴处形成齐整折痕。保留长度和色比。
- J144。须束的折痕、鬓角上边太齐、须尾像一刀切断。沿控制点和半径作贝塞尔插值，错开须根，给须尾少量方向差。[三倍检查](../evidence/exhibit/landing/U144close/print.png)显示下颌到衣领之间的折断高光收掉，绳子仍在颊外。鬓角上端和脸颊之间还留了一道尖缝。保留曲线做法。

### 第十次南岸复盘

五轮最有效的是眼眶的明暗与下巴的负形。斗笠下能分清目光、口唇和颌线，视线仍朝着行船方向。三倍放大仍有笔触化的鬓须和简化的耳甲。人物只服务于这张环境画面。用遮罩保留原始网格，新件随原摇橹动作，另验动画。下一组先处理过分像两圈铁丝的桥额两端，再回看帽缘与脸的关系。不改 J134 片中人物或 J132P 已发行的高清画面。

~~~bash
scripts/cloud.sh scripts/river.py build/check144 J-weir --base J132P --revision 144 --id J144P --station -16.573 --frames 84 --width 3840 --samples 16 --bounces 4 --crop 2176 944 416 336
scripts/cloud.sh scripts/landing_print.py build/proof144 evidence/exhibit/landing/U140base build/check144
~~~

## 听雨桥与握橹 · J145–J149

保持 J132P 的相机、站位、曝光、构图、雨雾和底材。莲纹自行画出，以几何起伏生成石面高光和阴影，桥字仍用原题额。保留原网格，改作可关闭的遮罩或在渲染中隐藏。对比都用第 84 帧、同一裁切坐标、同一种子和 R02。查看图时按 1:1 像素看小样。放大检查另渲三倍线性画幅的局部。

![左旧题额与右莲纹](../evidence/exhibit/landing/U145pick/print.png)

- J145。桥额的双圈像缠在表面的线，接点多棱，形制重复上方漏圈。先将题额八组旧卷线从倒角前遮掉，以嵌进石面的莲瓣和卷草替代。桥名读得清，花瓣有明暗两面。外侧卷草切口突兀，花底悬空，题额外框和花纹缺少联系。
- J146。先解决浮雕与石座的关系，卷端收圆，下侧回叶托住花底，两道浅线沿石座内缘转弯。[原大对照](../evidence/exhibit/landing/U146pick/print.png)里，花丛在石上收成独立的小格，边沿仍略齐。保留右侧的处理。

![左旧笠，右为竹篾与固定箍线](../evidence/exhibit/landing/U147pick/print.png)

- J147。蓑衣的密度远高于笠面，空格内像整片塑料，帽沿如一根光管。优先在原 72 段笠面上穿入横纵细篾，再于骨条处扎紧。材质过渡好转，近看四圈一束的箍线过于均匀，笠缘显厚，湿意弱。
- J148。先拆齐整的浅色封边。保留大骨条节距，给绕线不同圈数、倾角与紧度，少量深色旧篾和几颗垂在下沿的水珠交错。[局部](../evidence/exhibit/landing/U148pick/print.png)里轮廓轻了。水珠在该尺寸只留小点。它们是静态细节，随帽子运动。
- J149。原手指齐长，指根直接截断，拇指藏进橹里。[三倍线性画幅局部](../evidence/exhibit/landing/U149hand/print.png)看得最清楚。用橹轴的法平面定义握姿，按持握处半径绕入四指，指间改变长度、粗细和关节处转角，再从掌侧引出下托的拇指。[原大](../evidence/exhibit/landing/U149pick/print.png)能看见手由上向下合拢和下方的拇指。放大后仍有少量关节高光，指甲与皮肤纹路简化。

### 第十一次南岸复盘

![原手与按橹轴制作的手](../evidence/exhibit/landing/U149hand/print.png)

采用 J146 的桥刻、J148 的笠面与 J149 的握姿。三种细节都要在印刷画面中回看。舟子承担引导视线的作用，靠暖木和冷布之间的颜色过渡，保留脸在帽檐下的阴影。单列展板工程 J149P。影片、网页所用的六条轨道和十二份原工程保留。形体沿用了已有关节设置，需要再次检查整段握姿、脚底和衣袖。

~~~bash
scripts/cloud.sh scripts/river.py build/print149 J-weir --base J132P --revision 149 --id J149P --station -16.573 --frames 84 --width 896 --samples 10 --bounces 4 --save
scripts/cloud.sh scripts/landing_print.py build/grip-proof evidence/exhibit/landing/U148-hand evidence/exhibit/landing/U149-hand
~~~

### J149P · 从仓库独立恢复

[工程记录](snapshots/J149P.json) · [小幅全景](../evidence/exhibit/landing/J149P/J-weir.png) · [完整开合](../evidence/exhibit/landing/qa/landing.json) · [接触](../evidence/exhibit/landing/qa/scull.json) · [衣袖](../evidence/exhibit/landing/qa/mantle.json) · [灯面](../evidence/exhibit/landing/qa/lamp.json)

从独立对象库取回新件和基底，解出 177,293,550 字节。再从工作区恢复，逐字节对上本次保存工程的解压内容。168 帧内，面部、短须和竹篾的形态键与原笠各时点权重相等。手随支点移动，记录两只手与两侧袖口最近采样间距的最大值为 3.602 毫米以内，橹柄净距大于 101 毫米。两臂上段无样本穿过蓑衣内胎，最小内侧间距约 4.15 毫米。船尾补光的发光面扫过石券时未碰到桥。检查限于选定的表面和时点，不证明指腹或每根草纤维存在物理接触。工程中的旧头、胡须、手掌和卷线均可找回。

~~~bash
python3 scripts/restore.py J149P
mkdir -p build/print-motion
scripts/cloud.sh scripts/mantle_qa.py checkpoints/J149P.blend build/print-motion/mantle.json --check
scripts/cloud.sh scripts/landing_qa.py J149P build/print-motion
~~~
