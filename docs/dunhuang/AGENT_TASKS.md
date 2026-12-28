# 第三卷调度实录

时间为 2026-12-28 UTC。A0 使用 Codex Cloud，在同一份检出上收件。以下任务基线均为 `e3d4134dd25eb025b089d48d6b89bb3d9e02c5ec`。项目只允许 A0 处理共享入口、集成和本分支普通推送。

## 调度能力

07:21–07:22 检查了已注册的工具、插件目录（查询 Orca）、云端桌面应用和窗口、可执行文件与进程。未找到 Orca 任务接口、命令或窗口，也没有接入用户本机。因而 Orca 的分派、并发、自动回收均未得到验证。下列各项是入口文件允许的 **Codex 原生子代理**，路径是本次会话中的任务名，没有 Orca 窗口号。首次查看仅有 A0。会话为持续模式，无额外定时任务。

| 任务与时刻 | 责任人及输入 | 输出、核验与状态 |
| --- | --- | --- |
| D0-P1 07:22:20–48 | `/root/a1`，只读六镜 | 已见 running 和自动回报。核对 `scenes/v3/carpentry.py` 78/120、`elevation.py` 30–40 的共用柱头和 `scenes/jiangnan/voyage.py` 11–42 的弧长插值。坡路应另计高度及落脚约束。 |
| D0-P2a 07:22:58–07:23:18 | `/root/a1`，依赖 P1 通过，只读四个指定来源 | 已收回。官方来源可读。A0 交叉核对了崖高、楼层沿革、覆斗顶和三兔的原文。 |
| D0-P2b 07:23:04–22 | `/root/a7`，依赖 P1 通过，只读 Web 清单与测试 | 07:23:06 见两项同时 running。回报自动到达。A0 抽查 `scripts/setup-web.sh`、`web/tests/viewer.mjs` 418–451 与 `portable.mjs` 49–58。 |

## 制作任务

| 编号与责任 | 前提 | 独占范围及交付 | 回收标准和进展 |
| --- | --- | --- | --- |
| D0–D4，A0 | 身份、分支和 P1/P2 | `scripts/dunhuang.py`、`scenes/dunhuang/` 顶层、主记录与镜头 | D00 已复开并比对 RGB。进行三方向对照、近远景构件、整场。 |
| D1-R、D3-S，A1 兼 A2，07:23:45 | P2a | `docs/dunhuang/{REFERENCES,LANDSCAPE}.md`、`scenes/dunhuang/landscape/` 和同名试算、证据子目录 | 进行中。核资料、坡面步态、风水响应、昼夜三镜。 |
| D8-W，A7，07:23:56 | P2b、旧 Web 锁 | `web/dunhuang/`、`docs/dunhuang/INTERACTIVE.md`、试算和证据的 web 子目录 | 进行中。尺标、真实 GLB、构件、恢复、桌面和窄屏、旧六镜回归。 |
| D5-F，A4，07:24:19 | P2、独立人物镜 | `scenes/dunhuang/flight/`、`docs/dunhuang/FLIGHT.md`、同名试算和证据子目录 | 进行中。看托莲手势、解剖、飘带与骨骼连续段，在重开工程中核对。 |

试算根为 `build/dunhuang`，证据根为 `evidence/dunhuang`。子代理只做轻量试渲，正式帧段由 A0 排队。完整验收另交给没有制作对应镜头的评审者。

### 指定命令复测

07:26:59 在目标检出按追加指令依次执行 `orca status --json` 和 `orca skills get orchestration --full`。两次均为 `orca: command not found`，退出码 127。仓库未包含该程序，当前接口也没有 Orca 适配器。没有取得该版本的官方调度指南，未创建或冒称 Orca Worker，Orca 唤醒未验证。未安装不明同名包。继续使用上述已实测的原生代理。A0 是唯一调度入口。

### 本地 Orca 预接入

07:38 收到新增协作要求。A0 保留原生 A1、A4、A7，不新建同工单。07:45 三者均在执行。云端加入[收件与回传](../../coordination/README.md)，[离线验证](../../coordination/VERIFICATION.md)和实际空队列巡检已分开记录。远端只接受获授权协调者新增的惯例 JSON。每轮起止、提交前后和恢复时核对远端。A0 独占 `coordination/` 中除收件箱外的状态与代码。

