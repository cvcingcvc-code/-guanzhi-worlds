# 《观止·山河》自主持续制作总纲 V3.0

2026-12-15。每次恢复请读[实时进度与下一步](../PROJECT_STATE.md)、[执行边界](../AGENTS.md)、[创作依据](vision.md)、[远程恢复](handoff.md)。以证据区分制作、自验和用户验收。

<a name="反馈记录"></a>

## 变更与反馈记录

- [V1.0](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/e486504d25b43b9005e6241f24064b3ea333fbd6) 确立双景与作品集目标。S02 用户未验收，保留对照。[V1.1](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/60039ebb20aa70cf1d0d92b080fa42eea21c5b20) 转向中轴群殿，P1 远程复开已完成。
- [V2.0 总纲原文](roadmap-v2.md) · [完整版本](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/6edf358ad651d03b261fde741672632c853bc483)。P2 已有[三机位与实图](imperial-review.md)，S01–S05 用过五次修改，历史数字留档。
- V3.0 用户认可 S05《万重宫阙》皇城规模、皇家建筑方向，机位可自主调整，继续提高质量。解除总次数和等回复约束，阶段和评审节奏以下文为准。保留其他质量目标、历史交付目标和安全边界。此项不代表任何成片已获用户验收。

## 取舍顺序

毕业设计、求职作品集与长期创作共用一套工程。首先看成片的视觉冲击力与艺术完成度，其次看建筑设计、空间层次和材质真实性，再看动画表现与电影构图、工程可编辑可复现可扩展性、第三方网站接入能力、答辩与求职说明和证据。只扩展镜头需要的范围。避免玩具感、廉价游戏感、机械重复、过度对称、过量辉光和缺少细节的程序化建筑。

## 路线和检查项

| 阶段 | 交付与评审 |
|---|---|
| P3 皇家建筑 | 从 S05 日景复开，先做承霁殿完整一间，两种景别验证后再复用。筒板瓦、瓦当、滴水、多层檐、翼角、正垂脊与脊饰，斗栱梁枋、彩绘、檐柱、门窗匾额，汉白玉栏板、台基、阶石雕刻，宫门城墙、角楼远殿。查接缝、倒角、厚度与支承。取皇家比例，原创改编。 |
| P4 材质与环境 | 朱墙木料、琉璃、石材按尺度调整粗糙度、磨损与色差。做有厚度与缺口的积雪，按风、坡度、庇护和人流区分檐口、枝条、墙脚、道路与台阶，补冬树和地面。 |
| P5 电影光影天气 | 对比冷蓝暮色暖灯、风雪皇城、雪后低角度晴光、薄雾与空气透视，检查前中远层次。另看关雾、关雪、关明显辉光的构图，用实图选主方向。 |
| P6 雪景静帧与运镜 | A 中轴、B 风雪建筑群、C 门檐细节至少三张精修图，主图目标 1920×1080。按云端实测制作 6–10 秒真实三维运镜样片，逐段核对穿模、闪烁、曝光、降雪、镜速和材质。 |
| P7 烟雨江南 | 雪景形成可靠样片即做。弯水、石桥、白墙黛瓦、乌篷船、湿阶、暖灯、雨雾，侧重生活气息、错落层次、水线、短波和倒影。保留独立美术风格，同样做精修静帧和实渲运镜。 |
| P8 Web 展示与接入 | 两景可靠后，保留离线工程，另做轻量实时工程。评估 Blender → GLB、Three.js/WebGL、实例、LOD、烘焙和压缩，实测体积、加载与帧率，区分设备和模拟。桌面、移动、镜头切换、自动运镜、天气、失败回退、独立组件、iframe 与 JS/TS 示例和接入文档。 |
| P9 毕业与求职 | 两景工程、精选图、短片、交互展示站、建筑材质拆解、真实灰模对比、流程与架构、优化实测、中文答辩材料、求职文案、个人贡献与 AI 分工。沿用两景合计 6–10 张精选、每景 2–3 段运镜、30–60 秒剪辑的扩展目标，规格依实测说明。 |

## 持续评审与移交

