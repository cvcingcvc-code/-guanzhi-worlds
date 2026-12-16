# 拆开看 · 24 秒答辩辅助片

[剪辑](edit.md) · [明间和乌篷船](structure.md) · [原场景材质](materials.md) · [取景与排版程序](../scripts/making.py) · [接片与回读](../scripts/making_cut.py)

用两轮各十二秒说明制作。静止画面留给同机位看设计变化，成组的构件在三维空间里拆开。最后看同一批材质如何出现在运动镜头里。全片不铺音乐，留给答辩者讲解。静态比较只裁取对应像素，无变形、视差合成或补帧。

|时间|雪落京华|时间|烟雨江南|
|---|---|---|---|
|0–4 秒|S05 体块、S70 灰模、S85 光雪|12–16 秒|J00 体块、J56 灰模、J133 舟与柳|
|4–8 秒|明间的筒瓦、板瓦与斗栱|16–20 秒|乌篷的篾席、篷弓和舱骨|
|8–12 秒|灯廊 1–96 帧，漆柱与铜炉|20–24 秒|茶席 73–168 帧，紫砂与油篾|

## E01–E05 · 第一次复盘

均为 1280 × 720，表格中选帧序号从 1 起。版式样张的灯廊和水乡采用当前片的未调色原帧。每轮保留整幅 PNG 摘要和 672 宽的实图缩本。E01 到 E04 各自用当轮的 `changes.diff` 从 E05 [源程序](../scripts/making.py)还原，已按文件字节核对。

|轮次|同条件比较|主要问题、改动和保留意见|
|---|---|---|
|[E01](../evidence/motion/making/E01/frames.json)|[灯廊 46](../evidence/motion/making/E01/03-46.jpg) · [茶席 46](../evidence/motion/making/E01/06-46.jpg)|试样与名字难配、演示对象不明显、右图说明离图远。先解决材质对应。保留左右两种信息的分栏和实物比例。|
|[E02](../evidence/motion/making/E02/frames.json)|[灯廊 46](../evidence/motion/making/E02/03-46.jpg) · [茶席 46](../evidence/motion/making/E02/06-46.jpg)|把字移到对应样品的正上或正下，右图说明放到镜头下方。名字更易定位。灰模比较的时间方向和标签冲突、过渡中变化位置不清、成片停留较短。优先改方向。|
|[E03](../evidence/motion/making/E03/frames.json)|[改前 69](../evidence/motion/making/E02/04-69.jpg) · [改后 69](../evidence/motion/making/E03/04-69.jpg) · [雪 28](../evidence/motion/making/E03/01-28.jpg)|保持相机和 23 帧过渡长度，旧图在左，新图从右出现，桥拱和屋脊接得上。拆件后两层瓦难叫出名称、尺度不明、指示线有可能挡住移动部件。先解决构件辨识。|
|[E04](../evidence/motion/making/E04/frames.json)|[明间前](../evidence/motion/making/E02/02-93.jpg) · [明间后](../evidence/motion/making/E04/02-93.jpg) · [船前](../evidence/motion/making/E02/05-93.jpg) · [船后](../evidence/motion/making/E04/05-93.jpg)|构件完全分开后引线淡入。半程没有压住运动边缘。模型柱心距取 [68/11 米](../scenes/v3/carpentry.py)，船身名义长度取 [2 × 3.06 米](../scenes/jiangnan/skiff.py)，不含橹。剩余问题为试样太多、标题与当前混合画面的关系不清、投影时小字偏细。先集中视线。|
|[E05](../evidence/motion/making/E05/frames.json)|[灰模 69](../evidence/motion/making/E05/04-69.jpg) · [灯廊 46](../evidence/motion/making/E05/03-46.jpg) · [茶席 46](../evidence/motion/making/E05/06-46.jpg)|加重当前使用的两个试样名称，滑动时并列标出两张底片，金色线段按占比伸缩。尺寸没有挤到图边。代价是对比页有两处强调色。只读亮起的材质名称即可讲清一段，详细比较用静止页。|

