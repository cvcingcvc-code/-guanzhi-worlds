# V3.0 制作日志

## P3 · 承霁殿

2026-12-15，平台核实为 Codex Cloud，running、connected、当前观察有效，4 CPU 配额、32 GiB，无可见 NVIDIA 设备。Python 3.11、bpy 4.5.17 LTS 2f5ec98689b8，Cycles CPU 固定四线程、AgX Medium High Contrast、OIDN。Token 与显存未测。下列每组目录的 run.json 和 frames.jsonl 记录命令、实帧姿态、采样、耗时、进程峰值 RSS、字节数和校验值。低采样只判造型和明暗，采样不同时不把去噪差异当作改善。

**原件检查**　[清单](imperial-checkpoints.json)两份 S05 大小与 SHA-256 通过。日景重开无外部路径。[A](../evidence/v3/S05/A.png) 继承原相机与二次雾，其余新机位关闭合成与飘雪。800×450，6 采样，第 1 帧，种子 731。A 缩图能读出前门和主殿，但远庭偏淡。[Tile](../evidence/v3/S05/Tile.png) 中短杆在平雪上突然结束，瓦当像六边形扣子，缺板瓦和滴水；[Lintel](../evidence/v3/S05/Lintel.png) 托架被连续暗块埋住；[Bay](../evidence/v3/S05/Bay.png) 的门心全红，格子重复，[D](../evidence/v3/S05/D.png) 匾额空白。先改最靠前的瓦雪交界，再改梁与门。

**S06 · 瓦作试装**　[Tile](../evidence/v3/S06/Tile.png) 与 S05 同条件。明间宽 68/11 m，分 20 沟，每垄筒瓦在板瓦侧上搭接，口部伸出旧檐，莲瓣和滴水独立成形。明暗开始显示接缝和沟底，优于短杆。只在中央试装，左端仍能看见旧杆。中间雪缘切面近乎垂直、几处遮挡当面；坡面波形整齐；釉色过匀。先修雪缘，保留瓦作，未扩到两翼。[门心](../evidence/v3/S06/Bay.png)未做设计改变。

**S07 · 雪唇**　[同机位 Tile](../evidence/v3/S07/Tile.png)。沿雪唇增加回卷剖面，在垄脊处退让，用厚度与沟底相交。中间四枚当面重新可读，右侧出现被风刮开的瓦缝和明暗节奏。局部露釉碎点偏多，颜色和高光尚需旧化。保留 S07，转向原 Lintel 中被遮挡的承托。

**S08 · 斗栱与彩画**　[Lintel](../evidence/v3/S08/Lintel.png) · [Bay](../evidence/v3/S08/Bay.png) · [D](../evidence/v3/S08/D.png)。取出明间旧简化梁段，上收实心檐底，露出交叠的青绿栱、斗、昂头、飞椽、雀替和双旋云团花。前后深度明显优于 S05，斜视能辨新旧分界。仍见斗上缺承接、底部暗洞和下方红格门像板墙；先补拽枋与门扇，彩画旧化归材质阶段。仅为原创构架表达，不按精确榫卯复原。

**S09 · 六扇与柱础**　补拍 [S05b](../evidence/v3/S05b) 后对照 [S09](../evidence/v3/S09)。原金球换为衔环铺首，侧仰 Inside 中框料和环身分离，Full 见覆盆柱础及分层柱箍，Lintel 增了拽枋。问题按先后为绢面被背板盖住（门心只剩暗红）、上匾无字、漆色过净且兽面偏圆。沿用构架，先改明间装修。

**S10 · 明间装修校正**　[Tablet](../evidence/v3/S10/Tablet.png) 右起「承霽殿」，金回纹压深蓝底，取代空牌。[Knocker](../evidence/v3/S10/Knocker.png) 和 [Bay](../evidence/v3/S10/Bay.png) 可见垫高绢心后格棂由暗线变为透亮八角，铺首仍可读。斜仰 [D](../evidence/v3/S10/D.png) 下檐略遮匾额底框；[Full](../evidence/v3/S10/Full.png) 柱础、彩梁、门心能上下贯通；[A](../evidence/v3/S10/A.png) 中只剩小块暖色。留 S10，尚不能用单间代替整殿的画面判断。

### 第一次复盘 · S06–S10

| 位置 | S05 同条件基线 | 保留试装 |
|---|---|---|
| 沟、垄、滴水 | ![旧瓦](../evidence/v3/S05/Tile.png) | ![S07](../evidence/v3/S07/Tile.png) |
| 枋与栱 | ![旧梁](../evidence/v3/S05/Lintel.png) | ![S09](../evidence/v3/S09/Lintel.png) |
| 完整开间 | ![旧明间](../evidence/v3/S05b/Full.png) | ![S10](../evidence/v3/S10/Full.png) |
| 中轴 | ![原中轴](../evidence/v3/S05/A.png) | ![试装](../evidence/v3/S10/A.png) |

单间验证支持复用，先解左右檐口断阶、次间与明间的亮度节奏、整片大白坡缺层次。保留历史审查相机。微型装饰留给近景，不把重复小件当作远景改善。后续另查柱头支承、侧翼交接和立面不均匀磨损。

**S11 · 正立面**　[Full](../evidence/v3/S11/Full.png)、[D](../evidence/v3/S11/D.png) 统一了明次间的柱枋、雀替与门槛，高窗用深浅纱和下碱区分。拱簇共享柱头，重复开间链接网格。[A](../evidence/v3/S11/A.png) 读到中央一段浅色，[御道 C](../evidence/v3/S11/C.png) 看出柱后退让与上檐空薄的差距。C 为本系列首次输出，不能与旧 960 像素试片作等像素比较。中段旧檐与瓦口仍有断差，上下檐繁简差太大，前景石栏像白条。下一步先合并檐口轮廓。

**S12 · 四坡瓦作**　[Tile](../evidence/v3/S12/Tile.png) 与 [D](../evidence/v3/S12/D.png) 的当面连贯，展平接缝后斜线更干净，承霽殿下框开始被遮。南面下檐用分件筒板瓦，其余坡用有截面的瓦垄和分件滴水，背面减细分。代价是 [A](../evidence/v3/S12/A.png) 与 [B2](../evidence/v3/S12/B2.png) 主坡露瓦呈斑点，[C](../evidence/v3/S12/C.png) 上檐檐底仍空。[S05c](../evidence/v3/S05c) 补拍翼角、鸱吻、台阶与前门。先把露瓦连成靠脊的风口，替换锥状脊饰，再补翼下。

**S13 · 正脊、垂脊与背风雪**　比较 [A](../evidence/v3/S13/A.png) 和 [B2](../evidence/v3/S13/B2.png)，收住坡中碎斑，露瓦集中在上缘。对 [Chi](../evidence/v3/S13/Chi.png) 的鱼龙脊吻补口、须、鳍、雪帽与鳞，脊筒穿入口部；[Hip](../evidence/v3/S13/Hip.png) 新增脊座和坐兽。优先处理翼角下黑色空洞、上檐柱头过简、吻鳞局部沉入及匾下沿遮挡。留当前大块雪，后续需再弱化上缘等距梳齿。

