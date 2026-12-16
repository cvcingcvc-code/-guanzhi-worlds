# 主画面与辅助静帧

[双景原生 3840 × 2160 展板主图](../../docs/exhibit.md) · [万重宫阙](../exhibit/S85print/A-rise.png) · [一橹近岸 J149P](../exhibit/J149Pprint/J-weir.png) · [两版原大对照](../../evidence/exhibit/J149P/detail.png)

原图目录保存相机直接写出的 PNG、执行参数 run.json 与帧凭据 frames.jsonl。尺寸、帧号、位置、焦距、色彩管理、采样、反弹、耗时与 SHA-256 可查。图中的光影、天气和运动都来自实际场景。静帧与运镜输出分开。带 print 后缀的目录为静帧调色，保留输入签名与处理参数，不会覆盖相机原图。

## 雪落京华

### A · 万重宫阙

[1920×1080 展示版](snow/Aprint/A-rise.png) · [相机原图](snow/A/A-rise.png) · [原始参数](snow/A/run.json) · [调色凭据](snow/Aprint/receipt.json) · [可编辑 S85](../../docs/snapshots/S85.json)

![雪后，雁群穿过内苑上空](snow/Aprint/A-rise.png)

晨光照到重檐与汉白玉台，御道的暗面穿过三券门，与中桥相接。五只雁从左侧暖雾中经过，最下一只靠近檐角。相比 S59，前门正脊两侧露出的金瓦长度不同，东西两侧的前阙各有风积，后院的台阶与曲折回廊接入视线。远殿轮廓仍较密，最远端的窗扇只读得到明暗关系。T05 展示版保留阴影冷色，使迎光积雪偏暖，压低边角。静帧没有时间平滑。

S85 第 84 帧，76.38 mm，对焦距离 471.44 米，f/8，40 样、4 次反弹，静帧关闭快门模糊。并行环境中墙钟时间 2604.334 秒，峰值 RSS 5215.55 MiB。

```bash
python3 scripts/restore.py S85
scripts/cloud.sh scripts/plates.py checkpoints/S85.blend build/axis85 --mode beauty --frame 84 --width 1920 --samples 40 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/axis85
scripts/cloud.sh scripts/finish.py build/axis85 build/axis-print T05 --still
scripts/cloud.sh scripts/verify_print.py build/axis85 build/axis-print build/axis-print/receipt.json
```

#### 中轴旧版 S59 · 风积调整之前

[下载 1920×1080 原图](snow/A59/A-rise.png) · [原始参数](snow/A59/run.json) · [可编辑 S59](../../docs/snapshots/S59.json)

![承霁殿主轴、三桥和临霄门](snow/A59/A-rise.png)

S59 镜头第 84 帧，76.38 mm，f/8。40 样、4 次反弹，定格快门关闭运动模糊，保留场景原有薄雾。检查了主殿翼角、牌匾、三路台阶、中桥与侧墙。金瓦在山面与檐口断开露出，两段阴影把前门压低。两座前阙屋面的雪斑轮廓仍偏相似，后续在 S69–S70 调整了风积。云端 4 核配额与其他作业并行，单帧墙钟时间约 999.81 秒，峰值 RSS 5236 MiB。

```bash
python3 scripts/restore.py S59
scripts/cloud.sh scripts/plates.py checkpoints/S59.blend build/axis --mode beauty --frame 84 --width 1920 --samples 40 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/axis
```

若要核对素模，将输出换至新目录，指定 `--mode clay`。该模式保留镜头、物体和光向，覆盖可见材质并换中性光，关闭合成、粒子和布光用的云影挡板。另有 `--mode clear` 保持材质和照明，关闭合成雾与飘雪。重算不覆盖原有输出，原工程保持不变。

### B · 雪过西城台

[下载 1920×1080 原图](snow/B/B-gallery.png) · [原始参数](snow/B/run.json) · [可编辑 S55](../../docs/snapshots/S55.json)

[T04 调色版 1920×1080](snow/Bprint/B-gallery.png) · [处理记录](snow/Bprint/receipt.json)

![转过城台看三桥与远殿，T04](snow/Bprint/B-gallery.png)

展示版使用固定冷调曲线，暖窗与朱墙按平滑色差权重保留，未做时域处理。上方链接可切换到中灰偏暖的原图。

S55 第 84 帧，城墙从左下推向右上，暖窗收在中景。远山被压到很浅的灰蓝，皇城远处的屋面也因此失去一部分轮廓。镜头前雪片、背后的匾额和山花一起检查，靠近镜头的雪有沿风向的短尾，瓦当和暖窗没有被全屏雾盖住。为保留 B 轨道一致性，本张采用 S55 的雪形，后续的分屋调整只用于 A。