## 试剪回放

![六段各取五帧](../evidence/motion/making/E05/trial/sequence.jpg)

[E05 试片](../evidence/motion/making/E05/trial/timing.mp4) · [轨道与用片](../evidence/motion/making/E05/trial/plan.json) · [576 帧逐格差](../evidence/motion/making/E05/trial/comparison.json) · [编码回读](../evidence/motion/making/E05/trial/check.json)

两套比较底片均先核[机位](../evidence/web/plates.json)，构件按装配片的第 7–42 帧取 36 张原始 RGBA。前端维持装配原位 21 格，分开后持续 41 格，后者含引线淡入。材质段各用 96 张不同的 Cycles 相机帧。逐章看，瓦面先离开斗栱，下层窗格和朱柱仍有短时重叠。船尾长橹移到左侧，能看清船壳下部。最后两秒乌篷进入桥下，茶盏已虚。保留这一版时长。

读回 24 fps、BT.709、24 秒，共 576 帧，六个章节均从关键帧起。与送编码前相比，按 160 × 90 区域平均后的 RGB 绝对差，逐帧均值上限 0.472 个码值。两次过渡、构件实动和运镜未读出相邻重复画面。小图的平均值用于检查错序或颜色偏差，不能替代原尺寸审图。

```bash
scripts/cloud.sh scripts/making.py build/compare69 --step 0 2 --sample 69
scripts/cloud.sh scripts/making_cut.py build/process-study --work build --study
```

试剪需要保留的 `build/Mingjian-move`、`build/Skiff-move`、`build/reel-C3` 与 `build/reel-J90R`。保留未调色试验，成片改用通过相机和印片核验的两套图。

## 两套调色原图与第二次剪辑

[24 秒拆解片](../showcase/films/making/process.mp4)　[用图和轨道](../showcase/films/making/plan.json)　[解码检查](../showcase/films/making/check.json)　[逐帧比较](../showcase/films/making/comparison.json)

![每章五个时点，按播放顺序](../showcase/films/making/sequence.jpg)

保留原时长和色板，换入灯廊 T02 和茶席 R02 的 PNG，装配保留带透明度的两组图。顺着分解图看，屋面两层在浅底上能分开，斗口内的细金线已经不易读，仍需静帧说明。乌篷从艇身提起后，篾篷与船底弧度可以比较。材质章尾部，灯廊留着铜炉上的光带，茶席能看见桥下的暖光从壶后移出。六章全部从关键帧开始，576 帧的时间戳按 24 fps 对齐。对送编码前后的 160 × 90 缩图逐一比较，最大帧平均绝对差为 0.477/255。

另走了一次[仓库内已有影片的重建路径](../evidence/motion/making/rebuild/plan.json)。这里用拆装片和两条无声镜头，跳过未入库的动画 PNG 目录。输入方式之外的剪辑、字体、工具、构件时点和章节顺序相同。两次编码都会引入损失。对[两次解码检查](../evidence/motion/making/rebuild/check.json)的 1280 × 720 RGB 画面逐帧求每通道平均绝对差，整体 0.316/255，最大 0.759/255，出现在从零起算的第 287 帧。[每帧明细与位置](../evidence/motion/making/rebuild/review.json)。

![每章一对，左侧由 PNG 制成，右侧由已交付影片复剪](../evidence/motion/making/rebuild/matched.png)

近看灯罩金边和竹篾交叉处，右图的细线稍软。保留从原帧制作的版本。若只剩仓库，可按下方命令复剪做对照，不能宣称恢复了编码前的每个像素。第一条命令仅用仓库内的素材。

~~~bash
scripts/cloud.sh scripts/making_cut.py build/process-recovery
scripts/cloud.sh scripts/rebuild_movie.py making showcase/films/making build/process-recovery build/process-comparison
scripts/cloud.sh scripts/making_cut.py build/process-original --work build
~~~
