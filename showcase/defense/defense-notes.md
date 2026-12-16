# 观止 · 山河    /    毕业设计答辩 · 讲述提纲

## 01　观止 · 山河

《观止·山河》把一条皇城中轴和一段水巷并置。两处都通过门洞、桥和灯来引导视线。先看观众会看到的画面，再回到可检查的结构、动作与性能。

[vision.md](../../docs/vision.md) · [roadmap.md](../../docs/roadmap.md)

## 02　同一盏灯，两种观看距离

在宫城，人首先是一把伞，走近才能看清檐下的彩画。江南从一杯热茶开始，视线最后落在河上。比较两幅图中最亮的暖色，看它们怎样分别暗示尺度和生活。这里借鉴传统建筑关系，承霁殿和听雨桥均为原创场景设计。

[vision.md](../../docs/vision.md) · [imperial-references.md](../../docs/imperial-references.md) · [new-references.md](../../docs/new-references.md)

## 03　用相同镜头看灰模

第一张是保存的 S05 灰模。把 S70 第 84 帧相机反放回旧工程，在同一方向的中性光下比较。此处先看两侧体量、中轴的层层遮挡和门券内部。没有把后来的调色或飞雪当成几何改进。

[README.md](../../showcase/breakdown/README.md) · [production.md](../../docs/production.md) · [plates.py](../../scripts/plates.py)

## 04　先做承霁殿的一个开间

明间指中间的一个开间。先只做约 6.18 米宽的一间，检查门扇是否在柱后，斗栱能否将视线带向屋檐，雨水从哪里排出。拆件使用 S10 同一批网格，拆开距离只为阅读。和主机位一起核对后才扩展到整排。模型没有做结构承载计算。

[structure.md](../../docs/structure.md) · [joinery.py](../../scenes/v3/joinery.py) · [roof.py](../../scenes/v3/roof.py) · [parts.py](../../scripts/parts.py)

## 05　细节应该从什么距离成立

一间做完以后，先比较相同取景下的门和檐。先比较哪些轮廓值得保留，再由脚本将选中的结构沿柱网复用。打开 S10 的匾、门环和中轴图，可以分辨近处是实做的门钉、金回纹与铺首，退后则主要读到挑檐和阴影。

[production.md](../../docs/production.md) · [Full.png](../../evidence/v3/S10/Full.png) · [A.png](../../evidence/v3/S10/A.png)

## 06　相同形状如何表现两地气候

从真实工程读取材料节点，放在直径 41 厘米的同一几何试件上。先在每张图内部比较相同光源下的高光和凹处。两组为突出各自纹理，棚灯不同，不能据此测两地的反射率差。江南的墙有水痕，青瓦吸收天光，京华的釉却会留下亮边。

[materials.md](../../docs/materials.md) · [swatches.py](../../scripts/swatches.py) · [rubbed.py](../../scenes/v3/rubbed.py) · [soak.py](../../scenes/jiangnan/soak.py)

## 07　雪薄的地方更能读出人的活动

观察风雪长廊的屋顶，坡上有裸露的瓦，屋脊和翼角留有厚度不同的雪层。再看廊下的扫痕和台阶。雪皮沿表面建出形状，表面着色负责颗粒、硬壳和湿光。两种工作无法互相替代。

[materials.md](../../docs/materials.md) · [drifts.py](../../scenes/v3/drifts.py) · [landing.py](../../scenes/v3/landing.py) · [Steps.png](../../evidence/v3/S26/Steps.png)

## 08　水巷也要先看灰模

两张灰模用同一镜头回拍，近景、桥和远岸在这个阶段先分开。石桥的拱下必须允许一条载人的船通过。后面的试验会把斗笠、篷顶和长橹一起带进桥洞，沿每一帧检查风险。

[README.md](../../showcase/breakdown/README.md) · [jiangnan.md](../../docs/jiangnan.md) · [voyageqa.py](../../scripts/voyageqa.py)

## 09　橹、篷与水面如何协调

左侧是由真实篷船按功能分开的零件。为说清受力关系，拆件图把长橹稍微移出篷架。右侧是东廊画面中的行船。在动画里，船体沿弧长前行，橹绕支点摆动，入水点决定水面扰动。自船首发出的波与舵后尾迹分开计算。

[structure.md](../../docs/structure.md) · [voyage.py](../../scenes/jiangnan/voyage.py) · [wake.py](../../scenes/jiangnan/wake.py) · [scullqa.py](../../scripts/scullqa.py)

## 10　转焦交给一盏舱灯

从靠窗的茶盏到桥下的船，镜头实际平移约 19 厘米。起镜要看清壶上的刻柳，中途保留茶汽，船灯出现后交接焦点。按屈光度插值，避免远端停得太早。检查最后的壶嘴和雾是否抢过船灯。

[jiangnan.md](../../docs/jiangnan.md) · [motion-river.md](../../docs/motion-river.md) · [teaglide.py](../../scenes/jiangnan/teaglide.py) · [steam.py](../../scenes/jiangnan/steam.py)

## 11　静帧看不见的白角