**S14 · 翼角与上檐**　[Hip](../evidence/v3/S14/Hip.png) 角梁开始托住外挑，旧直椽端仍在扇形区出现一条水平线，转角后侧的次要立面仅简化处理。[D](../evidence/v3/S14/D.png) 上下檐现在都有出挑，前移匾额后题字不再被下檐遮住；[Tablet](../evidence/v3/S14/Tablet.png) 可见吊木；[Chi](../evidence/v3/S14/Chi.png) 鳞纹更完整，尚有端部鳞片略突出。御道 [C](../evidence/v3/S14/C.png) 下半幅石栏、台阶、涡卷的简化程度已跟不上殿身。先改石作，再收角椽和材质。

**S15 · 三层台基**　[Steps](../evidence/v3/S15/Steps.png) 与 [S05c](../evidence/v3/S05c/Steps.png) 相比，栏杆增加通透缝、柱头莲苞和手扶横材，十八级踏步分块，基座分层收分。[C](../evidence/v3/S15/C.png) 两侧露出须弥座和阶石接缝，中心三段浮雕读成同一波线，近景躯干像绳，雪分布仍均匀，需继续。A 与 B2 的前门和前侧屋顶仍是主要矛盾。

### 第二次复盘 · S11–S15

| 比较 | 早期 | 当前 |
|---|---|---|
| 檐下 | ![单间](../evidence/v3/S10/D.png) | ![重檐](../evidence/v3/S14/D.png) |
| 脊吻 | ![旧吻](../evidence/v3/S05c/Chi.png) | ![鱼龙](../evidence/v3/S14/Chi.png) |
| 台阶 | ![初版](../evidence/v3/S05c/Steps.png) | ![石作](../evidence/v3/S15/Steps.png) |
| 中轴 | ![风蚀试验](../evidence/v3/S12/A.png) | ![留用](../evidence/v3/S15/A.png) |

留 S15 的构架与基座，S12 的主坡碎斑不再采用。前景门户、翼角直椽、丹陛与桥栏继续。S15 近景支持深化，尚不能交付。Blender 4.5.17 LTS，Cycles CPU，S15 四图 800×450 各 6 采样。

**S16 · 分段雕刻**　[Steps](../evidence/v3/S16/Steps.png) 用海水、双龙戏珠、云日三个承接的题材代替连续同款龙纹，[C](../evidence/v3/S16/C.png) 不再有三段等频折线。近看仍是分件的浮雕表达，栏间平台有暗缝，日后用雪与受光核查。[Hip](../evidence/v3/S16/Hip.png) 转角直椽不再穿到端头；端间梁外挑的处理仍较简。S15 独立下载后另以 D 480×270 三采样复开出图。下一项按原 South、Gate、Corner 审阅南阙。

**S17 · 临霄门**　[South](../evidence/v3/S17/South.png) 与 [Gate](../evidence/v3/S17/Gate.png) 原位检查。三座空洞改为中门开启、侧门内退合扇。券石分缝、勒脚、门钉、楼上题匾和七间门扇可辨。[A](../evidence/v3/S17/A.png) 保留暗的中央入口；[B2](../evidence/v3/S17/B2.png) 左下墙根还薄，近楼瓦色整齐排成竖纹，翼楼窗格与山花过空。下一轮处理近楼及其屋面。

**S18 · 三组门楼**　[Corner](../evidence/v3/S18/Corner.png) 确认前阙与翼楼分出山花、博风、圈瓦、脊兽、彩梁和槅扇，[South](../evidence/v3/S18/South.png) 两层暗檐都有层次。然而 [A](../evidence/v3/S18/A.png) 上正脊下方仍有两排过齐的亮黄竖纹，B2 的左下角楼显薄，通廊老坡面还在成片露金。木构保留，瓦色和雪缘这一项未达标，下一轮改控制方式。

**S19 · 迎风坡**　[Corner](../evidence/v3/S19/Corner.png) 与 [South](../evidence/v3/S19/South.png) 中露瓦从一整排改成几片。远处廊庑降低明黄釉比例与高频法线，[A](../evidence/v3/S19/A.png) 背景安静，代价是部分配殿屋面显得过白。近雪边仍偏直，左右翼楼共用相同雪形，P4 用实例差异与风化打破。先完成三桥实心拱券；S05d 补拍 [Bridge](../evidence/v3/S05d/Bridge.png)、[Outer](../evidence/v3/S05d/Outer.png)、[Wing](../evidence/v3/S05d/Wing.png)，原桥侧是一道空壳、栏板连成墙、桥面与雪路交界生硬。

**S20 · 玉带三桥**　[Bridge](../evidence/v3/S20/Bridge.png) 复用台基栏杆，桥下补通长拱腹和拱石，按原弧分块铺装。对比 S05d 能读出拱圈，远观 B2 有暗桥孔。旧路面程序砖缝和新分块交叉；右侧桥脚、岸边仍有接缝；灰石与雪的明度接近。先留结构，移至 P4 修材质与接触处。复核 [D](../evidence/v3/S20/D.png)、[Wing](../evidence/v3/S20/Wing.png)、[Outer](../evidence/v3/S20/Outer.png) 确认翼楼、主殿和两翼台阶可从第二视点读取。

### 第三次复盘 · S16–S20

| 范围 | S05 | S20 |
|---|---|---|
| 前阙 | ![S05](../evidence/v3/S05d/Wing.png) | ![S20](../evidence/v3/S20/Wing.png) |
| 三桥 | ![S05](../evidence/v3/S05d/Bridge.png) | ![S20](../evidence/v3/S20/Bridge.png) |
| 正轴 | ![S05](../evidence/v3/S05/A.png) | ![S20](../evidence/v3/S20/A.png) |
| 斜仰 | ![S05](../evidence/v3/S05/D.png) | ![S20](../evidence/v3/S20/D.png) |

P3 的主要增益在近景承托、檐口、柱后门扇、石作和通道。封面原机位仍然太平，远殿几乎隐去，近处两翼相似，材料偏新。以 S20 做结构保存点，P4 解决光泽变化、湿石、绢纱、出檐下干湿分界与落雪，P5 再以天光、焦距和遮挡调空间。用使用者明确的原方向推进，未代签成片验收。

## P4 · 材料与环境

**S21 · 漆木和灰泥**　复开 S20 结构基线。固定观察 [D](../evidence/v3/S21/D.png)、[Inside](../evidence/v3/S21/Inside.png)、[Knocker](../evidence/v3/S21/Knocker.png)、[Gate](../evidence/v3/S21/Gate.png)、[A](../evidence/v3/S21/A.png)。木柱不再一色，彩漆更沉；门后掠射反光变灰，远景外墙斑点过粗，金属仍像黄色木头。保留柱、枋与墙脚分层，减小灰泥明度跨度并分开鎏金、铜、泥金与琉璃。

**S22 · 分釉与金属**　[Tile](../evidence/v3/S22/Tile.png) 和 [Chi](../evidence/v3/S22/Chi.png) 的釉面深浅、细小瑕疵与反光更有区分。保留绢背斑驳，降低门内反射与灰泥高频对比，[Gate](../evidence/v3/S22/Gate.png) 与 A 比 S21 更整。Knocker 蚀纹可见，但门板四角有规律黑方块，怀疑压条面重叠；石栏太接近雪；桥面旧砖线交叉。下一轮检查压条，改石材和湿路。