### 08:05 UTC 回收

A1/A2 的 D3-S 完成。A0 抽看三镜各自的首中尾、沙丘步态与月牙泉靠岸连续段，核对四个源文件与 O09 拍摄副本逐个相同，在随卷工程独立复查了步态、岸线、相机与夜景回填。[外景手记](LANDSCAPE.md) · [外景工程](../../showcase/dunhuang/projects/README.md)。仍须正式成片检查水面闪烁。

08:05:44 将同一代理切换为 D9-R1，只读评审未参与制作的单间及飞天。依据 `f5f2962`、D08 工作副本和 F14b–F18 实图，不写共享文件、不推送。A0 正核实 D08 支承检测和 D09 托座修正。

### 08:14 UTC 分工调整

D9-R1 收回。A1 在九张单间和十七张人物图上的反馈见[审图](VISUAL_REVIEW.md)。A7 用真实 WebGL 底视重现了瓦缘薄如纸片的问题。A0 随后独立重作瓦壳。08:14:48 同一 A1 领 D3-P，输入 `aa304dc` 和 407 窟资料，负责原创彩塑群、试拍与复核。仅写 `scenes/dunhuang/sculpture/`、`docs/dunhuang/SCULPTURE.md` 及对应试拍和证据目录。A0 独占窟室、方龛、千佛、藻井与镜头。两组共同约定地台高 0.60 米，坐佛面向负 Y，内外龛半宽 2.40、3.20 米。检查手势、面相、侧影、衣褶、底面接触和暗场辨识，艺术取意。

### 08:25 UTC 回收和声音分工

D5-F 交回。A0 独立重开随卷 F19，在 1、37、73、109、145、180、216、252、288 帧重取相机矩阵，核对四张打包图、25 骨、贴图与 12 份拍摄时的源码指纹。三段经 A0 解码共 48、16、32 帧，逐段查[首中尾](../../evidence/dunhuang/flight/three-moves.png)。保留飞身姿态，成片再核实掌中花梗、脚面遮挡和墙面微闪。[角色、服饰、动作、复验与限制](FLIGHT.md)。

08:25:44 同一 A4 继续 D7-A。依赖已封存的日沙、月牙、飞天、夜沙与后续风铎触击记录。仅在 `scenes/dunhuang/foley/`、`docs/dunhuang/FOLEY.md` 和同名试算与证据目录制作原创拟音与环境声，不占视频渲染。A0 统筹剪辑、旋律和终混。随镜检查 48 kHz 双声道时间、定位、混响、整体及单声道响度与精确读回。

### 08:37 UTC 起 · 画内主线

用户明确要求进入壁画中的世界。原有同一组执行者先收回已开始的小样后换镜，D6-S06 继续原进程并单列到画外。08:35 上游为 `8dafaed`。当天 08:38 开收工核查未见协调者新提交。D3-P 交回 P10，原组另存 C01 合景阶段的差异。D7-A 交回 P03 及 8 组可重剪声部，A0 将按画中叙事重新同步。

| 岗位与任务 | 独占范围 | 输入、产出与复查 |
|---|---|---|
| A0 · M1-A、M1-E | `scenes/dunhuang/within/`、共享入口、剪辑与档案 | 莲池、云山、鸟、台阁、群演、镜头、音乐与画面合成。M01 看透视，M02 看水与桥，后续查动势、生活情景与矿彩质感。 |
| A1 · M1-L | `scenes/dunhuang/river/`、`RIVER.md` 与 river 证据 | 取意 217、23 窟山水。216 帧，弯河引路，留楼阁接口。A0 已看 R01b 三机位，指出水岸带重复和远山过齐。 |
| A4 · M1-D | `scenes/dunhuang/revel/`、`REVEL.md` 与 revel 证据 | 取意 112 窟乐舞。新作 288 帧、反弹琵琶、勾线与身体协调。试拍再与 A0 水台整合。 |
| A7 · D8-W | 原有 web 独占区不变 | 复用原 W11–12 检测，入场改成画内池台与山水乐舞，画外研究单独入口。检查画中实物、行进和隐题，不能用静帧代替三维。 |

