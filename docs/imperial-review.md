# 《雪落京华 · 万重宫阙》空间与光影实验

<a name="cloud-v2"></a>

## 2026-12-15 · Codex Cloud 实图复核

**待设计者确认**　建议以 S05 的 A 定封面，B2 交代画外规模，C 交代人与建筑的尺度。A 的中轴已经能把视线从城门送到主殿。最影响皇家气势的是近门红墙与主殿的明暗竞争。保留这套取景，暂不增加建筑数量。

[九页评审册](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/Guanzhi-Review.pdf) · [全部原图](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215) · [逐帧参数、大小和 SHA-256](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/frames.csv) · [网格测量](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/geometry.json) · [恢复说明](handoff.md#cloud-v2)

S02 之后的三次美术调整均已发生在远端。此次以 [60039eb](https://github.com/cvcingcvc-code/-guanzhi-worlds/commit/60039ebb20aa70cf1d0d92b080fa42eea21c5b20) 和 PR #1 为起点，恢复七份原件，在冻结版本内补拍两张检查图。首轮额度仍为 5/5。没有把历史建模、原高清图或修复记为本次新创作。

| S02 原稿 · 暮色对照 | S03 重新设计 · 本次白昼复渲 |
|---|---|
| ![暮色单门](../evidence/S02/0001.png) | ![高位中轴](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S03/A-day.png) |

| A 万重宫阙 | B 风雪皇城 | C 宫阙深处 |
|---|---|---|
| ![S03 中轴灰模](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S03/A.png) | ![S03 斜俯灰模](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S03/B.png) | ![S03 御道灰模](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S03/C.png) |
| ![S03 A 白昼](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S03/A-day.png) | ![S03 B 白昼](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S03/B-day.png) | ![S03 C 白昼补拍](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S03/C-day.png) |

**新检查 1 · C 仰角**　原 S03 日景只归档了 A 和 B。本次按 5a984b6 的 C 原相机、雾起距 62 米、雾深 362 米补拍。仰拍时侧边屋檐出框，金色栏头抢眼，上两段踏步几乎不分级。[S04 同方向白昼](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S04/C-day.png)已收进翼角，近栏却出现黑块。[S05 取舍](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S05/C-day.png)保留宽镜头、阶沿和白石栏板，近桥横线与重复卷纹仍在。

**新检查 2 · A 的建筑独立可读性**　从 S05 日景工程关闭合成与空中雪，保留原灯光、颜色和屋面雪。门洞、桥面、三层高台和主殿仍可辨。后墙过直，后殿近似等距重复。恢复雾后阅读更集中，最远屋脊几乎丢失。另列只开雾的原设置，便于分开判断。

| 关闭雾与飘雪 | 仅开雾 | 开雾与飘雪 |
|---|---|---|
| ![检查](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S05/A-clear.png) | ![日景](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S05/A-day.png) | ![静态飘雪](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/S05/A-snow.png) |

### 实测尺度与构图

[量测脚本](../scripts/measure_palace.py)直接读取灰模。以米为单位，主殿下檐构件跨宽 75.995 米，台顶 8.10 米，正脊坡面顶 33.70 米，计入吻兽轮廓的网格最高点 36.299 米。下文的柱网面阔 68 米与出檐总宽是不同量。六个参照人形各高 1.72 米。[平面参考数据](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/roof-bounds.json)按局部屋坡的世界坐标包围框绘制，平面图只示意路径和层次。

| 核查 | S03 | S04 | S05 |
|---|---:|---:|---:|
| A 主殿 / 门楼投影宽度，像素 | 301.88 / 242.80 | 301.88 / 242.80 | 301.88 / 242.80 |
| C 下檐水平投影范围，像素 | −150.20 至 1091.61 | 74.35 至 877.35 | 74.35 至 877.35 |
| C 相机高于桥面，米 | 1.645 | 1.678 | 1.779 |
| 北岸 120 个采样点中低于 −0.5 米的点数 | 95 | 0 | 0 |

按 960 × 540 画幅投影网格顶点，保留出框坐标，未扣除遮挡。门楼不含城台和两翼。C 下檐从画宽的 129% 回到 84%。同一镜头位置在 S05 换了桥面曲线，相对眼高也随之变化。对三桥以北铺地的单条测线取 X = 10、Y 从 −55.95 到 −44.05，每隔 0.10 米竖直向下投射。S03 暗槽内命中水面，约 9.5 米宽。S04、S05 最低为 −0.023 米。此测量不代替全场穿插检查。

### 本次计算与判断边界

- [环境与依赖](assets.md#window-v2) · [复渲脚本](../scripts/replay.py) · [独立检出复测](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/independent.jsonl)。Cycles CPU 四线程，第 1 帧、种子 731、OIDN、AgX Medium High Contrast。S02 为 320 × 180、2 采样、3 次反弹，6.619 秒、1002.8 MiB、105054 字节。其余 17 张均为 960 × 540、5 采样、2 次反弹。灰模曝光 0，日景 +0.41。
- 18 张合计 144.481 秒，PNG 共 11,503,213 字节，最高进程峰值 RSS 1264.9 MiB。S03 灰模 A / B / C 分别用时 8.396 / 8.677 / 6.665 秒，日景分别为 8.006 / 8.538 / 9.022 秒。计时从渲染调用到写完 PNG，S02 还包含设帧，均不含安装及打开工程。内存按进程累计峰值，不能按帧相加。
- 已打开本轮 18 张画面。16 张有同规格原档，按 8 位 RGB 通道逐值取绝对差，12 张完全一致，另外 4 张平均差均小于 0.007，单通道最大差 14。不能把不同 PNG 文件哈希视为像素必然相同或不同。另一次从独立 GitHub 检出复渲无雾 A，耗时 8.816 秒、峰值 1044.6 MiB，RGB 完全一致。复测不计入 18 张。
- 当前三项问题依次为近檐露瓦的等距梳齿、门楼及主殿近看过于光洁与重复、飘雪在浅底消失且远景退色偏重。若用户确认方向并给出新一轮额度，优先对照 B2 近檐的一小段真实瓦雪边界，然后精修 C 一开间，再做 A 分层雪与雾。没有新运镜、成片、整景 Web 或用户验收结论。
- 设计者提出皇城气势、参考、反馈与交付约束，负责决定取舍。AI 在原工程上完成本轮恢复、代码、复渲、量测、独立工具试验、判读和排版。未取得新参考视频，不声称复原真实宫城。

## 以下保留 V1.1 原始实验

2026-12-14 · P2 · [设计要求](vision.md) · [S 级参考与史料](imperial-references.md) · [S00 至 S02 原评审](review.md) · [可复现步骤](handoff.md)

本阶段审的是场景体量、三个 16∶9 构图和白昼光。以下全部为远程 Blender / Cycles 实图。小图是同次渲染后在远端缩到 240 × 135 的审查副本。所有主图均可点开或在仓库查看原 PNG。没有把静态渲染当作运镜测试。

**当前保留 S05，等待用户评审。** [日景工程](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/S05-day.blend) · [灰模工程](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/S05-grey.blend) · [1080p 飘雪试片](../evidence/S05/A-snow-HD.png) · [S05 任务](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49282493614)

| S02 · 用户未验收，保留对照 | S05 · 白昼主视角试片 |
|---|---|
| ![S02 小院](../evidence/S02/0001.png) | ![S05 群殿](../evidence/S05/A-snow.png) |

本次改变了场景、镜头与光照，以上比较只回答用户关于体量与空间的反馈。下文另有 S03 → S04 和 S04 → S05 的固定机位复评。

## 起点与新布局

用户把方向从「一座小院」改为「镜头以外还有皇城」。原图在[这里](../evidence/S02/0001.png)。按新增判据回看同一张 S02，正面的一座门、两树和灯占满画幅，门后几乎读不到第二层建筑，无法用广场与人物感受尺度。屋檐、树枝和灯已能形成暖色近景，仍然保留其素材与旧评价。S02 用户未验收。

[恢复作业](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49279570210)对原 S02 工程校验 SHA-256 并重开，实际查看了 [320 × 180 的 Main 小图](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/5e67ac2c939d31f83d7d82b2220e1b825514ad6c/evidence/remote/49279570210-1/probe/0001.png)。中央门扇、两侧冬枝、暖灯和雪顶均在，未见粉色缺材。CPU、2 采样、3 次反弹，2.296 秒、进程峰值 993.5 MiB、105064 字节。[该次原始记录](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/5e67ac2c939d31f83d7d82b2220e1b825514ad6c/evidence/remote/49279570210-1)已在远端独立检出校验。早期官方包下载返回 403，改用镜像并按官方散列核验。

### 以米为单位的轴线

北向 +Y，台基中心为原点，Z 向上。主殿暂名「承霁殿」，取雪后放晴之意，仅为工程识别名。借[太和殿](https://www.dpm.org.cn/explore/building/236465.html)的重檐庑殿、面阔十一间、进深五间和三层高台关系，借[午门](https://www.dpm.org.cn/explore/building/236454.html)的城台与折翼。下表为创作尺寸，未照测绘复原。

| 由南至北 | 布局与尺度 | 选择与局限 |
|---|---|---|
| 南门中心 Y = −156 | 城台 8.65 米高，贯通券洞 21 米深，正中净宽 6.76 米。门楼柱网 38 × 15 米，七间，左右向前折出两翼 | 有意比主殿收窄以免前门抢主。券洞实际留空，楼上为简化歇山，城台与宫门是原创组合 |
| 广场与河道 | 廊轴 X = ±89 米，门内城台至主阶前约 101 米。河道中线 Y = −75，轴上宽 16 米，三桥中心在 X = 0、±20 米 | 以空场衬主殿，非真实宫城平面。桥用弧形桥面和侧板先定坡势，尚无完整拱券石构造 |
| 御道、望柱和台阶 | 中路宽 12 米，中央桥面宽 13.48 米。栏顶约 1.05 米、望柱约 1.56 米。每层 18 级，每级高 0.15、深 0.32 米 | 对照高 1.72 米的人形检查。中间斜板留作雕刻区，未做御道浮雕。人形属可隐藏的验证集合 |
| 主殿 Y = 0 | 下台 104 × 78 米，上台 88 × 49.2 米，共高 8.10 米。柱网 68 × 35.8 米，柱脚直径约 1.09 米，单侧下檐挑出 3.82 米。上层檐口标高约 24.32 米，正脊坡面顶点 33.70 米，另加脊饰 | 26.92 米是脚本控制殿身及屋顶的比例参数，最高吻兽会越过名义通高。分层曲面、脊饰、檐口、收分柱、窗格、梁枋与斗栱出挑可分别改。部分同类件合为网格，细部是轮廓占位 |
| 远院 | 同型建筑以链接网格重复，开间和屋顶分级。近檐有瓦当、椽端，远处只留大形及檐线 | 相机外未完整建城，远景单元按构图组织。没有宣称榫卯、脊兽等级、斗口或建筑年代已考证 |

## S03 · 第三次修改

把一组问题放在一起解决，即小门独占画面、缺少前后空间、缺少人体尺度。保留旧版构件工具，重写建筑群和机位。[灰模源码](https://github.com/cvcingcvc-code/-guanzhi-worlds/commit/e9e6efaa817bae800d5d46ded724fa3878b8a0ce)生成和保存工程后重开出图。[白昼测试](https://github.com/cvcingcvc-code/-guanzhi-worlds/commit/5a984b6d77177ed60425d841dae1e9ae9337c178)从独立快照按校验值恢复同一灰模，设材质和光照，保存后再重开。两种光照属于本次预设检查，无中途几何修改。

| S02 · 旧 Main | S03 · A 灰模 | S03 · A 白昼 |
|---|---|---|
| ![S02](../evidence/S02/0001.png) | ![A 灰模](../evidence/S03/grey/A.png) | ![A 白昼](../evidence/S03/day/A-day.png) |

旧 Main 位于 (7.60, −24.80, 2.55)，36 mm，暮色，12 采样 CUDA。新主机位 A 位于 (0, −468, 116)，68 mm，距殿中心超过 460 米。保留旧 Main 及其工程供复查。两版同为第 1 帧、960 × 540、种子 731，建筑、视点、光线和硬件均改变，只能比较创作方向，不能分离各自贡献或推断提速。

| B 斜俯 | C 人眼仰视 |
|---|---|
| ![B 灰模](../evidence/S03/grey/B.png) | ![C 灰模](../evidence/S03/grey/C.png) |

![S03 B 白昼，三桥北侧可见断带](../evidence/S03/day/B-day.png)

**实图问题与取舍**　A 的三券门、横向水道、台阶和重檐殿形成明显轴线。B 里两个小人让人可以估计空场的尺度。C 里巨大柱列能压住画面。代价是旧图里暖灯、人居感和细部丰富度暂时消失。两种光线互证了三个问题，独立审图也指出相同位置。

1. B 的三桥北岸和主阶之间有通长暗槽，路面像浮板，左配殿脚下露缝。查看生成坐标确认铺地从 −45.5 米才开始，岸面收于 −55 米。
2. A 的正脊几乎贴上后一进檐线，歇山两侧成排黑三角重复。灰模缩图更容易看出拥挤。白昼能让远景淡出，但楼顶交叠仍在。
3. C 的两边翼角出框，视线上方两级石阶读成整面斜坡。人形和栏板要留下，镜头应后退并放宽。

| A 灰模缩图 | A 白昼缩图 |
|---|---|
| ![S03 A](../evidence/S03/grey/A-small.png) | ![S03 A 白昼](../evidence/S03/day/A-day-small.png) |

下一轮集中改空间连通和轮廓。固定 A、B 作为前后复评，C 另外试取景。保留两份 S03 以复现问题。

## S04 · 第四次修改

[源码](https://github.com/cvcingcvc-code/-guanzhi-worlds/commit/6f4a2057cbb88939315ac16bc95ed22b36aefda3)。以空间衔接、轮廓分离和取景为一组问题。延长北侧铺地并收住河道两端，外侧两路从券洞引向各自的桥和台阶。近后殿换低门，保留 Y = 225 与 393 米两组后殿，缩减重复歇山，侧边沿用旧版冬树算法，五株基础树以链接网格错落放置。城台补掖廊，把原来误用屋瓦材质的望柱雪帽改回石雪色。A 和 B 保持同样的相机、采样、光线和雾深，工作机可能不同。

| 同机位基线 | 复渲 |
|---|---|
| ![A S03](../evidence/S03/grey/A.png) | ![A S04](../evidence/S04/A.png) |
| ![B S03](../evidence/S03/grey/B.png) | ![B S04](../evidence/S04/B.png) |
| ![A S03 小](../evidence/S03/grey/A-small.png) | ![A S04 小](../evidence/S04/A-small.png) |

A 中央正脊和背后建筑之间出现窄空隙，主殿两侧不再有连续的山面黑三角。B 的长暗槽消失，御道接到台阶。代价是灰模最上方的远墙横线更突兀，主殿后方仍能看出连续的中轴重复。树形和间距还要打散。

| C 原版 34 mm | C 后退后 24.2 mm |
|---|---|
| ![S03 原 C](../evidence/S03/grey/C.png) | ![S04 C](../evidence/S04/C.png) |

C 从 (−3.2, −75, 3.16) 移到 (−2.65, −80.8, 2.70)，同时改变视向和焦距。改后翼角完整，人形、栏杆与高台之间的比例可读，代价是近桥栏进入画面并出现黑块。这是改取景的结果。B 保留在 (102, −227, 60)、48 mm，补拍 B2 (117, −248, 55)、49 mm，把南门屋脊带进前景。比较 B 与 B2 时视向、取景和雾起距都改变。

| B · 对照机位 | B2 · 候选风雪皇城 |
|---|---|
| ![S04 B](../evidence/S04/B-day.png) | ![S04 B2](../evidence/S04/B2-day.png) |

**保留布局**。独立读图复核了以上改善，并发现白昼 A 的前门红度比主殿高，主殿发灰。B2 近处整坡金色无瓦垄，白面像撕纸。C 近栏柱身发黑，踏步退成坡。三点共同涉及表面在不同距离下如何显现，下一步不再扩建筑群。

## S05 · 第五次修改

[源码](https://github.com/cvcingcvc-code/-guanzhi-worlds/commit/008cf55c86b7ccbc97d2749e37aa7a1eb710ceda)。固定 A、B、B2、C 和整体布局，在同一冬日光源下解决雪、瓦和石料在不同距离的可读性。A 的雾起距从 347 移到 407 米，雾深从 404 到 413 米，B 从 143/285 调为 186/287，B2 从 172/285 调为 204/289，C 保持 62/362。收低朱墙和金瓦亮度。以每坡的檐向为 U，垂直檐线的水平投影为 V，按 0.312 米节距制作明暗与凹凸。坡向、噪声、瓦垄及檐口距离控制露瓦。这是材质遮罩试验，未求解落雪堆积与融化。

近栏相邻段共用同一端点时去除重叠望柱。补石栏板、踏步唇边和御道石缝，调整桥背纵曲线。中间的对称云卷是原创浮雕占位。不同表面同时更改，不能把全部变化归因于单个参数。

| S04 · 同机位白昼 | S05 · 同机位白昼 |
|---|---|
| ![S04 主殿偏灰](../evidence/S04/A-day.png) | ![S05 主殿和后进分开](../evidence/S05/A-day.png) |
| ![S04 前景金色平坡](../evidence/S04/B2-day.png) | ![S05 近处出现瓦垄](../evidence/S05/B2-day.png) |
| ![S04 近栏黑块](../evidence/S04/C-day.png) | ![S05 桥栏石板和踏步](../evidence/S05/C-day.png) |

**实图判断**　保留 S05。A 中央柱列变深，远景仍退向灰白。B2 可以看清瓦垄方向和砖石路面，原 B [复拍](../evidence/S05/B-day.png)保留作桥岸检查。C 两角纯黑望柱消失，踏步和中间斜板分开。代价是 S05 前檐金色细线又有规则条纹，原 S04 一些更自然的大块露瓦变少。C 的卷纹重复，阶边在 B2 中有细密波纹，桥面近端仍有横向折线。没有把这些变化算成全部通过。

### 关掉天气复看

| A · 万重宫阙 | B2 · 风雪皇城 | C · 宫阙深处 |
|---|---|---|
| ![S05 中轴灰模](../evidence/S05/A.png) | ![S05 斜俯灰模](../evidence/S05/B2.png) | ![S05 低机位灰模](../evidence/S05/C.png) |

| 240 像素 · 灰模 | 白昼无飘雪 | 高清试片缩图 |
|---|---|---|
| ![结构](../evidence/S05/A-small.png) | ![光影](../evidence/S05/A-day-small.png) | ![飞雪](../evidence/S05/A-snow-HD-small.png) |

![S05 高清静帧](../evidence/S05/A-snow-HD.png)

飘雪是 A 镜头前 6 至 155 米内三组真实三维雪迹，使用静态短线近似一次快门内的位移。[同规格无飘雪](../evidence/S05/A-day.png)与[有飘雪](../evidence/S05/A-snow.png)可直接比较。白点在红墙上容易看到，在暖白屋面前较弱。两幅 960 图都是 5 采样，另存 1920 × 1080、12 采样作为放大检查。静态密度不代表连续运动质量。工程打开默认关闭飞雪，在 08 集合中保留单独可见性控制。灰模为另一份工程。

### V1.1 新增十项审查

沿用[原评审规则](brief.md)。下表把旧基线与新图放到同一标准下，用户验收栏保持待定。

| 项目 | 同一旧基线 S02 | 新图与限度 |
|---|---|---|
| 第一眼的庄严感 | 目光先落到宫灯与门 | A 先见中轴和高台，近门仍会争夺视线 |
| 皇城规模 | 两棵树与一座门限制外延 | B2 画外截断的城台与多进配殿建立横向延续 |
| 四层空间 | 门后看不到下一组建筑 | A 近城门、中段河院、核心主殿与远端屋脊可辨 |
| 比例与积木感 | 只能判断近门 | C 人形小于立柱，栏高可读。光洁整块的城台仍偏模型感 |
| 屋脊和翼角 | 树枝和翼角相接 | C 保留两侧完整上翘，B2 若干脊线相切，近处吻兽轮廓简略 |
| 物质区分 | 暖木门、湿石和白雪可辨 | 日景能辨瓦、墙、木、雪和石路，青绿彩画与石材磨损不足 |
| 重复感 | 灯与门窗重复 | A 的两侧秩序明确，部分屋顶、树和云卷仍同形 |
| 关闭飘雪、辉光和明显雾效 | 没有同一帧关闭版，待核 | 三张灰模无上述效果，主次仍可读。A 最上方外墙横边过直 |
| 缩图可读 | 未留同尺度缩图，不补判 | 240 像素仍读得出近门、主殿和石阶，次殿与天空反差小 |
| 封面潜力 | 用户未验收 | A 是主候选，B2 的空间斜线更强，待用户选择，不能视作定稿 |

### 最值得继续处理的三点

1. **A 和 B2 的屋脊下方**。同宽金线像梳齿，主殿中央雪面又过平。以近檐为样段做真实筒瓦、板瓦和有厚度的积雪边界，固定机位看侧光与缩图。
2. **B2 左下的城台与 C 正面**。墙面缺石缝与使用痕迹，檐下斗栱、匾额和云卷太概括。先按梁柱承接做一个开间和一段栏板，再按镜头覆盖复用，避免全场重复同一纹样。
3. **A 近红墙以上和远院**。雪迹在白底消失，远院退得较快。下阶段对照深度雾与不同距离雪速，实看横移时的穿插、闪烁、曝光与镜速。没有运动证据前保留静帧结论。

首轮五次视觉修改已用完，包括重设计前两次。当前保留 S05 并等待主视觉反馈。此处没有启动第六轮。后续验收仍要求完成主图、两张辅助图、真实连续样片与复开校验。

## 实测与可复现性

作业均为用户授权的公开仓库免费 GitHub 托管 ubuntu-24.04 标准运行器。机器身份、源码和运行记录在各次 host.txt 与作业日志中。分配 4 个逻辑 CPU，约 15 GiB 内存，首次检查可用磁盘约 85 GiB。未取得可用 CUDA 设备，显存未测。这里的 PowerShell 属桌面交接端，本轮没有在个人电脑启动制作。原图、压缩工程、主机日志和散列保存在独立证据分支，每次新检出后执行 sha256sum -c。原图直接移交，未在本机处理。

| 远程作业 | 可编辑工程 | 实测 |
|---|---|---|
| [S03-grey](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49280841534) | [S03-grey.blend](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/96bbca44fd0fdbaa75e76b061c8c975fee7f99ea/evidence/remote/49280841534-1/S03-grey.blend) | [快照、SHA-256 与主机](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/96bbca44fd0fdbaa75e76b061c8c975fee7f99ea/evidence/remote/49280841534-1) · [帧参数](../evidence/S03/grey/frames.json) |
| [S03-day](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49281230727) | [S03-day.blend](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/5d8a993b9440444dd6ce74e486108a6f452a7e01/evidence/remote/49281230727-1/S03-day.blend) | [快照、SHA-256 与主机](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/5d8a993b9440444dd6ce74e486108a6f452a7e01/evidence/remote/49281230727-1) · [帧参数](../evidence/S03/day/frames.json) |
| [S04](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49281691394) | [S04-grey.blend](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/S04-grey.blend) · [S04-day.blend](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/S04-day.blend) | [快照、SHA-256 与主机](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1) · [帧参数](../evidence/S04/frames.json) |
| [S05](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49282493614) | [S05-grey.blend](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/S05-grey.blend) · [S05-day.blend](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/S05-day.blend) | [快照、SHA-256 与主机](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1) · [帧参数](../evidence/S05/frames.json) |

手动复渲优先读[交接](handoff.md)和[校验清单](imperial-checkpoints.json)。每个工程保存后重新打开，核对相机、库链接和文件型图片依赖，用重新打开的场景渲染。日光工程全用节点，主相机 A 的二次曲线雾按场景深度合成。灰模关合成雾、飘雪和辉光，保留区分材质区域的中性灰度。日光试片也没有辉光。

Blender 4.5.17 LTS，Cycles CPU，4 线程，第 1 帧，种子 731，最大反弹 2，漫反射与光泽各 1，OpenImageDenoise，AgX Medium High Contrast，灰模曝光 0，白昼 +0.41。相机传感器宽 36 mm。每行一张 PNG，耗时从调用渲染到 PNG 写完，不含安装、建模、打开和后续验证。进程峰值 RSS 包括本进程此前所有帧。启用持久数据，处理器型号与缓存状态不同，不能据此断定优化速度。Token 无直接计量，未估算。

| 版本 | 图像 | 像素 | 采样 | 秒 | 峰值 MiB | 字节 |
|---|---|---:|---:|---:|---:|---:|
| S03 | [A.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/96bbca44fd0fdbaa75e76b061c8c975fee7f99ea/evidence/remote/49280841534-1/A.png) | 960 × 540 | 5 | 7.785 | 1039.5 | 664620 |
| S03 | [B.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/96bbca44fd0fdbaa75e76b061c8c975fee7f99ea/evidence/remote/49280841534-1/B.png) | 960 × 540 | 5 | 8.209 | 1055.1 | 654220 |
| S03 | [C.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/96bbca44fd0fdbaa75e76b061c8c975fee7f99ea/evidence/remote/49280841534-1/C.png) | 960 × 540 | 5 | 7.349 | 1062.5 | 582335 |
| S03 | [A-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/5d8a993b9440444dd6ce74e486108a6f452a7e01/evidence/remote/49281230727-1/A-day.png) | 960 × 540 | 5 | 6.561 | 1013.8 | 678599 |
| S03 | [B-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/5d8a993b9440444dd6ce74e486108a6f452a7e01/evidence/remote/49281230727-1/B-day.png) | 960 × 540 | 5 | 5.984 | 1032.1 | 675181 |
| S04 | [A.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/A.png) | 960 × 540 | 5 | 8.65 | 1039.4 | 662652 |
| S04 | [B.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/B.png) | 960 × 540 | 5 | 6.871 | 1062.8 | 679035 |
| S04 | [C.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/C.png) | 960 × 540 | 5 | 6.043 | 1062.8 | 538388 |
| S04 | [A-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/A-day.png) | 960 × 540 | 5 | 7.894 | 1062.8 | 693897 |
| S04 | [B-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/B-day.png) | 960 × 540 | 5 | 7.636 | 1069.8 | 686239 |
| S04 | [C-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/C-day.png) | 960 × 540 | 5 | 6.439 | 1070.7 | 614466 |
| S04 | [B2-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/47c8f3bf80a85260ddd1ac94774d2f873f7034cd/evidence/remote/49281691394-1/B2-day.png) | 960 × 540 | 5 | 7.746 | 1079.8 | 736240 |
| S05 | [A.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/A.png) | 960 × 540 | 5 | 5.849 | 1066.9 | 660127 |
| S05 | [B2.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/B2.png) | 960 × 540 | 5 | 5.963 | 1077.4 | 675737 |
| S05 | [C.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/C.png) | 960 × 540 | 5 | 4.633 | 1081.8 | 542870 |
| S05 | [A-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/A-day.png) | 960 × 540 | 5 | 6.066 | 1102.3 | 716107 |
| S05 | [B-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/B-day.png) | 960 × 540 | 5 | 5.894 | 1107.3 | 707825 |
| S05 | [C-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/C-day.png) | 960 × 540 | 5 | 5.101 | 1118.9 | 618822 |
| S05 | [B2-day.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/B2-day.png) | 960 × 540 | 5 | 6.007 | 1118.9 | 749677 |
| S05 | [A-snow.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/A-snow.png) | 960 × 540 | 5 | 6.908 | 1155.7 | 722908 |
| S05 | [A-snow-HD.png](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091/evidence/remote/49282493614-1/A-snow-HD.png) | 1920 × 1080 | 12 | 46 | 2327.4 | 2702358 |

**贡献与边界**　设计者提出主题、核心参考、方向改变、镜头分工与验收约束。AI 根据提供的说明和读到的参考编写生成与执行脚本，安排镜位、试光、读图、修订及归档，另有 AI 对 S03 和 S04 实图独立复核。人工精雕、用户认可、历史复原、实拍运动分析、运行时 Web 性能、Sculta 对照与连续验片均不在已验证项中。