**S23 · 石与榫口**　S22 门裙四角有黑块，S20 桥面双重缝线、汉白玉和雪亮度相近。先改门板压边实长，收掉 38.2 mm 的共面搭头，再把桥铺从砖线节点改回按实物分块，以石英颗粒、湿痕和微坑区分御路与石栏。对照 [S22](../evidence/v3/S22/Knocker.png) / [S23](../evidence/v3/S23/Knocker.png) 黑块消失；[桥旧](../evidence/v3/S20/Bridge.png) / [桥新](../evidence/v3/S23/Bridge.png) 留一套石缝。[低机位](../evidence/v3/S23/C.png) 的路仍过于笔直干净，台阶边、基座和宫门根缺过渡，下一轮做风积雪。

**S24 · 阴阶与墙根**　按每级踏面、平台、基座和御路分别铺带厚度的风积网面。雪材混合米级暗部、厘米硬皮和毫米颗粒，雪下散射尺度 9 mm。对照 [旧阶](../evidence/v3/S23/Steps.png) / [新阶](../evidence/v3/S24/Steps.png)，靠栏杆雪更厚，台阶露石。A 不再有通长白边，仍有等距白条；[C](../evidence/v3/S24/C.png) 近端雪线偏锐；[Grove](../evidence/v3/S24/Grove.png) 侧院空，远树像铜材。[Gate](../evidence/v3/S24/Gate.png) 未覆盖墙脚，补 Street 视点检查。

**S25 · 冬榆**　S24 的远树误用参照铜材，侧院缺局部尺度，路上人形只供量高。原集合保留，关闭人形渲染。远树换有纵皮的材质，着霜按向上法线与斑驳决定；近景六株各自生枝，沿较粗且平缓的枝段建实雪帽。[Elm](../evidence/v3/S25/Elm.png) 能看清局部雪脊和露皮；[Street](../evidence/v3/S25/Street.png) 看到门根积雪也暴露了浮起的白边。[B2](../evidence/v3/S25/B2.png) 的远殿退得过快，前檐只是几块白面，后续重选取景。[D](../evidence/v3/S25/D.png) 匾下暗部层次不足。保留冬树，先改道路两侧的过渡。

### 第四次复盘 · S21–S25

| 局部 | 前 | 后 |
|---|---|---|
| 铺首与门板 | ![S21](../evidence/v3/S21/Knocker.png) | ![S23](../evidence/v3/S23/Knocker.png) |
| 风积与石阶 | ![S23](../evidence/v3/S23/Steps.png) | ![S24](../evidence/v3/S24/Steps.png) |
| 院落 | ![S24](../evidence/v3/S24/Grove.png) | ![S25](../evidence/v3/S25/Grove.png) |
| 中轴 | ![S20](../evidence/v3/S20/A.png) | ![S25](../evidence/v3/S25/A.png) |

保留 S25 作为可复开的材料阶段。门、梁、瓦、玉石与树枝的光泽分开了，积雪按部位变化，侧院出现两层景深。树梢有硬折，地面湿痕偏干净，暖灯与天光还没有形成冷暖层次。用 S26 校正路面，接下来做可调灯具和水岸。

[S25 独立回读](../evidence/v3/S25/readback.json) 从证据分支取回 7,894,381 字节增量，相对 S20 解包至 216,979,049 字节，复开后重渲 Grove。两个 PNG 文件哈希不同，解码后 800 × 450 全部 RGB 样本完全一致。S21–25 共 28 张图逐张验证清单、PNG 头、尺寸与哈希。

**S26 · 融雪与道牙**　上轮道牙是悬起 93 mm 的面，御路像裁剪过的纸，台阶扫痕不够。补道牙两侧立面、平缓处桥面堆雪、路沿破碎雪块，压低踏步中央的雪面。[Street](../evidence/v3/S26/Street.png) 与 [S25](../evidence/v3/S25/Street.png) 对照黑边消失。[C](../evidence/v3/S26/C.png)、[Steps](../evidence/v3/S26/Steps.png)、[Bridge](../evidence/v3/S26/Bridge.png) 的通行带清晰。碎雪还偏大偏齐，[水面](../evidence/v3/S26/Water.png) 无反射，[柱廊](../evidence/v3/S26/Gallery.png) 单调且铜缸棱角太硬。先做宫灯，随后处理水与铜缸。

**S27 · 梅花六方灯试装**　以 S26 柱列单调、深檐下无层次和铜炉过硬为起点。先原创六面柿绢、双圈梅花、回纹、翘顶、璎珞和分束穗。灯的织纹、渐变和实际暖光分开调。[Lamp](../evidence/v3/S27/Lamp.png) 梅花和镂边在中距离可辨，[D](../evidence/v3/S27/D.png) 不挡匾，C 屋檐下出现节奏；[Gallery](../evidence/v3/S27/Gallery.png) 外组直接穿柱，中组贴雀替，Gate 也过近。**灯位退回**，保留造型，下一轮按柱距计算侧向安全余量。

**S28 · 灯位与初冰**　S27 穿柱、灯顶与雀替相切、S26 水面像实板。按 68/11 m 与 38/7 m 的柱列重新布灯，计入 1.46 m 雀替及灯冠包络半径。最小横向余量保存在每件灯的 minimum_clearance_m。固定 [Gallery](../evidence/v3/S28/Gallery.png)、[Gate](../evidence/v3/S28/Gate.png)、[Lamp](../evidence/v3/S28/Lamp.png)、[D](../evidence/v3/S28/D.png) 复查，灯在开间内，吊梗连到梁底。另在 S05 水道保留未冻的中流，岸线实铺薄冰、浮雪。对照 [S26](../evidence/v3/S26/Water.png) / [S28](../evidence/v3/S28/Water.png)，桥下有水光和细波，保留。[Vessel](../evidence/v3/S28/Vessel.png) 旧炉多边形、盖雪均匀、耳部是折管，优先重建。

**S29 · 熏炉与透雕**　对照 [旧炉](../evidence/v3/S28/Vessel.png) / [新炉](../evidence/v3/S29/Vessel.png)。改建莲座、收腰、分节炉腹、双耳、镂空缠枝和含苞宝顶。迎风侧露铜，氧化层分不同尺度。保留 [Porch](../evidence/v3/S29/Porch.png) 的前后呼应；雪面半径超过盖沿，盖下多出白带。[Sunward](../evidence/v3/S29/Sunward.png) 近瓦像梳齿，远屋和[低轴](../evidence/v3/S29/Silhouette.png) 的后墙齐平。先收炉盖，随后改屋面露瓦。

**S30 · 炉缘和背风面**　S29 炉雪下翻、远坡雪过整、坡上露黄呈整排木梳。将雪盘外径收进炉盖，远屋坡另以世界位置、坡向、风噪、檐距和局部瓦脊复合决定露瓦。沿用原近殿几何瓦。[炉口](../evidence/v3/S30/Vessel.png) 白带消失。对照 [B2 旧](../evidence/v3/S29/B2.png) / [B2 新](../evidence/v3/S30/B2.png) 两翼出现局部扫痕；[Sunward](../evidence/v3/S30/Sunward.png) 前阙近瓦仍有等长齿纹。保留 S30 辅屋，B 取景回避该方向的极近视点，必要时补瓦模组。

