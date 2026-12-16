# 建模源码导读

[回到首页](../README.md) · [看六个镜头](../showcase/README.md) · [找 Blender 工程](../showcase/editable/) · [查看网页实现](../web/README.md)

读懂一个构件，就能顺着它找到整座场景的制作方法。下面两张图分别对应承霁殿正中的一间和江南水巷里的一条船。点击图片可以看构件逐层拆开。

| 雪落京华 · 承霁殿明间 | 烟雨江南 · 乌篷船 |
|:---:|:---:|
| [![柱础、隔扇、斗栱和屋瓦分层示意](../web/plates/joinery.webp)](../showcase/films/studies/joinery/joinery.mp4) | [![船壳、舱骨、舱板与篷席分层示意](../web/plates/skiff.webp)](../showcase/films/studies/skiff/skiff.mp4) |

## 从一个开间到整座宫殿

先看[明间实图和装配顺序](../docs/structure.md)。两根柱子之间是一个开间。相邻的开间共享一根柱子，怎样避免在交界处重复生成构件？

1. [carpentry.py](v3/carpentry.py) 中的 `BAY = 68/11` 给出约 6.18 米的柱距。`bay()` 生成一个开间的木构，参数 `right` 决定是否补齐右端柱头上的斗栱。
2. [elevation.py](v3/elevation.py) 的 `main()` 先排出 12 条柱轴，再用 `repeat()` 沿横向布置 11 个开间。只在最东端启用 `right=True`。对照 [joinery.py](v3/joinery.py) 的 `doors()`，看正中的隔扇与两侧槛窗如何变化。
3. [roof.py](v3/roof.py) 中的 `Pitch` 和 `eave()` 控制屋面与檐口。回到 [palace.py](v3/palace.py) 的 `develop()`，可以看到各版怎样加入重檐、台基、门楼与桥岸。

[早期宫城布局](imperial/precinct.py) · [共用网格工具](snow/meshkit.py) · [飞雪](v3/snowfall.py) · [相机轨道](v3/moves.py) · [雪景制作入口](../scripts/studio.py)

## 从一块船板到一次过桥

先看[桨声过拱](../showcase/films/J134/river-arch.mp4)，留意船头转向与水纹出现的时刻。

1. [skiff.py](jiangnan/skiff.py) 的 `plank()` 按船身纵向位置和高度计算板材边缘。`keel()` 将两侧截面连成船壳，`shelter()` 沿弧线搭出篷架和篷席。
2. [voyage.py](jiangnan/voyage.py) 的 `route()` 算出弯曲航线的累计长度。`set_boat()` 按已走过的距离取得位置和朝向，再为船体写入关键帧。
3. 对照 [scull.py](jiangnan/scull.py) 的摇橹动作和 [wake.py](jiangnan/wake.py) 的水纹，再看[一次过桥镜头的修改记录](../docs/motion-river.md#桨声过拱--七段合成七秒)。画面里的亮斑为什么到了第 103 帧才明显？[排查过程](../docs/interview.md#怎样发现静帧会漏掉的问题)记录了判断依据。

[河岸与石桥](jiangnan/blocks.py) · [沿河民居](jiangnan/village.py) · [雨丝和水圈](jiangnan/rain.py) · [逐版增补](jiangnan/develop.py) · [江南制作入口](../scripts/river.py)

## 选一个方向继续看

| 想了解的内容 | 代码 | 实例 |
|---|---|---|
| 让划水声跟上橹叶 | [soundscape.py](../scripts/soundscape.py) | [立体声与声画同步](../docs/music.md) |
| 在六个镜头间切换、题字和落款 | [reel.py](../scripts/reel.py) · [film_titles.py](../scripts/film_titles.py) | [剪辑时间线](../docs/edit.md) |
| 把三维模型放进网页 | [index.ts](../web/src/index.ts) · [weather.ts](../web/src/weather.ts) | [接入示例](../web/example.js) · [实测画面](../docs/realtime.md) |

**想打开工程时**，先按[镜头名和工程号](../showcase/editable/#只做一个镜头)选择快照。上面的 Python 文件依赖 Blender、项目模块和对应的场景版本。以成片为准复看时，直接恢复拍摄快照即可。[云端环境与恢复步骤](../docs/handoff.md)说明了如何重建和校验。

**做毕设时**，可以从一个具体问题开始，例如给自己的建筑设定柱距，比较正面与斜侧视角下的柱列遮挡。保留自己的草图、参数和对照图，引用时列出参考的文件、版本和改动。