## D8-W · 第一批交还

A7 于 09:02 UTC 交还独立的画外备查包。A0 逐件核对六个 GLB 的模型、原 Cycles 画格与 GLB 摘要，打开 W11 桌面、木构拆件、窄屏和 W12 飞天边缘实拍。从仓库根运行 `python web/dunhuang/rebuild.py` 做同源检查，`web/node_modules/.bin/tsc --noEmit -p web/dunhuang/tsconfig.json` 和 `node web/dunhuang/build.mjs build/dunhuang/web/a0-check-W12` 通过，19 个包内文件共 31,887,328 字节。后续同一构建入口接入画中正式几何后把原页移到画外。此提交仅保存历史试作与可复用组件。

[W11 记录](../../evidence/dunhuang/web/w11/test.json)和[W12 机位边界](../../evidence/dunhuang/web/w12/edges.json)由 A7 在云端 Chromium 156.0.8078.79 软件渲染中采集。W11 有并行 Cycles 负载，桌面 1440 × 900 首次就绪实测约 60 秒，缓存、无并发负载与实际移动硬件的表现要分开看。画内包、首屏和旧六镜仍需最终复测。未公开部署。

## 09:05 UTC 回收与独立复查

A1 交还 R11 源码、13 次试拍登记和[抬头段](../../evidence/dunhuang/river/R11m-doe.mp4)。A0 复读依赖摘要和 12 个原件后单独重建。09:04 追加 D9-R2，请 A1 在交清山水后以只读方式审 B03、T03 和协调协议，关注矿彩、动作、授权与去重。A7 和 A4 仍在原任务。画外 6 个 GLB 的 GitHub 回读均匹配，见[回读表](../../evidence/dunhuang/projects/remote.jsonl)。

## D9-R2 与 C2 · 09:11 UTC

A1 独立对看 B03 的 7 帧、T03 的 8 帧与两处研究图。A0 已在 B04 调后花、近叶和尾波，在 T04 把特写提前、远近排座错开并还原提足，A4 重新绘出环带。实际留用待动段。A1 静态提出来源、回执、跨单依赖和同目标资源互斥四项问题，09:06 至 09:10 临时获分配 `coordination/protocol.py` 和 `test_decisions.py`，按 C2-P 完成后已交还。A0 处理 `relay.py` 的身份与回执，执行隔离及真实证据复查。

## 09:13 至 09:22 UTC · 角色交接、拆解和近水声

- D4-F 由 A1 接手 F19，第 222 帧为首选。只在 `scenes/dunhuang/process/`、`docs/dunhuang/PROCESS.md` 和 `evidence/dunhuang/process/` 做同机五态比较。试渲一线程。检查遮挡、原网格抽边、固定姿态和相机，不改飞天源文件。
- M1-D 由 A4 交还 R13，A0 核对[连续短样](../../evidence/dunhuang/revel/turn.mp4)、[动作检查](../../evidence/dunhuang/revel/audit-288.json)、集成试片和原文件。角色造型冻结，尚须合景验收。保存[试验全表](../../evidence/dunhuang/revel/takes.json)。M1-A 的乐师、舞台、过桥队列和合景摄影仍由 A0 独占。
- M1-S 在 M1-E 下由 A4 接下 62 秒非音乐声部，输入为 P03 声源、R11、B05、M06、P03 过桥、R13 舞姿和 F19。独占 `scenes/dunhuang/foley/mural.py`、`docs/dunhuang/MURAL_SOUND.md` 与 `evidence/dunhuang/foley/mural/`。检查 48 kHz 双声道、桥上脚步与抬膝时刻、声像、极值和复生。A0 作曲剪辑再混录。

## 09:34 UTC · D4-F 与 D8-W3