### 第五次复盘 · S26–S30

| 问题 | 先前 | 留用 |
|---|---|---|
| 低位通行带 | ![S24](../evidence/v3/S24/C.png) | ![S26](../evidence/v3/S26/C.png) |
| 柱灯冲突 | ![S27](../evidence/v3/S27/Gallery.png) | ![S28](../evidence/v3/S28/Gallery.png) |
| 岸线、反射 | ![S26](../evidence/v3/S26/Water.png) | ![S28](../evidence/v3/S28/Water.png) |
| 炉体、积雪 | ![S28](../evidence/v3/S28/Vessel.png) | ![S30](../evidence/v3/S30/Vessel.png) |
| 宫墙与檐下 | ![S20](../evidence/v3/S20/D.png) | ![S30](../evidence/v3/S30/D.png) |

本组 34 帧逐张核验文件、参数清单与哈希。保留 S30 编辑工程进入 P5。路、灯、炉、冰可以近看，镜头仍需避开旧配殿的简化细节。A 雾量掩去后廷，Silhouette 降得太低，门顶挡桥、后墙拉平天际；B2 主体在角上，前檐瓦线过齐；D 是细节候选，光照还不够有方向感。以固定机位先比天光，再调轴线与前檐遮挡。

## P5 · 光影、空气与取景

**S31 · 天光样板**　由 S30 存档生成；初轮用保存时的压缩底本及 build 内初版入口，现已原样纳入 scripts/cinema.py 和 scenes/v3。复现时改用 `scripts/cloud.sh scripts/cinema.py build/recheck A B2 D Axis Forecourt High --sky Frost --id S31 --base checkpoints/S30.blend`。照相天空和漫射天光分开，另用单太阳、暖窗与灯下实光，深度合成透明度依距离衰减，无辉光。S30 A 后殿一片空，D 暗处缺暖意，Silhouette 门顶遮桥。现在 [A](../evidence/v3/S31/A.png) 有后廷但前门过艳、正殿压灰，[D](../evidence/v3/S31/D.png) 匾额高光泛白；[Axis](../evidence/v3/S31/Axis.png) 留住券洞，[Forecourt](../evidence/v3/S31/Forecourt.png)、[High](../evidence/v3/S31/High.png) 切门。**退回雾值**，保留取景记录，延后近段消光。

**S32 · 遥山与柔化雾层**　S31 正殿蒙灰、金匾过曝、尽头留硬直线。延迟近段消光，以 d²/(d+172 m) 过渡，换天光角度，三段真实远山遮掉世界边缘。有山的 [A](../evidence/v3/S32/A.png) 殿身保住深色，[D](../evidence/v3/S32/D.png) 匾字和描金恢复，[B2](../evidence/v3/S32/B2.png) 桥洞可读。保留薄雾版。Axis 左右几乎镜像，High 门洞被裁，窗亮度与屋脊的冷暖仍接近；接续同组试暮色。

**S33 · 蓝调初灯**　固定 S32 A、B2、D 和 Axis，切换低色温夕照、蓝色散射天光、亮窗与实灯。保留 [A](../evidence/v3/S33/A.png) 暮色冷暖与御路反光作色彩参考，[B2](../evidence/v3/S33/B2.png) 远檐确有层次。但 [D](../evidence/v3/S33/D.png) 窗纱亮得失去织纹，匾额和斗栱过暗，殿内光在台基上留下直切亮块。**不留此曝光做成片**，继续测低角度日照，之后调低灯窗比。

**S34 · 晴雪侧光**　S33 窗纱太亮、匾额死黑、阶台失去投影。试 12° 冬日侧光与偏冷天光，降低室内光。[A](../evidence/v3/S34/A.png) 柱列、三重台和远殿有明暗层次，[D](../evidence/v3/S34/D.png) 金色沿瓦当和柱边断续分布，[Water](../evidence/v3/S34/Water.png) 能辨出日照桥券和冰水交界。保留 A、D 色彩方向。红墙局部过饱和，翼廊雪面仍重复，暖窗密度偏高。继续固定机位试风雪。

**S35 · 风雪初试**　S34 橙亮、侧翼重复、窗偏强。保留机位试偏蓝天光与斜风，十一组立体小雪粒随各自风场位移。本轮是单帧，未声明验证了连续运动。对照 [B2](../evidence/v3/S35/B2.png) 远楼在风雪里形成几层轮廓，A 门洞可读，D 金字比 S33 清晰。亮雾前有针尖状暗点，暖窗偏亮，横向近檐仍抢主体。先隔离雪与雾。

### 第六次复盘 · S31–S35

| 光线 | 中轴 A | 斜向 B2 | 檐下 D |
|---|---|---|---|
| S32 薄雾 | ![](../evidence/v3/S32/A.png) | ![](../evidence/v3/S32/B2.png) | ![](../evidence/v3/S32/D.png) |
| S33 蓝调 | ![](../evidence/v3/S33/A.png) | ![](../evidence/v3/S33/B2.png) | ![](../evidence/v3/S33/D.png) |
| S34 晴光 | ![](../evidence/v3/S34/A.png) | ![](../evidence/v3/S34/B2.png) | ![](../evidence/v3/S34/D.png) |
| S35 风雪 | ![](../evidence/v3/S35/A.png) | ![](../evidence/v3/S35/B2.png) | ![](../evidence/v3/S35/D.png) |

先选 S34 的前后日照关系作主方向，收红墙和亮窗。保留 S35 斜向纵深与 S33 的蓝色雪面，丢弃 S31 的泛白和 S33 的亮窗。中轴向更高、更远的长焦位试，给三门、御道和主殿各留空间。B 靠近翼楼，C 从 D 向檐下试。下一项先排查雪粒暗点，保留无天气对照。

**S36 · 去雪控制**　固定 S35 的雾、机位和采样，单独关闭雪。比较上方 130 行逐像素的 RGB 三通道均值差。A 开雪后 57 个像素比无雪暗超过 30 级，最大暗差 134 级；B2 为 24 个、84 级。观察 [无雪 A](../evidence/v3/S36/A.png) / [有雪 A](../evidence/v3/S35/A.png)，暗针尖消失，建筑亮窗和雾量仍偏强。推测近雪的深度减掉雾量，同时去噪未保留亚像素雪。保留无雪基准，先把雪的路径追踪与雾分开。

**S37 · 拆分真实雪粒通道**　第一次雪试有暗点、远粒被去噪抹去、亮部雾量随粒子变化。保留 S35 雪粒空间坐标和形状，另开与主场景共用真实相机的透明 Cycles 场景，固定 24 采样，禁用去噪。用采样覆盖率归一距离，在主景前方才叠合。对照 [A](../evidence/v3/S37/A.png)、[B2](../evidence/v3/S37/B2.png)，上部无黑针，亮窗仍需控制，前景个别雪粒轮廓像菱形。用 [脚本](../scripts/compare_snow.py) 和 S36 作[复查](../evidence/v3/S37/compare.json)，上方暗差超过 30 级的像素 A 从 57 变 0，B2 从 24 变 0。单独雪通道本次日志分别为 1.31 和 1.57 秒。保留深度方式，下一轮调机位和冷暖，后续用实拍快门参数试景深。