主场景 36 样、雪层 24 样、4 次反弹，采用动画快门。并行环境中墙钟时间 1186.825 秒，峰值 RSS 5170.8 MiB。Blender 进程在写图完成后退出时报告一个约 8 字节的未回收内存块。进程退出码正常，2,939,883 字节原图通过 PNG、尺寸、帧号与哈希验证。此记录未推断常驻内存表现。

```bash
python3 scripts/restore.py S55
scripts/cloud.sh scripts/plates.py checkpoints/S55.blend build/gallery --mode beauty --frame 84 --width 1920 --samples 36 --bounces 4
scripts/cloud.sh scripts/audit_frames.py build/gallery
scripts/cloud.sh scripts/finish.py build/gallery build/gallery-print T04 --still
scripts/cloud.sh scripts/verify_print.py build/gallery build/gallery-print build/gallery-print/receipt.json
```

### C · 宫灯初上

[下载 1920×1080 原图](snow/C/C-lantern.png) · [参数](snow/C/run.json) · [可编辑 S82](../../docs/snapshots/S82.json) · [原图同位置对比](snow/C/fixed.json)

![朱漆廊柱、六角提灯与透雕铜炉](snow/C/C-lantern.png)

门扇和朱柱把光线切成交替的明暗。沿扫过的雪向前，第一盏宫灯仍然能看清金箍和梅花。最右侧台阶的第一块石板升高 6 mm 后，压着阴影的黑块消失，白石边与雪都在。与 S68 同时刻、同机位、同采样，右下裁切区与其余区域平均绝对色差分别为 2.49/255 与 0.016/255。[六帧复查](../../evidence/motion/S82/treads.png)也保留了这个变化。右上斗栱在逆光中仍暗，檐柱间的窄条透天光由实景遮挡形成。

C-lantern 第 84 帧，38.41 mm，f/3.78，对焦 18.96 m，40 样、4 次反弹。拍摄静帧关闭运动模糊。并行计算墙钟时间 2180.766 秒，峰值 RSS 5274.16 MiB。

```bash
python3 scripts/restore.py S82
scripts/cloud.sh scripts/plates.py checkpoints/S82.blend build/porch82 --mode beauty --frame 84 --width 1920 --samples 40 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/porch82
scripts/cloud.sh scripts/compare_region.py showcase/stills/snow/C68 build/porch82 1671 758 1793 869 84
```

#### 灯廊原 S68 · 定位问题的对照

右下首级与台缘同高的黑块已在 [S82 试片](../../evidence/v3/S82/C-lantern-0084.png)修正。保留这张原图用于回溯。

[下载 1920×1080 原图](snow/C68/C-lantern.png) · [原始参数](snow/C68/run.json) · [可编辑 S68](../../docs/snapshots/S68.json) · [像素与构件对应](snow/C68/surfaces.json)

![六方宫灯、窗棂、铜炉与雪地](snow/C68/C-lantern.png)

镜头贴着承霁殿前檐向东看。第一盏宫灯的梅纹与穗子在门扇的暗部前停住，第二盏开始与暖窗相叠。沿一侧扫开的湿石板，能看到炉脚、雪堆、石础和栏杆在不同距离的遮挡。柱漆上宽亮带和铜箍的窄反光都能辨认。檐下斗栱最深处仍偏暗，远排灯具的规律性较强。

放大后重点回查了最右侧柱间竖向亮隙和阶旁暗色小面。按左上角为原点，像素 (1602,405) 与 (1609,405) 分别命中距相机约 55.08 m 和 61.08 m 的檐柱，中间的 (1605,405) 从开间边缘直接见天。右下的 (1726,795)、(1726,804) 都命中第三层阶石，(1665,1018) 落在后补的镶面石。中间的反光窄条在格心和门框上。抽样用镜头中心射线，不能推断离焦、反射来源或遮挡边缘的每个像素。

S68 第 84 帧，38.41 mm，f/3.78，焦点约 18.96 m，40 样、4 次反弹，静帧关闭快门模糊。并行作业中单张墙钟时间 2334.89 秒，峰值 RSS 5248.34 MiB，PNG 2,716,200 字节。

```bash
python3 scripts/restore.py S68
scripts/cloud.sh scripts/plates.py checkpoints/S68.blend build/porch --mode beauty --frame 84 --width 1920 --samples 40 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/porch
scripts/cloud.sh scripts/pick_surface.py checkpoints/S68.blend build/porch build/surfaces.json 84 1599,405 1602,405 1605,405 1609,405 1602,459 1726,795 1726,804 1734,802 1720,818 1698,820 1027,542 1021,543 1018,541 1201,423 674,387 825,352 1228,815 1665,1018 1358,735 1159,559 1463,200
```