在第 84 帧选静帧时，桥没露出明显问题。连续看时，船上的反射补光穿过桥拱，石头上冒出白角。缩小光源，把它移近船体，再拍相同一秒。两次的曝光、机位、种子与采样一致。右侧是两条相同调色的短片，跟踪五处出现白斑的九乘九小窗，24 帧内每个小窗的平均亮度极差都降了。第六处未出现白斑，单独用作对照。

[motion-river.md](../../docs/motion-river.md) · [comparison.json](../../evidence/motion/comparison/bridge/comparison.json) · [bridge-test.mp4](../../evidence/motion/pilots/J70/bridge-test.mp4) · [bridge-fix.mp4](../../evidence/motion/pilots/J82/bridge-fix.mp4)

## 12　逆光柳枝的边缘

旧方法先混合一束像素里的远近深度，再把深度变成雾量。在柳叶和天空交界处，两者的混合给叶尖染上了浅青色。新方法在每条可见光线上先计算雾量，分开输出表面覆盖率与雾权重。左图取相同坐标。右侧另用一小段低采样连续片检查时间变化。两版均在第 152 到 157 帧的柳梢取相同范围。超过阈值的像素从 8,526 个降到 2,702 个。风、遮挡和光流误差也会影响结果。

[air.md](../../docs/air.md) · [air.py](../../scenes/jiangnan/air.py) · [tracking.json](../../evidence/jiangnan/air/K03track/tracking.json) · [willow_review.py](../../scripts/willow_review.py)

## 13　六镜剪辑与原创声场

现在播放 45 秒短片。头三镜从中轴走到灯下，后面三镜由壶身转到船灯。最后三秒给落款。声音用合成的拨弦、风雪和水声。后半段从轨道读入三条镜头共 504 个时刻，每条取五个橹动峰值。落水点的左右位置决定声像，距离决定延迟，听感用实剪再核对。

[edit.md](../../docs/edit.md) · [music.md](../../docs/music.md) · [soundscape.py](../../scripts/soundscape.py) · [wind.json](../../showcase/films/soundtrack/wind.json) · [guanzhi.mp4](../../showcase/films/reel/guanzhi.mp4)

## 14　为相机移动留下背后的表面

这组三张是真实的浏览器画面。第一张用量化的模型和固有色。第二张把离线计算得到的光投到可见表面。左移后原来被船头挡住的水面露了出来，单张图没有这部分光。为它们另拍移去遮挡的宽视野底图，并用深度选择匹配的表面。这样网页允许有限范围的视差。大幅自由绕行会暴露未覆盖区域。

[realtime.md](../../docs/realtime.md) · [extract.py](../../web/tools/extract.py) · [light_pass.py](../../web/tools/light_pass.py) · [shading.ts](../../web/src/shading.ts) · [software.ts](../../web/src/software.ts)

## 15　软件绘制的性能边界

数据来自同一台云机器上的 Chromium。在环回地址从冷启动到读回第一幅三维画面，接着按顺序进入六镜，再回访两镜。帧率来自连续播放中的帧读回。右表中的两档都在同一套云端处理器上运行。触屏视口是模拟，不能据此代表实际手机、用户网络或独立显卡。第一次只取选中的机位，其他镜头按需加载。低速设备可以先看短片，再按需进入三维。

[realtime.md](../../docs/realtime.md) · [switch.mjs](../../web/tests/switch.mjs) · [desktop.json](../../evidence/web/switch/release/desktop.json) · [touch.json](../../evidence/web/switch/release/touch.json) · [visit_report.py](../../web/tools/visit_report.py) · [desktop-summary.json](../../evidence/web/switch/release/desktop-summary.json) · [touch-summary.json](../../evidence/web/switch/release/touch-summary.json)

## 16　工程如何交接

工程有两条输出路径。离线部分保留版本化三维文件、镜头、真实帧记录和调色参数。网页侧保留按视域处理的几何、光照贴图和组件。下面的验证案例来自 W80 的独立导出。重建复用了归档的光照底图，不能推断换机器重渲 Cycles 时仍会逐像素相同。

[handoff.md](../../docs/handoff.md) · [README.md](../../web/README.md) · [restore.py](../../scripts/restore.py) · [rebuild.py](../../web/tools/rebuild.py) · [check.json](../../evidence/web/rebuild/W80/check.json)

## 17　创作决定与工具分工

选题、作品用途、双景方向和质量标准由项目发起人提出。发起人选择 S05 的皇城方向，并允许自主精修。Codex 依据这些要求在云端执行程序建模、构图试验、渲染、声音合成、网页开发和测试。参考资料用于研究，不把软件或辅助执行归为独立手工劳动。答辩者只补充本人确实完成并能出示记录的工作。

[AGENTS.md](../../AGENTS.md) · [roadmap.md](../../docs/roadmap.md) · [references.md](../../docs/references.md) · [assets.md](../../docs/assets.md)

## 18　谢谢观看

最后请看东廊听雨。桥拱、柳梢和远塔带出纵深，小舟和暖灯把视线带回水面。接下来可以演示灰模滑块、明间拆件、实时切镜或逐帧证据。

[README.md](../../showcase/stills/README.md) · [README.md](../../web/README.md)