**S38 · 中轴长焦**　S34 中轴稍显平，窗亮度显眼，High 与 Forecourt 底部切门。收暖窗、改太阳方位和雾色。五组新位与 A 同设 640×360、4 采样，比较取景，不和 S34 比清晰度。[Long](../evidence/v3/S38/Long.png) 和 [Gatefold](../evidence/v3/S38/Gatefold.png) 门、桥和主殿三级完整，后墙快贴上边缘。[Rise](../evidence/v3/S38/Rise.png) 留白足，主殿稍小；[Three](../evidence/v3/S38/Three.png) 挤掉天际；[Past](../evidence/v3/S38/Past.png) 侧移令中轴偏折。保留 Long 的门殿比例与 Rise 的桥头，待合成一版位姿。近门露瓦像滴蜡，前庭过空，后殿屋顶缩短，另做实物与取景复查。

**S39 · 风雪斜线**　固定中性风雪天光，先关粒子，比较十处取景。目标是减少 B2 前景下沿空白、护住主殿翼角、建立大于中轴横移的视差。[West](../evidence/v3/S39/West.png)、[Flight](../evidence/v3/S39/Flight.png) 和 [Court](../evidence/v3/S39/Court.png) 切主殿；[Ridges](../evidence/v3/S39/Ridges.png) 有桥但无墙；[First](../evidence/v3/S39/First.png) 天际的山像剪纸；[Wall](../evidence/v3/S39/Wall.png) 大红台和连廊完整。[Fork](../evidence/v3/S39/Fork.png) 近脊有识别度，[Rim](../evidence/v3/S39/Rim.png) 与 [Climb](../evidence/v3/S39/Climb.png) 有城台斜线，但前两者各有半截下缘。暂留 B2、Fork 和 Rim 继续，拉开山体和天空的过渡，补墙和瓦雪。

**S40 · 檐下十机位**　S34 D 缺柱础与铜炉、亮窗太平、吊灯被截。降窗光，同一暖阳测试。近处 [Hanging](../evidence/v3/S40/Hanging.png) 见梅花但柱子高光过白；[Drip](../evidence/v3/S40/Drip.png) 见翼角但背景山有硬边；[Bronze](../evidence/v3/S40/Bronze.png) 截炉身；[Relief](../evidence/v3/S40/Relief.png) 匾在边缘。[Threshold](../evidence/v3/S40/Threshold.png) 和 Ember 纵深强，仰角把字压扁。[TabletWide](../evidence/v3/S40/TabletWide.png) 过正。优先 [Upward](../evidence/v3/S40/Upward.png) 与 [D](../evidence/v3/S40/D.png) 的匾、灯和檐下彩绘。[Porch](../evidence/v3/S40/Porch.png) 完整交代炉、柱、灯、栏杆，可用于运镜。

### 第七次复盘 · S36–S40

| 比较 | 前 | 后 |
|---|---|---|
| 粒子穿过雾层 | ![S35](../evidence/v3/S35/B2.png) | ![S37](../evidence/v3/S37/B2.png) |
| 主殿与三桥 | ![A](../evidence/v3/S38/A.png) | ![Long](../evidence/v3/S38/Long.png) |
| 斜向纵深 | ![B2](../evidence/v3/S39/B2.png) | ![Fork](../evidence/v3/S39/Fork.png) |
| 承霁殿两种景别 | ![Upward](../evidence/v3/S40/Upward.png) | ![Porch](../evidence/v3/S40/Porch.png) |

第一行保留同机位和风场，差别为雪粒明暗、覆盖与雾的合成次序。余下三行各行内固定光照，改变相机。A 要能从中门一路走到台基，B 要有足够的近檐视差与负空间，C 的静帧看匾和灯，运镜加铜炉与柱后层次。下一步合并三桥和中门的取景优点，处理山顶硬边和露瓦的重复，确认故意关闭雪、雾、辉光后的表现。成片不沿用测试图的低采样作为验收依据。

**S41 · 三门与三桥**　S38 门顶梳齿、后墙贴顶、摄像机侧移影响轴线。按世界位置深浅叠加三种尺度的损雪，炉与宫灯位置不变。压低山体、延长边缘，减小雾颜色和天空的色差。对照 [S38 Long](../evidence/v3/S38/Long.png) / [S41 Long](../evidence/v3/S41/Long.png)，门顶几块金釉边缘有破口。[Lateral](../evidence/v3/S41/Lateral.png) 透视明显偏折，[Royal](../evidence/v3/S41/Royal.png) 稍松，[Coronation](../evidence/v3/S41/Coronation.png) 保住门、桥、阶和两檐，先留作 A。还需给背后的内廷多一点高度，测试退远半步与前场疏密。

**S42 · 近翼与城台**　S39 山侧硬断、主殿被切、墙的宽度不够。延用 S41 延长的山势与雾天色，降低亮窗和远山对比，同条件看 [Fork](../evidence/v3/S42/Fork.png) 近后层次。[Eave](../evidence/v3/S42/Eave.png)、[Landing](../evidence/v3/S42/Landing.png) 近兽有视差，桥露出，主殿翼角完整；[Gates](../evidence/v3/S42/Gates.png) 左檐被切，[Passage](../evidence/v3/S42/Passage.png) 翼角贴边，[Procession](../evidence/v3/S42/Procession.png)、[Northward](../evidence/v3/S42/Northward.png) 和 B2 阳面在右。继续两版，保留近檐作运镜，城台略放宽作静帧候选。

**S43 · 稳住大景和近景**　S41 冠脊贴边、S40 铜炉截断、近窗高光争眼。固定 640×360、4 采样，把太阳高度调至 12.72°，镜位退让，收雾深处的橙色。对比 [Coronation](../evidence/v3/S43/Coronation.png)、[A-hall](../evidence/v3/S43/A-hall.png)、[A-rise](../evidence/v3/S43/A-rise.png)、[A-flight](../evidence/v3/S43/A-flight.png)，选 A-rise 的门洞留白和后殿高度。近景 [C-plaque](../evidence/v3/S43/C-plaque.png) 题字更可读，[C-beam](../evidence/v3/S43/C-beam.png) 投影强；[C-window](../evidence/v3/S43/C-window.png) 首灯靠左但未切顶，[C-column](../evidence/v3/S43/C-column.png) 近柱挡左侧，炉截断。选前者做动镜起点，后者看反光。当前仍需检查近柱的镜面亮带、前景灯与画框、运镜中的炉顶位置。

**S44 · 斜向飞雪复测**　S42 斜向机位易切主殿、天空尽头山色太平、近脊需要更多空间。扩大水平视角，在同一 Squall 灯光上启用独立真实雪阵，密度参数 1.89。[B-gallery](../evidence/v3/S44/B-gallery.png) 从西侧向右露出完整三门、侧檐和主殿，前后高差最清楚；[B-city](../evidence/v3/S44/B-city.png) 台右边贴边，[B-shadow](../evidence/v3/S44/B-shadow.png) 左门偏近边缘，[B2](../evidence/v3/S44/B2.png) 仍切断门台。[B-blizzard](../evidence/v3/S44/B-blizzard.png) 有前景脊兽与完整殿身，留两种风雪取景。近檐断雪仍偏直，远山背光露出界线，暂时的静态雪没有真正运动模糊。下一步去天气验结构。