A1 交回[飞天五态](PROCESS.md)与边环实测，A0 在 222 帧对照五张缩图。同一只手、肩帛、屈腿与下方花纹位置一致。线框为实际拓扑抽边，小幅仍会丢失细线。D4-F 低清自检完成，正式套图与制作短片待排。A7 交回 W3 的摄影视域、双时钟、回读和移动尺寸试验。A0 查看[双鸳首帧](../../evidence/dunhuang/web/ink/bloom-web-09.png)，涟漪衔接尾羽，浏览器近处羽尖块面比电影明显。摄像机行进中保留两只头的位置。窄屏测试有数值投影和人工接管检查，还需最终浏览器验收。未发布，正式模型包另交。

## 09:35 至 09:51 UTC · D9-C 与 M1-S

D9-C 由 A1 独立核对 P05、T05、F19 与池景接镜，独占 scripts/dunhuang_motioncheck.py、MOTION_CHECK.md 和 evidence/dunhuang/diagnose/。A0 校验源码、七支小样与独立时序检查后收回，已亲自用在 M10。A1 提到的团扇与笛管遮挡，A0 对[近桥人脸](../../evidence/dunhuang/within/P05/sight.json)各取眼、鼻、唇四个位置，沿摄影机射线量到活动物体表面。扇面在 45–58 与 78–93 帧掩住单侧眼点，另一个眼点一直露出，掩面是转扇的动作。120–168 帧横笛所在的合奏组件遮住唇点，两眼和鼻尖都通。高清仍复看。

M1-S 的 190 个直达声与 8 层环境声由 A4 交回。A0 复核 M08 浮点源 SHA-256 为 `1776a730bd737073121f19259eaaf74960099d4bc75887566f9292010ad08bf4`，48 kHz 双通道，每通道 2,976,000 个样点。设计、8 轨复加和再次合成见[M08](MURAL_SOUND.md)。M1-E 配乐与剪辑仍由 A0 负责，使用原工程的程序化合成方法创作新曲。

## 09:54 至 10:01 UTC · D9-M、D9-H 与 M1-E 有声小样

- D9-M，A1 独占 scripts/dunhuang_restore.py、RESTORE_TEST.md 与 evidence/dunhuang/restore。按 1be5b2b 从源码在全新目录只重拍 N04 第 61 帧。工件和两次重开对比已回收。A0 复核七件摘要目录、单帧两份 RGB 及核对报告。旧缓存目录的只读提示不影响复开。其他六件本次只查字节与既有回执。
- D9-H，A4 只读听审，按 H02、M08、Mix01、Mix02 和人物相位复核。分段对照结果与未测范围见[声音页](SCORE.md)。A0 再听开篇和 22、30、43、55 秒附近，按复听保留 Mix02，改正脚本内关于白鹿呼气的注释。
- M1-E，A0 独占 scripts/dunhuang_score.py、dunhuang_titles.py、dunhuang_sketch.py、showcase/dunhuang/film 与 evidence/dunhuang/score、titles。混合、乐谱、题签和首支试剪已制作。解码试剪 304 帧并取八处画幅，检查跳切与声音。其余剪辑仍在制。A1、A4 已无活动计算，A7 独占 web/dunhuang 及配套测试。

## 10:02 UTC · D8-W 第四次交回

A7 从 1be5b2b 的池台、乐舞工程和 W3 代码提取形变、分配视域和驻足动作，独占 web/dunhuang、INTERACTIVE.md 与 evidence/dunhuang/web/ink。A0 重新按 29 项摘要校验 paint12c 试站，池台 21,224,824 字节、乐舞 21,533,260 字节。横屏首版上下暗带压掉日轮和莲花，12b 已减薄。12c 竖屏可同时辨认屋顶前的白鹤和圆毯上的舞者。A0 查看[竖屏](../../evidence/dunhuang/web/ink/portrait-pond-12c.png)、[乐舞](../../evidence/dunhuang/web/ink/score-revel.png)与[测试记录](INTERACTIVE.md)。接收四景的代码与原始浏览器测量。独占计时、另三景、成站验收和包回读待做。

## 2026-12-28 10:11 UTC · 应用户要求终止

A0 已停 R11，A1 D9-E 仅交回未复验的检查脚本，A4 D5-I2 仅交回未运行的勾线试验源码。A7 已停 P05，W4 性能实测保留，W5 源码与两版未验几何另存。三个子任务均确认结束。[恢复入口](PROJECT_STATE.md)列明已验证范围。