### P2 · 承霁殿

[1920×1080 原图](snow/P2/C-plaque.png) · [参数](snow/P2/run.json) · [用时和签名](snow/P2/frames.jsonl) · [S105P 工程](../../docs/snapshots/S105P.json) · [六处同位对照](../../docs/production.md#檐下彩作的整幅回读--s105p)

![匾额两侧的枋心彩作、层叠的斗栱和灯下的朱漆隔扇](snow/P2/C-plaque.png)

题额自右向左读“承霁殿”。框上的金色凸点与瓦当相接，视线沿着枋心的卷草与斗口转向两盏灯。晴光下仍保留檐下阴影。此幅用于细部展示。44.412 mm，36 样，4 次反弹。与其他任务并行时耗时 1849.691 秒，峰值 RSS 5077.47 MiB。

```bash
python3 scripts/restore.py S56P
scripts/cloud.sh scripts/paint_study.py build/paint-again --id S105P --revision 105 --width 1920 --samples 36 --bounces 4 --save
scripts/cloud.sh scripts/audit_frames.py build/paint-again
```

### P · 承霁殿旧稿

[下载 1920×1080 原图](snow/P/C-plaque.png) · [原始参数](snow/P/run.json) · [可编辑 S56P](../../docs/snapshots/S56P.json)

![朱柱间的题额、上下重檐与两盏梅花宫灯](snow/P/C-plaque.png)

沿用 S56 的光位和构图。匾额按横匾传统自右至左读“承霁殿”。右上留一线晴空，顺着瓦当和滴水的斜线向下看，门扇前两盏灯分别落在明暗不同的开间。放大后能看到金字面的斑点、斗口的金线和灯穗分股。梁枋间的斗栱大半藏在暗部，远排门扇的窗纸色泽仍偏整齐。这张补充轴线镜头不易看清的檐下细部。

44.412 mm，36 样、4 次反弹。并行时墙钟时间 1998.833 秒，峰值 RSS 5319.3 MiB。录入额外的 S56P 以固定此静帧。重算时使用空的输出目录。

```bash
python3 scripts/restore.py S30
scripts/cloud.sh scripts/cinema.py build/plaque C-plaque --id S56P --sky Sun --base checkpoints/S30.blend --land 1 --test 13 --width 1920 --samples 36 --bounces 4 --save
scripts/cloud.sh scripts/audit_frames.py build/plaque
```

### D · 引凤

[1920×1080 原图](snow/D/D-sky.png) · [参数](snow/D/run.json) · [S100 工程](../../docs/snapshots/S100.json) · [原位比较](snow/D/compare.json)

![雪沿与釉面，引凤和卷云脊端](snow/D/D-sky.png)

右上方原先伸出的两片硬角改成了卷云，釉色从隆起处的亮黄过渡到下缘积釉的栗褐。前三只走兽与引凤保持高低错落，近端瓦当补齐了花瓣和翻边。凤首与脖颈之间的横缝消退，颌下有三片短羽，额头仍有一处较平的亮面。保留此版，原 S80 在下方。

两版均用第 1 帧、60.79 mm、焦距平面距相机约 7.42 米、f/2.82，36 样、4 次反弹，关闭运动模糊。对齐后，脊口与末端瓦当矩形内的平均绝对通道变化为 18.01/255，其余区域为 2.38/255。并行墙钟时间 2105.262 秒，峰值 RSS 5261.34 MiB。

```bash
python3 scripts/restore.py S100
scripts/cloud.sh scripts/plates.py checkpoints/S100.blend build/final-hip --mode beauty --frame 1 --width 1920 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/final-hip
scripts/cloud.sh scripts/compare_region.py showcase/stills/snow/D80 build/final-hip 1320 178 1729 927 1
```

#### 脊口与釉面旧版 S80

[1920×1080 原图](snow/D80/D-sky.png) · [实拍参数](snow/D80/run.json) · [S80 工程](../../docs/snapshots/S80.json)

![琥珀釉引凤与座下卷草](snow/D80/D-sky.png)

S80 第 1 帧，60.79 mm，焦点约 7.42 米，f/2.82。36 样、4 次反弹，关闭运动模糊。云端并行墙钟时间 1839.31 秒，峰值 RSS 5281.37 MiB。暖釉上的反光与雪沿能分开，金色翼筋和颈羽在灰白天空前能读出来。高清图也暴露了新的问题。末端三枚莲瓣当面比同排其余的简单，右侧脊口有突出的棱角，头颈起伏之间还有一道硬边。这张留作进一步修改的起点。

```bash
python3 scripts/restore.py S80
scripts/cloud.sh scripts/plates.py checkpoints/S80.blend build/finch --mode beauty --frame 1 --width 1920 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/finch
```

### E · 御桥霏雪

[1920×1080 原图](snow/E/C.png) · [实拍参数](snow/E/run.json) · [S95 工程](../../docs/snapshots/S95.json) · [灰模与清场对照](../breakdown/bridge/clear/C.png)

![承霁殿与执伞人](snow/E/C.png)

宫殿的地面视角保留了 P2 的相机名 C。站在御桥边向上看，红伞与暖窗分开，承霁殿三字、滴水下的彩绘、中央浮雕和两侧的扫雪台阶都能读出。湿石只接到几处橙色灯影，桥面上没有整片发白。伞上的梅梢、衣摆的双层细边和鞋底接触均可辨认，肩部的毛领仍偏块状。这是带原创静态人物的定帧。

S95 第 84 帧，24.2 mm，36 样，4 次反弹，另算 24 样静止雪层，未开快门模糊。并行墙钟 776.515 秒，峰值 RSS 5355.54 MiB。Blender 退出时有约 8 字节的未释放内存提示，退出码、PNG 尺寸、字节数和签名检查均通过。

```bash
python3 scripts/restore.py S95
scripts/cloud.sh scripts/plates.py checkpoints/S95.blend build/bridge95 --mode beauty --frame 84 --width 1920 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/bridge95
```

## 烟雨江南

### 东廊 · 一舟过雨

[1920×1080 展示版](river/J133print/J-stern.png) · [原图](river/J133/J-stern.png) · [渲染记录](river/J133/frames.jsonl) · [分色记录](river/J133print/receipt.json) · [灰模](../breakdown/river/) · [可编辑 J133](../../docs/snapshots/J133.json)

![舟灯与柳树，桥后有一座塔](river/J133print/J-stern.png)

沿埠头看到背向观众的小舟，右边廊柱只露一段，柳树引向桥洞和雾中的塔。油灯在船篷下，反光被舟前短波截成几段。R02 让暗水趋蓝，保留茶寮和船内的橙色。31.07 毫米，焦点约 11.02 米，本轮云端并行墙钟 2627.595 秒，峰值 RSS 3187.72 MiB。

### 听雨桥 · 桨声过拱

[1920×1080 展示版](river/J134print/J-archway.png) · [原图](river/J134/J-archway.png) · [渲染记录](river/J134/frames.jsonl) · [分色记录](river/J134print/receipt.json) · [可编辑 J134](../../docs/snapshots/J134.json)

![拱石下的船夫与篷内暖光](river/J134print/J-archway.png)

从河道另一侧望向桥额，题字由右向左。留出最高的石榴头，斗笠轮廓落在桥洞的亮雾里。保留 [J57 前版](river/J57/J-archway.png)检查裁边。[J70 旧光位](river/J70print/J-archway.png)曾在右拱留下亮痕，经过[同秒复验](../../docs/motion-river.md#j82-同一秒复验)，延续修正后的灯光。R04 保留水面黑位，提高低亮度暖木的板缝可见度。32.343 毫米，焦点约 10.16 米，本轮云端并行墙钟 2802.346 秒，峰值 RSS 3222.78 MiB。

两图均按第 84 帧、36 样、4 次反弹，关闭快门模糊，未关闭景深。使用[已恢复的工程](../../docs/handoff.md)重算。不同 CPU 及降噪库可能造成微小差异。

```bash
python3 scripts/restore.py J133 J134
scripts/cloud.sh scripts/plates.py checkpoints/J133.blend build/east-gallery --frame 84 --width 1920 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/plates.py checkpoints/J134.blend build/rain-arch --frame 84 --width 1920 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/finish.py build/east-gallery build/east-print R02 --still
scripts/cloud.sh scripts/finish.py build/rain-arch build/arch-print R04 --still
```

保留早版[东廊 J56](river/J56print/J-stern.png)和[听雨桥 J82](river/J82print/J-archway.png)。对照[柳梢、桥栏和斗笠的原尺寸切片](../../docs/air.md#k06--东廊-1080p-复查)。


[蓑衣高清对照](../../docs/motion-river.md#蓑衣--两镜高清回看)逐处比较了改衣前的[东廊 J91](river/J91print/J-stern.png)和[过桥 J92](river/J92print/J-archway.png)。更正版本索引时一并核对了旧记录。旧版 300.25 和 326.17 秒各对应 J56、J82。J91 本轮云端并行墙钟 1832.018 秒，峰值 RSS 3275.07 MiB。J92 本轮云端并行墙钟 1928.719 秒，峰值 RSS 3291.36 MiB。以上墙钟受同一时段其他渲染任务影响，不能直接用于比较两种实现。

### 隔水问茶 · 雨后茶席

[1920×1080 展示版](river/J83print/J-after.png) · [原图](river/J83/J-after.png) · [渲染记录](river/J83/frames.jsonl) · [分色记录](river/J83print/receipt.json) · [可编辑 J83](../../docs/snapshots/J83.json)

![小木盘上的一杯茶，隔岸船篷正滑过石拱](river/J83print/J-after.png)

近处提梁缠着一圈圈细藤，几片柳叶嵌进陶壶。远处的船只留一盏灯清楚可辨。沿用东廊 R02，壶身与茶汤保留暖色，桥头石和河面略转冷。[早版 J72](river/J72/J-after.png)可见茶盘角端的黑块和石栏上的跳点。[J80](river/J80print/J-after.png) 拱下仍有白角，J83 缩小随船补光，远窗与券石分开。第 84 帧，26.452 毫米，对焦约 0.702 米，f/4.67。36 样、4 次反弹，标准托管 CPU 377.50 秒，峰值 RSS 3578.85 MiB。

```bash
python3 scripts/restore.py J83
scripts/cloud.sh scripts/plates.py checkpoints/J83.blend build/tea-shot --frame 84 --width 1920 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/finish.py build/tea-shot build/tea-print R02 --still
scripts/cloud.sh scripts/verify_print.py build/tea-shot build/tea-print build/tea-print/receipt.json
```

### 临水 · 摇一支长橹

[1920×1080 展示版](river/J132Pprint/J-weir.png) · [原图](river/J132P/J-weir.png) · [日志](river/J132P/frames.jsonl) · [分色记录](river/J132Pprint/receipt.json) · [工程 J132P](../../docs/snapshots/J132P.json)

![橹和水线，岸上晾着蓝布](river/J132Pprint/J-weir.png)

船夫转身，蓑草落在青布袖外，长橹越过船尾，入水处的一小圈亮纹正对着窗光。30.561 毫米，并行墙钟 2377.305 秒，峰值 RSS 3280.92 MiB。[原衣 J117P](river/J117Pprint/J-weir.png)。

### 楼上 · 南埠雨歇

[1920×1080 展示版](river/J139Pprint/J-porcelain.png) · [原图](river/J139P/J-porcelain.png) · [日志](river/J139P/frames.jsonl) · [分色记录](river/J139Pprint/receipt.json) · [工程 J139P](../../docs/snapshots/J139P.json)

![圆窗旁的乌篷船与石拱桥，屋檐沿着左岸退到雨雾中](river/J139Pprint/J-porcelain.png)

隔着楼廊，檐口弧线、花窗和桥洞依次向水面落下。上游的灯光被船尾的波纹打散。用修改过的两重木檐和花窗重出第 84 帧。35.12 毫米，36 样，4 次反弹，墙钟 1369.011 秒，峰值 RSS 3435.99 MiB。[檐下三处对照](../../docs/cove.md#楼上望桥--高清檐口)。

### 楼上 · 南埠雨歇旧稿

[1920×1080 展示版](river/J132Hprint/J-porcelain.png) · [原图](river/J132H/J-porcelain.png) · [日志](river/J132H/frames.jsonl) · [分色记录](river/J132Hprint/receipt.json) · [工程 J132H](../../docs/snapshots/J132H.json)

![两岸粉墙与远处山脊，前景是一篮橘子和盆兰](river/J132Hprint/J-porcelain.png)

两排房子从近处错开，河道在桥后往一侧拐去。站在楼上，先看到一只小船，再看到河埠和桥后的房子。35.12 毫米，并行墙钟 2271.277 秒，峰值 RSS 3345.71 MiB。[早版山形 J112P](river/J112Pprint/J-porcelain.png) · [高清前后对照](../../docs/cove.md#从水面到楼上--两张-1080p)。

```bash
python3 scripts/restore.py J132P J139P
for name in J132P J139P; do
  scripts/cloud.sh scripts/plates.py "checkpoints/$name.blend" "build/still-$name" --frame 84 --width 1920 --samples 36 --bounces 4 --no-blur
  scripts/cloud.sh scripts/finish.py "build/still-$name" "build/print-$name" R02 --still
  scripts/cloud.sh scripts/verify_print.py "build/still-$name" "build/print-$name" "build/print-$name/receipt.json"
done
```