**S45 · 去效果验镜**　A、C 用 S43 的 Sun，B 用 S44 的 Squall。只关真实雪粒和雾合成，全程未用辉光。A 三门三桥中轴可读，后廷几重屋却近乎齐平。B 红墙斜线与三层空间仍清楚，远山太黑。C 低位彩绘、柱脚反光保留，右墙有高亮。S45b 与 S45 同一次验镜，分两个光线批次。

### 第八次复盘 · S41–S45

| 区域 | 光影方案 | 同机位关雪、关雾 |
|---|---|---|
| A 中轴 | ![](../evidence/v3/S43/A-rise.png) | ![](../evidence/v3/S45/A-rise.png) |
| B 城台 | ![](../evidence/v3/S44/B-gallery.png) | ![](../evidence/v3/S45b/B-gallery.png) |
| B 近脊 | ![](../evidence/v3/S44/B-blizzard.png) | ![](../evidence/v3/S45b/B-blizzard.png) |
| C 匾额 | ![](../evidence/v3/S43/C-plaque.png) | ![](../evidence/v3/S45/C-plaque.png) |
| C 廊下 | ![](../evidence/v3/S43/C-window.png) | ![](../evidence/v3/S45/C-window.png) |

保留上表的三类镜位。P5 主色方向为低角度晴雪，取 S34 的投影与 S43 的灯窗强度，B 用 S44 含雪蓝灰层次。S33 过亮的窗留作失败案例。决定进一步错开远殿、降低裸山对比，试放松枝压住局部屋面重复；下一步进入 P6，检查取景在轨道两端的变化和快门下的雪。

## P6 · 静帧精修与运镜

**S46 · 松风**　S45 暴露背景高度齐平、裸山太黑、雪庭空白。沿既有柱础高程变化部分远殿的高度，降低山体反差，在侧院试三套带伞状层冠和弯曲枝条的积雪松树。[C-plaque](../evidence/v3/S46/C-plaque.png) 主殿未变；[A-rise](../evidence/v3/S46/A-rise.png) 有了树群前后层次，然而屋脊两角各顶着一组松树，左侧几株连成一线。[Pine](../evidence/v3/S46/Pine.png) 近看针簇像硬块。保留远景错落，重调松林的密度、边缘与落点。

**S47 · 留出脊角**　S46 的远松压住鸱尾、近组连成串、伞冠如硬块。按屋面包围盒和院墙距离筛去冲突位置，留出主殿正脊的负空间，给伞冠加错落细梢。对照 [S46](../evidence/v3/S46/A-rise.png) / [S47](../evidence/v3/S47/A-rise.png)，脊角回到天空和远墙上。远松使两翼有疏密，[Pine](../evidence/v3/S47/Pine.png) 里有重叠树干且树冠的仰面过黑，仍只适用于大景。C-window 不受影响。保留疏松版，进入轨道测试。

**S48 · 西风出城**　S47 的静图无法判定三件事，前檐擦过镜框的速度、运动模糊下的飘雪和构架闪烁。先把 B-blizzard 与 B-gallery 设成可编辑的 7 秒轨道，24 fps，960×540，10 主采样，24 雪层采样，0.41 帧快门。[起](../evidence/v3/S48/B-blizzard-0001.png)、[中](../evidence/v3/S48/B-blizzard-0084.png)、[止](../evidence/v3/S48/B-blizzard-0168.png) 中脊兽左移，露出三桥，最近采样交点 26.96 m。但左檐露出斜缝和黑竖条，右院重复，风雪过稀。改从[西城台](../evidence/v3/S48a/B-gallery-0084.png)看，斜墙与三桥、主殿、远山分开，保留这一机位优先检查天气。该镜头仍有过直的露瓦边、前景山面黑洞、门墙过于干净。

[运镜记录](motion.md)　原始三张试片各耗 36.65–43.73 秒。检查脚本第一次报雪阵停住，定位到非活动场景变换，改为读取自身依赖图。[轨迹](../evidence/v3/S48/trajectory.json) 逐帧 11 层下降。独立查看 83–85 帧雪粒通道，顶中左长雪片向下偏左移动，Alpha 合计约 272 像素，缩图难辨。保留初测错误日志与第 84 帧复渲核对结果。

**S49 · 迎面雪**　S48a 白墙上雪粒难辨、近处太黑、雪缘呈整排尖锯齿。先把粒径乘 1.608，按最近距离限制近粒上界，仍用 1.89 密度和相同种子，未改风速、照明和镜头。[S48a](../evidence/v3/S48a/B-gallery-0084.png) / [S49](../evidence/v3/S49/B-gallery-0084.png) 中门墙前由零星亮点变成有方向的短线，雪天成立，近粒有少量碎线，连续投影还需检查。保留此尺寸。[S49a 近看](../evidence/v3/S49a/Gable.png) 确认深色来自遮蔽和空隙，山花青立条下无横向收口，博风出檐处缺少层次。先补板和收口。

**S50 · 封山**　为五座楼阁两侧歇山补分片丹板、止在梁上的立条、绕过坡度变化的博风板和泥金边、莲纹与横枋。[同位近景](../evidence/v3/S50a/Gable.png) 的斜板压住条头，构架终于封闭，但下半金线悬空，横枋没有承雪，瓦上露出的雪仍像梳子尖。[西侧 84 帧](../evidence/v3/S50/B-gallery-0084.png) 先前黑洞处现在有红青相间的小三角，保留整体结构，下一步处理附着关系与雪粒。

### 第九次复盘 · S46–S50

| 对比项目 | 早期 | 留用方向 |
|---|---|---|
| 鸱尾和松树 | ![](../evidence/v3/S46/A-rise.png) | ![](../evidence/v3/S47/A-rise.png) |
| 动态雪景第 84 帧 | ![](../evidence/v3/S48a/B-gallery-0084.png) | ![](../evidence/v3/S50/B-gallery-0084.png) |
| 近檐结构 | ![](../evidence/v3/S49a/Gable.png) | ![](../evidence/v3/S50a/Gable.png) |

主殿仍以暖光长焦为先，风雪选西侧城台横移。保留 B-blizzard 作为备用机位。比较粒径用 S48a → S49，比较山花用 S49 → S50。近处花纹的收益主要在 C 类拍法，优先再做一轮承托和附雪后转向轨道两端。P6 尚未跑完整连续镜头。已验证起中止可渲染和静态重现，未据此判断动态质量。

**S51 · 枋上积白**　[同条件 Gable](../evidence/v3/S51/Gable.png) 下的双卷改成实心小额枋上收分的金枝，接住两边丹板，留出圆心周围的空隙，补钉头和压在檐枋外沿的雪唇。悬空感下降，青板稍显平整，右手卷尖有轻微断开感。保留，下一项是瓦雪的尖线。

**S52 · 沟与垄**　S51 梳齿太长、露瓦厚度不显、同排瓦色相近。按歇山网格横向第五列恢复垄顶位置并在坡上段叠加三层风蚀。[S52](../evidence/v3/S52/Gable.png) 右上由一排平行尖线变成几簇，但横枋下本来背风的瓦面大面积露出，下缘太尖，需再按坡向积雪。保留扰动，不采用全坡同强度。