真实出图 → 逐图观察 → 写下三个关键问题 → 优先改一组 → 固定机位、帧、种子、分辨率和采样重渲（试验变量单列）→ 对照改善与退步 → 留优并继续。每五次视觉修改写一次复盘，自动选择下一项。连续两轮无明显改善就分析瓶颈换方法，低收益项先留当前最优。不能降低标准，不能只用模型打分、面数、对象量或时长定优劣。连续实帧另记时间码。参考沿用[原分类与证据边界](roadmap-v2.md#参考与-token)，可自主学习建筑资料、案例、Blender 工具、Sculta、WebGL；写明来源、许可、使用方式及实效，不臆测未访问资料。

复用稳定的组件、缓存和脚本，先裁切、小图，关键节点再提高采样与分辨率。日常中文简报，详记工程、设备、实图与参数、字节、帧数、耗时、内存、遗留问题和可直接执行的下一项。Token 无计量则记未测。每个有价值阶段按[长期规则](../AGENTS.md)保存、提交、推送、回读、维护草稿和状态后继续。外部反馈随到随纳入，保留有效成果。暂停条件同长期规则。

## 制作索引

- 2026-12-15 · P3 [S06–S10 明间试装与五轮复盘](production.md)，[独立工程](snapshots/S10.json)与[恢复说明](handoff.md)。下一项以[短进度](../PROJECT_STATE.md)为准。
- 2026-12-15 · P3 [S11–S15](production.md) 覆盖两重檐、南面十一间、台基；[独立工程](snapshots/S15.json)。
- 2026-12-15 · P3 [S16–S20](production.md) 记录丹陛、宫门、城台、角楼和桥岸的前后比较，转入 P4。[S20 离线工程校验](snapshots/S20.json)。
- 2026-12-15 · P4 [S21–S25](production.md) 漆、石、风积与冬树。[首个增量](snapshots/S25.json)已回读、逐像素复渲对照。
- 2026-12-15 · P4 [S26–S30](production.md) 碎雪、六方宫灯、河冰、透雕铜炉与远屋雪面。保留 [S30](snapshots/S30.json) 进入 P5。
- 2026-12-15 · P5 [固定机位冷暖与风雪](production.md) 及 [S37 雪粒分层校验](../evidence/v3/S37/compare.json)。晴光、风雪各有用途，继续调取景。
- 2026-12-15 · P5 [S38–S45 选镜和关闭效果测试](production.md)，工程按 [S30](snapshots/S30.json) 加脚本重现。P6 先完善远景、测轨道和成本，保留可编辑关键帧。
- 2026-12-15 · P6 [S46–S50](production.md) 松林、关键帧与山花，[雪层误报复核](motion.md)及[真实重渲比较](../evidence/v3/S48/replay-check.json)。镜头与成片状态见进度。
- 2026-12-15 · P6 [S51–S55](production.md) 山面与雪片，保留可编辑的 [B-gallery 实片轨道](snapshots/S55.json)，持续检查连帧。
- 2026-12-15 · P6 [S56–S60](production.md) 中轴选定 [S59](snapshots/S59.json)，西城台 [S54/55 连帧对照](motion.md)。已从 [S10](structure.md) 实际拆出明间的瓦作与木构。
- 2026-12-15 · P6 [S61–S65](production.md) 风摆、移轨、檐下扫雪、朱柱与铺地。保留 [S65](snapshots/S65.json)。
- 2026-12-15 · P6 [S66–S70](production.md) 雁群振翼、阶梯承托、单独调整十片雪网。[S68](snapshots/S68.json) 取代 S65，动镜选 [S70](snapshots/S70.json)。[当前静帧](../showcase/stills/)。
- 2026-12-15 · P6 [S71–S75](production.md) 新制引凤、六兽和接缝套口，南檐另测[瓦当近景](../evidence/v3/S76/D-petal.png)。[高清 A 和 B](../showcase/stills/) 与[灯廊连帧证据](motion.md)。
- 2026-12-15 · P6 [S76–S80](production.md) 瓦当尖垂、檐冰、引凤云托，[S80 工程](snapshots/S80.json)和 [S68 八种材质](materials.md)。三机位都已核验真实六帧，连续片状态见[接续点](../PROJECT_STATE.md)。
- 2026-12-15 · P6 [S81–S85](production.md) 远殿登阶、夹廊和空气透视，修正台头共面。保留 [S82](snapshots/S82.json)、[S85](snapshots/S85.json) 和 [S56P 高清题额](../showcase/stills/snow/P/C-plaque.png)。[S70 入画检查与采样方法](motion.md)。
- 2026-12-15 · P6 [S86–S90](production.md) 以御桥原机位重看体量。[实测桥面、人物和伞](../evidence/v3/S89/bearing.json)，[暮色](../evidence/v3/S90/C.png) 与 [冬日侧光](../evidence/v3/S90W/C.png)。
- 2026-12-15 · P6 [S91–S95](production.md) 靴底、披风、返光和稀雪。独立恢复 [S95](snapshots/S95.json)，[开机测量](../evidence/v3/S95/recovered.json)与云端原压缩存档一致。[S82 灯廊台缘连续六帧复拍](motion.md)。
- 2026-12-15 · P6 [S96–S100](production.md) 脊端收口、引凤颌羽和釉色。[S100](snapshots/S100.json) 与 [S80 同条件高清](../showcase/stills/#d--引凤)比较，取 S100。
- 2026-12-15 · P7 [J00–J10](jiangnan.md) 自弯水和券桥放样至北埠。保留 [J00 灰模](snapshots/J00.json)、[J05 波面](snapshots/J05.json)、[J10 后街](snapshots/J10.json)。
- 2026-12-15 · P7 [J15](jiangnan.md) · 完成杉木船板、三段篾篷、提灯、系帘和橘筐。 [工程](snapshots/J15.json)
- 2026-12-15 · P7 [J20](jiangnan.md) · 舟子、摇橹和八组动态水波已随船过桥，保留上游与东廊两段构图。 [工程](snapshots/J20.json)
- 2026-12-15 · P7 [J25](jiangnan.md) · 验证了船行波、橹花与布帘，西侧封火墙补花窗、盖瓦与雨痕。 [工程](snapshots/J25.json)
- 2026-12-15 · P7 [J30](jiangnan.md) · 西四茶寮有真实进深，门窗和槛石按近景复查后沿岸复用，廊柱和石墩共用开间位置。 [工程](snapshots/J30.json)
- 2026-12-15 · P7 [J35](jiangnan.md) · 完成水线、石阶、旧木、听雨桥题额和檐灯的实图对照。 [工程](snapshots/J35.json)
- 2026-12-15 · P7 [J40](jiangnan.md) · 已核验桥柳风摆、树梢与桥栏净空，新增五层楼和水弯后的山。 [工程](snapshots/J40.json)
- 2026-12-15 · P7 [J45](jiangnan.md) · 完成青苔、菖蒲和两岸洗衣、早市器物。重开核验绳圈、布与支撑的间距。 [工程](snapshots/J45.json)
- 2026-12-15 · P7 [J50](jiangnan.md) · 选择暖侧光和冷雾。雨圈、船行波和去雾实渲已检查，过桥固定机位片尾会切船头。 [工程](snapshots/J50.json)
- 2026-12-15 · P7 [J55](jiangnan.md) · 两条 7 秒轨道已回读，桥下 J55 让船夫从拱影中分离，东廊 J54 留出茶寮和水路。 [工程](snapshots/J55.json)
- 2026-12-15 · P7 [J61](jiangnan.md) · 东廊 J56 与桥下 J57 已通过相机、船体、桨手与雨线检查。J60 茶案入镜，J61 重做提梁与杯盏。 [工程](snapshots/J61.json)
- 2026-12-15 · P7 [J65](jiangnan.md) · 东廊高清和桥下对照图已回读。J65 选带柳枝刻纹的茶席。发现 J57 的 81 帧桥头石球擦边，主轨正修正。 [工程](snapshots/J65.json)
- 2026-12-15 · P7 [J70](jiangnan.md) · J70 已给桥顶留白，J56 取东廊，J68 茶席保留。J69 的亮点已在 J71 通过独立雾距层消除。 [工程](snapshots/J70.json)
- 2026-12-15 · P7 [J72](jiangnan.md) · J56 已有[高清原图](../showcase/stills/river/J56/J-stern.png)、[同位灰模](../showcase/breakdown/river/)，J70 复核 168 帧的拱内斗笠与脚下余量，J72 分层测雾保留杯沿蒸汽。 [工程](snapshots/J72.json)
- 2026-12-15 · P7 [第三十五次复盘](jiangnan.md)，[东廊试片与对照](motion-river.md)。同步试做 P8 [WebGL 原型](realtime.md)，仅云端实测，尚未公开部署。
- 2026-12-15 · P7 [暗木与拱桥实图](../showcase/stills/#听雨桥--桨声过拱)，恢复脚本 reassemble.py 通过首批 22 帧的二次取回。P8 [W01–W05 复盘](realtime.md)，保留双镜头光色。
- 2026-12-15 · P7 [第三十六次复盘](jiangnan.md)与 [J80 工程](snapshots/J80.json)。修茶盘格角、远处虚焦噪点。J72 高清保留作对照。
- 2026-12-15 · P8 [W06–W10 复盘](realtime.md)。雪檐、雁群实例、水纹和雨线。完成双景六个机位的[两档模型](../web/assets/)，继续测试光色与组件。
- 2026-12-15 · P8 [W11 实测图](realtime.md)，看中轴与灯廊的转角和光色。P7 东廊新增[第 1–28 帧](motion-river.md)。
- 2026-12-15 · P8 [W11–15 复盘](realtime.md)保留双档 WebGL 和 CPU 光栅器，校核三雪景。P9 [江南材质](materials.md)独立复拍通过，[工程](snapshots/PaletteJ.json)可恢复。
- 2026-12-15 · P7 [茶席高清](../showcase/stills/#隔水问茶--雨后茶席)，[J81–82 补光复查](jiangnan.md)。P9 [M01–M05 复盘](structure.md)，七组小船构件在原位和拆开后通过边界检查。
- 2026-12-15 · P7 [J82](snapshots/J82.json) 过桥首尾和 [J83](snapshots/J83.json) 茶席复核。P8 [第四次五轮复盘](realtime.md)，修远山、提梁与杯口遮挡。P9 [乌篷船](structure.md)的[独立工程](snapshots/Skiff.json)与两幅透明图均已回读。
- 2026-12-15 · P8 [W21–23](realtime.md) 杯缘与东廊补图。嵌入组件的[释放记录](../evidence/web/contract/browser04/release.json)通过。P7 [J82 九项检查](motion-river.md)与旧轨道相符。
- 2026-12-15 · P8 [W24–25 与第五次复盘](realtime.md)，清除天色接缝，实测[双指操作](../evidence/web/contract/browser05/touch.json)。P9 [F01 展示站](exhibition.md)，双景静帧与灰模通过相机比对。
- 2026-12-16 · P9 [F02–F03](exhibition.md) 新增分件讲解，改横屏取景和入口位置。首轮通过四档宽高，重验操作与连续画面。
- 2026-12-16 · P7 [J70 与 J82 同秒实拍对照](motion-river.md#j82-同一秒复验)，右拱白斑消失，J56 连续收回 1–109 帧。P8 [W26](realtime.md) 实测雨圈，六个机位首轮全量构建通过。
- 2026-12-16 · P7 [J83 高清](../showcase/stills/river/J83print/J-after.png)与 [W27 实测](realtime.md)。P9 明间做完 [M06–M09](structure.md)，[F04](exhibition.md) 用真实双实例复核挂载。
- 2026-12-16 · P8 [W28–W30 及第六次复盘](realtime.md)，J82 近灯石面与桥后远岸分开取光。P9 [明间工程](snapshots/Mingjian.json)异目录重开，[末帧复算](../showcase/breakdown/mingjian/verify.json)通过。
- 2026-12-16 · P8 [W31–W33](realtime.md)，过桥与东廊独立渲染天光。证据中保留石望柱虚边、柳丝和远山重影的原始对照。
- 2026-12-16 · P8 [第七次复盘](realtime.md)，六镜十八个姿态的内核输出一致。P9 [M10 分件复盘](structure.md)，[F05 首次逐帧问题与四档复测](exhibition.md)。P7 东廊已收 1–137 帧。
- 2026-12-16 · P7 [第三十七次复盘](jiangnan.md)，茶席提前一段水路。[J86](../evidence/jiangnan/J86/J-after-0001.png)起镜完整保留茶壶，收镜转焦船灯。
- 2026-12-16 · P9 [明间连续拆解与接片](structure.md#m12--明间从合到分)与乌篷船均完成 48 帧解码检查。P7 听雨桥已回读 80–130 帧。
- 2026-12-16 · P8 [W36 铜炉](realtime.md)同视点比较高模。P9 [F06 明间和船的短屏布局](exhibition.md)检验两段拆解和首尾停帧。
- 2026-12-16 · P7 [第三十八次复盘](jiangnan.md)，[J90](snapshots/J90.json)回读，比较四版茶烟和两版转焦。P8 [W37](realtime.md)用辅助层补齐炉后石面。
- 2026-12-16 · P7 [J90 九项复核](motion-river.md#j90--窗前转焦)通过。P8 [第八次复盘](realtime.md)，铜炉和望柱的分层取光已在两条渲染路径对照。
- 2026-12-16 · P7 [东廊听雨全片与第 105 帧雨丝复核](motion-river.md#j56-东廊听雨全片)，P8 W41 固定机位复用与[九组浏览器回归](../evidence/web/contract/browser08/viewer.json)。[放映目录](../showcase/films/)保留展示版、原片和两段装配。
- 2026-12-16 · [K01–K05 首次雾量复盘](air.md)，采样点先算消光，原材质不改。选择东廊 J91、听雨桥 J92 继续做全片测试。展示站 [F07](exhibition.md)区分独立无声镜头和合辑声轨。
- 2026-12-16 · [J91 与 J92](air.md)复开，同投影 16 项一致。旧东廊声音定位仍有效。[W42](realtime.md)校准软件渲染复测，保留 W41 算法。[剪辑](edit.md)完成片尾连续十秒排练。
- 2026-12-16 · [南埠 J93–97](cove.md)五轮复盘，保留较低的河湾角度。J91、J92 [1080p 取舍](air.md)，W43 [雁群的遮挡与回环](realtime.md)已过两档对照。
- 2026-12-16 · [J98–J102 第二次南岸复盘](cove.md)，保留花窗、晾蓝布和瓷白机位。[D01–D05 答辩五轮](defense.md)走通 18 页 PPTX、讲者备注、PDF 图文检查，校样引用 W41 并发记录。
- 2026-12-16 · [南岸第三次复盘](cove.md)修复灯穗穿进系船桩，比较斜照。[W44、W45](realtime.md)分别复核东廊、过桥的两档柳梢，完成第九次复盘。J90 两段共 34 帧已回读。
- 2026-12-16 · [南岸第四次复盘](cove.md)选 J112 高位、J109 贴水，J112P 已回读。网页端 [W46、W47](realtime.md)对照三组江南镜头与两个档位，手动固定机位保留岸墙投光。
- 2026-12-16 · [W48–W50](realtime.md)在双档核对 J91、J92 全套光照，东廊单独拍摄桥后景，完成网页第十次复盘。
- 2026-12-16 · [水边第五次复盘](cove.md)在 J115 原相机调整船的相位，保留 J117。
- 2026-12-16 · P9 [Q01–Q05](portfolio.md)完成五轮排版和十四页放映复核。改正页码入画和局部裁切，提纲逐页标注图源。
- 2026-12-16 · P8 [W51–W55 第十一次复盘](realtime.md)，在两个渲染器上复核水面、船桨和柱后窗格。
- 2026-12-16 · P7 [J118–122 第六次南岸复盘](cove.md)，同位 704 × 216 实算山口、低雾和林线，选择 J122。
- 2026-12-16 · P7 [疏林整幅与近岸高清复查](cove.md)。P8 [W55 九项回归](../evidence/web/contract/browser09/viewer.json)通过。
- 2026-12-16 · P7 [J123–J127 第七次南岸复盘](cove.md)，解决衣下穿插并保留动作极限实图，按姿势改变膝下余布。
- 2026-12-16 · P8 [六个 Web 工程独立复建](handoff.md#六个-web-镜头从已归档原件重建)，51 项共 12,602,940 字节相同，另复核五雁运动与权重。
- 2026-12-16 · P7 [东廊 J133](snapshots/J133.json)、[过桥 J134](snapshots/J134.json) 已还原。[J133](../evidence/jiangnan/J133/qa/mantle.json) 与 [J134](../evidence/jiangnan/J134/qa/mantle.json) 逐帧检查 168 帧肩部均无穿出。
- 2026-12-16 · P8 W56–W60 [第十二次复盘](realtime.md#第十二次五轮复盘--w56w60)，软件与 WebGL 近岸回读均少见远墙上的船影。余下零星暗点保留实测。
- 2026-12-16 · P7 [过桥与东廊的肩袖、运动、声轨](motion-river.md#衣袖与原声同步)已核，南岸第八次复盘与双工程回读完成。
- 2026-12-16 · P8 W60 两套 TypeScript 示例、[九组浏览器检查](../evidence/web/contract/browser10/viewer.json)通过，J133 和 J134 可导出原机位双档 GLB 与独立图层。
- 2026-12-16 · P7 [两份南岸服装与光路复核](cove.md#南岸双机位回读)通过，首轮[六段接缝实图](motion-river.md#跨片段的画面连续性)已逐处检查。
- 2026-12-16 · P7 茶席 96–119 无损回读。实测 35 帧的[壶钮、茶盏与船灯](../evidence/motion/seams/J90-focus/pull.png)。
- 2026-12-16 · P8 W61–W63 [两条路径的小窗复查](realtime.md#小于两个采样点的远岸--w61w63)，保留 W61 的 WebGL 和 W63 的软件着色。

- 2026-12-16 · P9 [答辩追问、分工说明和简历文字](interview.md)，补齐文档链接检查并修正两个图像入口。