**S53 · 背风留白**　S52 横枋下的瓦面裸露过多、雪尖细长、厚度过渡太平。侧坡按距横枋的距离减小风蚀，先挡下一片有弧线的雪，再让上部按垄顶方向增厚，微小起伏用 0.134 m 尺度的云噪声驱动实体位移。[同机位 S53](../evidence/v3/S53/Gable.png) 枋下积雪连续，主坡雪缘有分组，右下仍见平行瓦道，近景中央丝线细，保留当前结构，回到运动全景审查。

**S54 · 雁翼向东**　把 S53 的檐口带回西侧轨道，检查远景上缘的山线、近檐穿出画框的速度和纹样缩小后的样子。对照 [S50](../evidence/v3/S50/B-gallery-0084.png) 与 [S54](../evidence/v3/S54/B-gallery-0084.png)，腰檐仍有整条的瓦道，正脊下已有块状露瓦。新纹样主要改变近景山花的读色。对照 [第 1 帧](../evidence/v3/S54/B-gallery-0001.png) 与 [第 168 帧](../evidence/v3/S54/B-gallery-0168.png)，最前檐角向左下退出，三孔桥出现，主殿左侧留白收紧。网格轨道 23.62 m，速度峰值 5.01 m/s，固定焦距和曝光，沿程线段无命中，采样最近交点 67.19 m。保留此轨，960×540、10 主采样实渲三帧分别 40.04–44.94 秒，下步在运动最明显处试 1280×720、12 主采样。

[S54 · 独立恢复](snapshots/S54.json)　从 S20 重组 266,399,604 字节的离线工程，重跑 motionqa.py，逐一比较轨迹的全部字段，只有文件哈希随压缩形式改变。S05 至 S54 的 57 组目录共核对 251 张审片帧。检查的是文件完整性和参数关联，画面取舍见各轮图文。

**S55 · 雪粒的成像**　[原帧](../evidence/v3/S54b/B-gallery-0084.png) 中左侧殿檐前有一个带明显颗粒的长亮斑，红墙前有白色锯点，树间有更亮的离焦颗粒。先在 82–87 的短段看有无静止或跳帧，再做 84 帧单变量对比。先按深度遮挡后乘预乘 Alpha，仅雪粒通道过 2.2 px Gaussian。Blender 此版 Size 为二维，首次按三维赋值失败，已纠正。[S55 同帧](../evidence/v3/S55/B-gallery-0084.png) 檐前亮斑保持方向，边缘不再像散砂，墙面部分极小雪粒也损失了亮度，未模糊梁、瓦、窗棂。保留 S55。两张均为 1280×720、12 主采样、独立雪层 24 采样、3 次反弹、0.41 帧快门。各次并行作业共享 4 核，墙钟时间含资源竞争。

### 第十次复盘 · S51–S55

| 细部 | 前 | 后 |
|---|---|---|
| 构架与积雪 | ![](../evidence/v3/S50a/Gable.png) | ![](../evidence/v3/S53/Gable.png) |
| 风雪实帧 84 | ![](../evidence/v3/S54b/B-gallery-0084.png) | ![](../evidence/v3/S55/B-gallery-0084.png) |

裸露的整段木条已收口。S52 的横枋下过度风蚀在 S53 收回。S55 为风雪横移的制作底本，逐帧速度和对焦见[轨迹](../evidence/v3/S55/trajectory.json)。保留 S54 对比。渲染器由中间几个高速帧开始，复用已核对的 84 帧，按各帧回执续渲，再按帧号组装。下一项是晴雪长焦在两侧宫墙上的明暗分区和灯下近景的材质。

**S56 · 云隙**　S54 在雪天以斜墙组织画面，晴天[同批几何基线](../evidence/v3/S56a/A-rise.png) 的前门和侧翼直射过强、主殿略平、远院发白。先在 286 m 高度放只参与投影的半透明云层，按日光方向和 18 m 屋顶参考面做透光度渐变。噪声停在世界空间，不往成片贴色块。[S56](../evidence/v3/S56/A-rise.png) 近处由亮金压成冷灰，日光集中于殿和月台。[廊下](../evidence/v3/S56/C-window.png)和[题字](../evidence/v3/S56/C-plaque.png)变化小，前景暗部略闷。保留遮蔽策略，测试一条斜向光带。

**S57 · 光落金阶**　S56 前景闷、殿身被雾洗淡、两翼同亮。太阳升至 14.16°，光带偏向斜角，缩小角半径对应的光源尺寸，主殿前 453 m 内不加雾，降低冷天光亮度。对照 [S56](../evidence/v3/S56/A-rise.png) / [S57](../evidence/v3/S57/A-rise.png)，丹陛前的窄影与上方金檐读得更清，右院受光打破两翼对称。下半宫门仍沉暗，[C-window](../evidence/v3/S57/C-window.png) 柱漆偏红。中轴暂留 S57，试较低的侧逆光。

**S58 · 试逆光**　S57 侧廊朱漆夺色、灯格少层次、铜炉偏亮，换低角度侧逆光。对照 [A-rise](../evidence/v3/S58/A-rise.png)，东翼廊檐的亮边很薄，殿面三层台阶全转冷蓝，主次丢失，A 沿用 S57。[C-window](../evidence/v3/S58/C-window.png) 灯笼内部花纹和绢底首度明显，代价是近柱与铜炉变成剪影，保留为光照对照，近景另寻侧光。

**S59 · 御道归中**　S57 静态中轴太正，左右侧楼近边，无法预判末端宫门的裁切。把 S57 放到固定 76.38 mm 摄影机上，从右上斜向中轴推进，保持殿身在画幅上部。[1](../evidence/v3/S59/A-rise-0001.png) → [84](../evidence/v3/S59/A-rise-0084.png) → [168](../evidence/v3/S59/A-rise-0168.png) 中宫门沿画幅向右下滑，正殿稳定，前门券口下缘在最后已贴近底边。保留此路线，封面取中段。静态 S57 是 4 采样 2 反弹，轨道探针加了真实对焦、快门和 3 反弹，不据此评材质改善。轨迹 43.99 m，最近采样点 312.72 m，无相机线段交点。

**S60 · 檐下的光**　S57 柱身亮红、S58 炉身失去反射、近灯下丝线发暗。调至 −99.45° 侧光，降低直射强度，复看 [C-window](../evidence/v3/S60/C-window.png) 和 [C-plaque](../evidence/v3/S60/C-plaque.png)。这样铜炉和近柱各有一道亮边，灯绢有梅纹，匾额上方梁架却较暗。另看 [C-wick](../evidence/v3/S60/C-wick.png)、[C-flame](../evidence/v3/S60/C-flame.png)、[C-lintel](../evidence/v3/S60/C-lintel.png) 和 [C-rake](../evidence/v3/S60/C-rake.png)。前两张切到左灯，C-lintel 有明确的近灯，铜炉底部靠边，C-rake 的题字刚好被下檐压住。留 C-window 的前后关系与 C-lintel 的第一盏灯作为取景依据。匾额近景继续使用 S56 正面光。

### 第十一次复盘 · S56–S60

| 镜位 | 正面直射 | 云影斜照 | 逆光或侧光 |
|---|---|---|---|
| 中轴 | ![](../evidence/v3/S56a/A-rise.png) | ![](../evidence/v3/S57/A-rise.png) | ![](../evidence/v3/S58/A-rise.png) |
| 廊下 | ![](../evidence/v3/S56a/C-window.png) | ![](../evidence/v3/S57/C-window.png) | ![](../evidence/v3/S60/C-window.png) |

A 采用 S59 中段作为静帧，保留 S57 的光带。C 分开处理匾与灯，主运镜测试宫灯轻摆。B 最初 82–87 帧与[改后片段](../evidence/motion/S55/after.mp4)已逐帧核对，详见[时码与残差](motion.md)。下一项是廊下镜头两端的裁切、出画和光色，以及高分辨率下柱漆和横枋的真实感。

**S61 · 风动流苏**　S60 静灯缺少动势，首灯在左缘，炉脚贴框。六盏主灯用阻尼受迫单摆，按长度计算重力回复、提前 5 秒积分，六个子步，三帧一组可编辑旋转。灯下实光跟随，流苏用另一组受迫曲线驱动两个相反方向的形态键。初次校验给灯穗又加了 16 cm，与旧版宽度包络重复，边灯未过。改为逐顶点计算两极形态和角度下的水平扫掠包络，六盏的保守余量最小 15.47 cm。测试脚本曾引用构建目录的旧同名模块，已换用正式入口。重开后[逐帧检查](../evidence/v3/S61/trajectory.json) 1008 组悬点、姿态、弯曲和实光，实光相对计算位置的最大偏差在 0.25 mm 内。

[第 1 帧](../evidence/v3/S61/C-window-0001.png) 起幅能看到完整炉盖和柱础，[第 84 帧](../evidence/v3/S61/C-window-0084.png) 炉脚切到画幅外，[第 168 帧](../evidence/v3/S61/C-window-0168.png) 近灯被左边切去半盏，近处栏杆偏挤。保留摆动实现，放弃末端取景。

**S62 · 留灯**　末帧切灯、炉座出边、灰地空白。先把摄影机撤到廊外，横向留出一列进行遮挡，焦距调到 38.41 mm。同样的侧光、风摆、640×360、4 样、1/84/168 帧，比较 [S61](../evidence/v3/S61/C-window-0168.png) 与 [S62](../evidence/v3/S62/C-lantern-0168.png)，近灯从左缘回到左三分线，石座收进来，远处空间压缩少了一点。逐帧投影的灯包络与底座圆最差余量分别从左 −11.68%、底 −22.48% 到左 23.12%、底 3.84%，顶余量 6.18%。包络为静置近似，另看实拍风摆。留 S62，接着铺地。

**S63 · 扫雪路**　S62 地面一片粉灰，柱础和炉座贴地感弱，柱漆反光过整。优先处理近景地面。六排错缝石板，灰缝、微倒角、孔隙、干湿两档反射，依庇护与脚步范围改变表层高度，让石板从雪中露出。炉座外圈加风积，在扫痕边缘落碎雪。同轨同光 4 样下[中段](../evidence/v3/S63/C-lantern-0084.png)已能读到地面反射和向远处收拢的纹理，[尾帧](../evidence/v3/S63/C-lantern-0168.png)近段褐色稍深、路的两边太平行，保留结构。先看漆面，再破开路边。

**S64 · 柔漆**　近柱一条明亮硬带、石路偏棕、门扇暗面粘连。先保留柱形和灯光，只在朱髹材质叠加竖向刷痕、轻微凹凸与粗糙度变化，压低清漆权重。对照 [S63](../evidence/v3/S63/C-lantern-0168.png) 与 [S64](../evidence/v3/S64/C-lantern-0168.png) 的左一柱，亮带比原先宽、硬边消退，金箍和宫灯仍亮，代价是柱头阴影里的反射稍弱。4 样缩图不足以证明细纹表现，留待高清局部判断。

**S65 · 转折**　路的两边几乎平行、近处过棕、扫雪边和柱列少联系。让扫痕中心缓移，朝开间扩宽，湿润处之外提粗糙度、偏青灰。[前](../evidence/v3/S64/C-lantern-0084.png)和[后](../evidence/v3/S65/C-lantern-0084.png)固定机位、曝光、风摆、雪团种子与采样。雪边在左下有进退，露出石板缝，反射不再像一整条铜带，远处的暖色也淡了一点。首尾都看了，灯与炉座留在框内，留 S65。重新求值的 168 个位置行程 4.037 m，1/24 s 间隔的速度 0.095–0.850 m/s，曝光固定，投影余量与 S62 一致。

### 第十二次复盘 · S61–S65

| 旧末帧 | 改轨 | 新地面与漆 |
|---|---|---|
| ![](../evidence/v3/S61/C-window-0168.png) | ![](../evidence/v3/S62/C-lantern-0168.png) | ![](../evidence/v3/S65/C-lantern-0168.png) |

选择 S65 作为第三条片段轨道，另留 S56 匾额特写。灯、灯内光源、穗和摄影机各有真实运动，仍需连续复看亮边，防止低样本带来的闪点。A 和 B 已有远近序列，A 的高位镜头上半部层次偏匀，下面测试少量远近飞鸟是否能交代尺度与冬天空气，出现喧宾夺主则回 S59。

**S66 · 雁行试验**　S59 中轴上方的雾区层次均匀、对称较重、尺度依赖建筑。保留镜头和光线，先试七只灰雁。身体、颈喙、覆羽和分开伸展的初级飞羽用网格制作。每侧翼分肩、腕，周期错相，用十二个相对形态键表示一个拍翼周期，各自不同步。[84 帧](../evidence/v3/S66/A-rise-0084.png)左上檐边和翼尖相切，[117 帧](../evidence/v3/S66/A-rise-0117.png)队尾压到主殿翼角，[出画](../evidence/v3/S66/A-rise-0168.png)时右上仍留半只。姿态求值通过，末段根节点的自动缓入缓出带来 7.06–20.13 m/s 的不必要速度变化。保留振翼，不取此队形；移高、减只数、改匀速插值。

**S67 · 净空**　上轮的队尾擦檐、终帧切身、末段速度突变。取五只，用独立高度、相位和左右错距压缩队形，让其余时间留给建筑。根节点改线性插值，保持原有扑翼周期。对照第 [84](../evidence/v3/S67/A-rise-0084.png)、[117](../evidence/v3/S67/A-rise-0117.png)、[168](../evidence/v3/S67/A-rise-0168.png) 帧，画面上部能读到分开的两臂，尾雁从主殿上方通过，最后回到静空，代价是鸟与远处雾线偶有叠合。逐帧求值得到雁心入镜第 46–153 帧，最近 3.63 m，每秒 15.25–16.08 m，左右翼拍形系数一致。覆盖指标只跟踪身体中心。保留此版运动。

另查 [S65 首张 720p 试拍](../evidence/v3/S65/first-pass/C-lantern-0082.png) 时发现右下有台阶侧板下悬空，旧版序列停止续出，保留已验证回执。下一项先修实体，再回到 A 的雪面分区。
