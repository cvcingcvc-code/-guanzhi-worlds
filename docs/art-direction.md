# 可行走的江南与京华

镜头跟着人的脚走。玩家看清门槛、站到桥面、认出一盏灯，才有理由继续走。建筑骨架、构图与场景延续[原有创作方向](vision.md)，三维交互的逐轮校样见[开发记录](walk-iterations.md)。两处空间是当代创作，器物与服饰为叙事设计，不作断代、测绘复原或地方民俗证据。

## 画面约束

- 江南以湿青石、乌瓦和树荫为底。暖色集中在窗火、旅人的围巾与流动的油纸伞。人可以从背后、侧面或水面靠近，伞的内侧也要能看出伞骨、撑杆和滑环。
- 京华留出御道的开阔，檐下用暗部衬雪。先看承托关系，再看装饰。近处的柱脚、栏杆接缝和踏步不能靠大雾掩盖。红梅和月窗是判断前后关系的参照。
- 第一人称要看清材质、字与构造。跟随镜头中轮廓优先，屋角、树干和行人的伞不能堵住视线。移动时允许减少细节，停下阅读要恢复清晰度。拍照输出真实场景。
- 暖金标记留给故事。对话、界面与光效为当前动作服务。窗口不堆满提示，关掉导览能继续走。减弱动态时保留静态线索，玩家动作仍有反馈。

## 生活人物的第一张样片

| 机位 | 比较与取舍 |
|---|---|
| 西岸开场 | [空街](../evidence/walk/94-empty.jpg)到[有人经过](../evidence/walk/94-start.jpg)。操作者戴笠提灯，送伞人配蓝短褂、包袱和朱伞。伞面避开渡船与桥洞的主要轮廓 |
| 正面 | [早版](../evidence/walk/94-collar-old.jpg)领口断开、簪下缺发，伞杆逼近眼部。[第二次](../evidence/walk/94-collar.jpg)补围领、头发和持伞角度。脸部仍基于同一原创面部母型，后续不能靠替换衣色大量复制 |
| 侧面 | [桥上半蹲](../evidence/walk/94-low.jpg)到[自然站立](../evidence/walk/94-rest.jpg)。按分段腿长解算膝盖和脚底，坡上重心随地势降低 |
| 远近与动线 | [日暮望桥](../evidence/walk/94-dusk.jpg)、[登桥](../evidence/walk/94-climb.jpg)、[手机](../evidence/walk/94-mobile.jpg)、[桌面](../evidence/walk/94-web.jpg)。远处保留伞形和肢体，近处才建立完整面部和伞骨 |

## 复看

在 web 目录运行 `npm run resident:walk`，再以 `SIZE=390x844 LIGHT=dusk node walk/tests/people.mjs` 检查同组机位。`node walk/tests/lookbook.mjs` 复拍游戏内游览、茶房、桥下、雪院、前后身、夜色等十个尺寸。程序机位受控与用户实际操作分开留证。姿态取样、面数和视线遮挡检测只做辅助。低帧设备近距离交错、斜坡鞋底与窄屏对话仍需真机复看。

### 第 96 轮 · 扫雪人的手与重心

京华需要一个在做事的人。[御道原景](../evidence/walk/96-before.jpg)与[同机位加人物](../evidence/walk/96-now.jpg)。扫雪人的弯腰、回收、移步共用一根刚性扫帚。分别控制两肘和两个握点，扫的时候帚尖贴地，回程挑起。红褐外袍、毛帽和手套为当代创作，未指定官职和朝代。

[第一版](../evidence/walk/96-eye-old.jpg)上端穿过围领。先把手向前伸，数值检查仍可能擦过帽子。再把帚头移近，复查[侧面](../evidence/walk/96-eye.jpg)和[手套](../evidence/walk/96-grip.jpg)。以 1980 组姿势查手腕和柄轴，另用两个包围球检查肩颈和头部。相对两个球体的最小间距约 9.8 和 7.6 厘米。这是动作轨迹抽样，未做全身布料碰撞。开场人物原被[左灯遮住](../evidence/walk/96-old.jpg)，改在[右前方开始扫](../evidence/walk/96-start.jpg)。[夜色近景](../evidence/walk/96-night.jpg)仍需真机查暗部。

### 第 114 轮 · 乌篷渡白鹭

[折翼前](../evidence/walk/114-fold-before.jpg)与[收翼后](../evidence/walk/114-fold.jpg)。制作时给上臂补圆肩、颈部以四个关节连续放样，初级与次级飞羽分别随腕、前臂重叠，趾尖压在同一木桩上。[受灯过强](../evidence/walk/114-late-before.jpg)与[降低近灯补光](../evidence/walk/114-late.jpg)。飞离水面后才补冷光，[起飞](../evidence/walk/114-lift.jpg)、[掠桥](../evidence/walk/114-bridge.jpg)、[落桩](../evidence/walk/114-touch.jpg)来自可走位置的受控镜头，不是用户操作证据。

[靠近时](../evidence/walk/114-slow.jpg)、[船尾实拍](../evidence/walk/114-ahead.jpg)、[船头实拍](../evidence/walk/114-eyes.jpg)是正常操作。按移动速度触发，不出现多余按钮。只有江南有这一只白鹭，属于原创环境叙事。不可将它解释成张继笔下的乌啼。

### 115 · 舷灯、水纹和视线

[笼罩船头的旧构图](../evidence/walk/115-hull.jpg)挡住了近水，灯与船篷移到[右缘](../evidence/walk/115-river.jpg)，中部留给三个距离的水纹。波纹受真实深度遮挡，点击目标单独计算，短横屏压缩连线，保留 45 像素高的控制。无三维时以[金线图示](../evidence/walk/115-paper.jpg)标出桥、舟和水路，不用静帧假扮实船。

### 第 120 轮 · 走动与停稳时的光

从测试里的同一位置看，移动时殿前大块冷色积雪偏黄，茶寮桌面发橙，夜船人物轮廓压暗。改为按时段统一日光、环境光、灯区高度和薄雾颜色。水面倒影单独绘制，运动中的衣衫、积雪、湿石仍在一份表面程序内。保留近看与取景的完整着色。

|机位|旧运动|新运动|停稳参照|
|---|---|---|---|
|承霁殿前|[初](../evidence/walk/120-court-old.jpg)|[今](../evidence/walk/120-court-new.jpg)|[停](../evidence/walk/120-court-rest.jpg)|
|临水茶寮|[初](../evidence/walk/120-tea-old.jpg)|[今](../evidence/walk/120-tea-new.jpg)|[停](../evidence/walk/120-tea-rest.jpg)|
|桥下夜船|[初](../evidence/walk/120-bridge-old.jpg)|[今](../evidence/walk/120-bridge-new.jpg)|[停](../evidence/walk/120-bridge-rest.jpg)|

[小屏横持前](../evidence/walk/120-wide-old.jpg) / [后](../evidence/walk/120-wide.jpg)，[夜梅前](../evidence/walk/120-plum-old.jpg) / [后](../evidence/walk/120-plum-new.jpg)。近看树干、木纹与叶片边缘仍会随动态分辨率和距离变化，站定后纹理较丰富。转向速度和可复查口径见[性能](performance.md)。

## 第 121 轮 · 走近时，主人抬眼

从[旧机位](../evidence/walk/121-before.jpg)进门先看见斗笠和一张空桌。现在从[玩家肩后](../evidence/walk/121-greet.jpg)看主人低头转盏，走近才抬眼。竹窗为背光，主人戴扎巾，着交领短衣和围裙，双手托盏。人物、服饰、釉色和奉茶情节均为原创设计，由代码建模，未据此断定古代茶寮的陈设与礼仪。

- [初稿](../evidence/walk/121-early.jpg)手部悬空、领口截断。以同一只碗为手腕目标，肘部折向两侧，领带顺着胸前曲面走，在碗里补映光与汤花。[近看](../evidence/walk/121-face.jpg) / [门外](../evidence/walk/121-far.jpg) / [侧夜景](../evidence/walk/121-lights.jpg)。双手为风格化指形，没有逐指抓握模拟。
- [横屏标签挡脸](../evidence/walk/121-label.jpg)后，将头部投影作为标牌避让区。[修正后](../evidence/walk/121-open.jpg)再校准读前和读后宽度。保留实际碰撞、行走目标和脚下位置。
- 以前煮完[回到游境](../evidence/walk/121-back.jpg)。现在可以选近看奉茶，切到本人眼高后仍可控制方向和[放大](../evidence/walk/121-zoom.jpg)。[360](../evidence/walk/121-small.jpg) / [390](../evidence/walk/121-serve.jpg) / [横持](../evidence/walk/121-land.jpg) / [电脑](../evidence/walk/121-desk.jpg)。仍保留关闭和重煮。从京华[回看](../evidence/walk/121-replay.jpg)时不跳场景。

## 第 122 轮 · 看得见汤与沫

[旧锅边](../evidence/walk/122-old.jpg) / [分盏入口](../evidence/walk/122-pot.jpg)。茶勺移向玩家选择的茶盏，再倾斜送出茶汤。[斟入](../evidence/walk/122-ladle.jpg)时液面随勺数上升，漆盘、足圈、不同釉色让三席易辨。第一稿的[白点](../evidence/walk/122-early.jpg)像颗粒，端盏后还与桌上其余两只[几乎平齐](../evidence/walk/122-prev.jpg)。将汤花改为沿碗边聚散的纹理和小泡，单独调低茶汤高光。[三勺](../evidence/walk/122-half.jpg) / [先给过客](../evidence/walk/122-guest.jpg)。勺、液面、汤花是实时几何和程序纹理，流线是动画近似。

[1920](../evidence/walk/122-desktop.jpg) / [平板](../evidence/walk/122-tablet.jpg) / [844 横屏](../evidence/walk/122-wide.jpg) / [667 小横屏](../evidence/walk/122-low.jpg) / [360 轻量](../evidence/walk/122-small.jpg)。底部保留锅边和游境入口，遇到设备不支持时以带份数的平面图继续。

## 第 123 轮 · 哪一盏先递出

[原来统一的青盏](../evidence/walk/121-zoom.jpg)变成玩家刚才选中的一盏。[家人](../evidence/walk/123-cup0.jpg) / [过客](../evidence/walk/123-cup1.jpg) / [自己](../evidence/walk/123-cup2.jpg)分别对应青、白、蓝三种釉色。三处为 390×844 同机位近看，操作员统一分成 5、2、5 份汤花。高精度网格的泡沫按首盏的份数疏密排列。颜色并非古代礼制含义，远景只保留釉色和汤面。用同一网格中的材质颜色和现有骨架承接选择，不为每个客人再建一个人物。

选择页的[原底栏](../evidence/walk/122-guest.jpg)与[现底栏](../evidence/walk/123-offer.jpg)。进入奉茶、保存和返回锅边是分开的三个操作。[手机茶记](../evidence/walk/123-phone.jpg)可展开看六勺顺序，[桌面回读](../evidence/walk/123-desk.jpg)同时给出人物选择、原典和当代问题。

## 第 124 轮　提起茶盏也能看清一圈浮沫

|同机位 · 家人先接茶，1280 × 800|改动|
|---|---|
|[原有材质](../evidence/walk/124-original.jpg)|盏中光点与茶色相间，茶汤仍能看清|
|[快速初稿](../evidence/walk/124-highlight.jpg)|斜对灯光时液面中上部发白，吞掉细泡|
|[恢复液面反射强度](../evidence/walk/124-corrected.jpg)|保留釉面反光、木纹和泡沫，降低液面掠射反光|

在 web 目录对三种独立构建运行 `PLATE=1 SIZES="1280x800 844x390 360x740" npm run share-tea:walk`。以未再压缩的器物区 PNG 对读，各状态和尺寸共 [13 组](../evidence/walk/124-images.json)。上图初稿相对旧版每通道平均绝对差为 2.666 / 255，校正后 0.653。任一通道相差超过 32 的像素由 5276 减至 14。仍有纹理抗锯齿与光照差异，不要求像素完全一致。另查[空盏](../evidence/walk/124-open.jpg)、[过客](../evidence/walk/124-guest.jpg)、[窄横屏](../evidence/walk/124-low.jpg)，动态下复走倒茶、收勺和奉茶。

## 第 125 轮 · 让书页及时出现

| 现场操作 | 旧绘制路径 | 保留的改法 |
|---|---|---|
| 抬起书匣的盖子 | [改前](../evidence/walk/125-box-a.jpg) | [改后](../evidence/walk/125-box-b.jpg) |
| 展开缇萦的一段话 | [改前](../evidence/walk/125-letter-a.jpg) | [改后](../evidence/walk/125-letter-b.jpg) |

逐页看书封金边、字向、纸纤维和抽屉暗部。继续转动[交换书目](../evidence/walk/125-cards.jpg)、[调换题签](../evidence/walk/125-title.jpg)，再到[大屏展卷](../evidence/walk/125-wide.jpg)。原先的章刻、印迹、观察角度和转动方式都保留。这里的目标是少等，图像质量由并列图复核，不承诺各后端像素相同。扫过的 11 档中，[568 横屏书匣](../evidence/walk/125-short.jpg)和[书卷](../evidence/walk/125-short2.jpg)初看只露出标题，能滚到内容但提示不够，需改善。

## 第 126 轮 · 入口先交代这一趟去哪里

从问境选定雪夜后，[原先又问要走哪条线](../evidence/walk/126-before.jpg)。改为[先看水路与三站动作](../evidence/walk/126-after.jpg)，再[决定要不要自己掌橹](../evidence/walk/126-cta.jpg)。不先公布王子猷的答案。[换旅程](../evidence/walk/126-switch.jpg)仍能看原来的三线图。

[1440 桌面](../evidence/walk/126-wide.jpg) / [568 横屏](../evidence/walk/126-compact.jpg) / [同宽放大字体](../evidence/walk/126-type.jpg)。窄横屏压缩站点之间的空白，桥景顺着标题拉开，主按钮与标题分栏。[引路](../evidence/walk/126-resume.jpg)与[抵达](../evidence/walk/126-ashore.jpg)明确区分。复核轻量版发现已站在渡口时[仍显示听雨桥](../evidence/walk/126-map-a.jpg)，修为[最近可读地点](../evidence/walk/126-map-b.jpg)，路上显示所属游境。

## 第 127 轮 · 小横屏也能边看边选

| 568×320 | 原先只能看到题头 | 现在能直接操作 |
|---|---|---|
| 家书 | [书匣](../evidence/walk/125-short.jpg) | [按下一步开匣](../evidence/walk/127-box.jpg) · [选谁守书](../evidence/walk/127-tea.jpg) |
| 记史 | [上书](../evidence/walk/125-short2.jpg) | [展读](../evidence/walk/127-letter.jpg) · [写下改过的追问](../evidence/walk/127-scroll.jpg) |

左侧器物与关闭键固定，拇指可以转动、点题签。上下来回读右侧的文字时，器物保持在同一高度。初稿的「虚构借景」[最后一字挤到下一行](../evidence/walk/127-bad.jpg)，现独立成行，动作提示也优先保留词组。模拟屏幕两侧各 36、底部 18 像素不可用，文字再放大 25%，对照[理书](../evidence/walk/127-cards.jpg)、[选段](../evidence/walk/127-read.jpg)、[滚到最下](../evidence/walk/127-decision.jpg)与[轻量十户](../evidence/walk/127-ink.jpg)。较长的题目仍需滚动。普通[竖屏](../evidence/walk/127-family.jpg)和[电脑](../evidence/walk/127-1280.jpg)保留原来的布局。

## 第 128 轮　把读者的决定留在答案里

同一条交接顾虑的[旧排序](../evidence/walk/128-start-before.jpg)和[新排序](../evidence/walk/128-start.jpg)。取舍在于让「或许」只表示推荐，不替来访者选。改成英文短读后，原来[回到了选题](../evidence/walk/128-lost.jpg)，现在[保留原问题和学生任务](../evidence/walk/128-kept.jpg)，先读原字或进入[家书三站](../evidence/walk/128-begin.jpg)。[桌面](../evidence/walk/128-desk.jpg)借景也随选择保持。截图采用测试语句，无真实用户提问。

## 第 129 轮　带着自己的读法去访戴

同一条水路，原先从两个不同问题进来，[三个动作和标题完全相同](../evidence/walk/129-identical.jpg)。现在可以在[再出发](../evidence/walk/129-step.jpg)和[何为抵达](../evidence/walk/129-distance.jpg)间切换，观察顺序也会换。原问不放在游戏标题上。首稿还[提前露出猜题选项](../evidence/walk/129-spoiler.jpg)，换成[先登舟](../evidence/walk/129-play.jpg)，也可[自己展开](../evidence/walk/129-optional.jpg)。旧入口保持原状。

同样在水上留下钟声，从船边来，玩家在[拉开距离](../evidence/walk/129-echo.jpg)，从桥外来，玩家在[靠近船身](../evidence/walk/129-meaning.jpg)。[对读](../evidence/walk/129-compare.jpg)与[下一步的回望](../evidence/walk/129-resume.jpg)都是当代提问。以上为本轮轻量模式截图。水纹用于比拟诗意，不代表声学测量。

## 第 130 轮　提问时页面还在载入

见[键入](../evidence/walk/130-writing.jpg)、[旧版载完变空](../evidence/walk/130-blank.jpg)、[成稿保留输入](../evidence/walk/130-kept.jpg)。桌面端脚本未到时[标题曾落在浅色底上](../evidence/walk/130-loading-old.jpg)。以样式表指定默认渡口背景，等待提示改放在示例位置，[读本就绪前](../evidence/walk/130-loading.jpg)能先写下问题。保留[加载失败后的双语重试](../evidence/walk/130-retry.jpg)及清空提醒。离开再[返回本页](../evidence/walk/130-back.jpg)，旧提问不留。

## 第 131 轮 · 让门前的灯光出现在窗下

同一次静候，在听雨桥选了水上。过去到了照雪梅，只有梨花、白蝶和碎玉，读不出前两站的人与声。现在把相应的两枚候选词放在左列，留给玩家决定是否合用。题句下方点明来处，右侧可以换回咏雪词。自行题写仍可独立进行。它们都与古籍分开署名。

| 重走条件 | 之前 | 本轮观察 |
|---|---|---|
| 再出发，静候，水上，390 × 844 | [满天碎玉落满阶](../evidence/walk/131-old.jpg) | [灯下微雪落清波](../evidence/walk/131-new.jpg)，[自行题写](../evidence/walk/131-draft.jpg)，[重开笺页](../evidence/walk/131-out.jpg) |
| 何为抵达，赏景，水上，1280 × 800 | [相同词库](../evidence/walk/131-look.jpg) | [岸边轻雪落清波](../evidence/walk/131-desk.jpg)。打样时发现「桥头落雪」和「落清波」重字，重新检查所有上下半句 |
| 568 × 320，轻量画面 | [试版只看见窗景](../evidence/walk/131-overflow.jpg) | [左右并置](../evidence/walk/131-wide.jpg)，窗下放返回按钮，右半保留六个词与落笔。辅助文字仍可辨读，触控大小见[测量](../evidence/walk/131-layout.json) |

这些页面来自 Chromium 轻量浏览。器物窗口有独立画面，图中背景不作现场三维摄影证据。应用内的横竖版笺图均在导出画布内逐字核对。

## 第 133 轮 · 能从英文读本走回图中吗

[原页面](../evidence/walk/133-old.jpg)右侧英文而左侧仍为中文。[同一篇复看](../evidence/walk/133-new.jpg)将英文标题、关系、检索、索引限制和目标入口同步切换，保留引文字形与中文编审记录。手机上不用翻到材料底下才能切换。长篇名放在上面，下方三行各呈现两类关系。[360 竖屏](../evidence/walk/133-view.jpg)与[两处同音阁名](../evidence/walk/133-names.jpg)可核对。

第一次两列排法中，三个连接点仍伸出按钮。改用右栏单侧连线后复查图心与节点。第二次，Tianyi 链接未达到 44 像素宽，扩大触区并写清 Tianyi reader。第三次检查发现输入框本身没有溢出，示例文字却在 150% 字号下被截断。将[原示例](../evidence/walk/133-tip-old.jpg)缩为[可以查到的短词](../evidence/walk/133-tip.jpg)，并单独量提示字宽。

### 第 134 轮 · 在答案页也能切换语言

| 667 × 375 触屏模拟，茶寮答对后 | 左栏单独保留标题和下一步 |
|---|---|
| ![试版里活动入口盖住了标题](../evidence/walk/134-old.jpg) | ![改版后标题完整，右侧正文可独立滚动](../evidence/walk/134-new.jpg) |

[直屏进故事](../evidence/walk/134-ask.jpg) · [568 宽击缶](../evidence/walk/134-short.jpg) · [切回中文](../evidence/walk/134-words.jpg) · [桌面选另一项](../evidence/walk/134-desk.jpg) · [缺少英文资源](../evidence/walk/134-retry.jpg)。小横屏把入口留在图上，右侧保留原文、书目和选择。取消遮住下方文字的悬浮条，印章右侧留出倾斜后的真实宽度。缩略图为本地浏览器实拍。

### 第 135 轮 · 小横屏的器物和双语操作

| 568 × 320 旧版排法配上英文稿 | 同样的茶席、器物与分法 |
|---|---|
| ![只能看见碗和问题，分盏操作在屏幕以下](../evidence/walk/135-old.jpg) | ![图和提示在左，碗与问题在右，底部可选是否保存](../evidence/walk/135-new.jpg) |

[三沸后](../evidence/walk/135-fire.jpg) · [汤花不匀](../evidence/walk/135-quote.jpg) · [确认覆盖](../evidence/walk/135-change.jpg) · [六勺回读](../evidence/walk/135-note.jpg) · [初次击缶](../evidence/walk/135-wrong.jpg) · [完成记事](../evidence/walk/135-drum.jpg)。以上是轻量模式的可操作示意图。器物继续独立接收拖动，小屏上的提示和动作跟着人读的方向排列。英文回顾分两排，每排三勺，避免人名挤断。

### 第 136 轮 · 给失败留一个能用的出口

| 390 宽，英文分包第一次返回 503 | 同样断开，只等读者点一次 |
|---|---|
| ![旧版禁用英文入口](../evidence/walk/136-old.jpg) | ![保留中文并给出重试入口](../evidence/walk/136-new.jpg) |

[恢复后仍有中文原文](../evidence/walk/136-yes.jpg)。家书不再要求从行记重找，[旧提示](../evidence/walk/136-before.jpg)换成[就地恢复](../evidence/walk/136-retry.jpg)，仍按[各自的选择](../evidence/walk/136-after.jpg)排列。

| 568 × 320 试版，错误提示贴底 | 同尺寸同配置，提示移到动作旁 |
|---|---|
| ![错误提示抵住弹窗底边](../evidence/walk/136-parent-old.jpg) | ![提示在左，重新连接在右](../evidence/walk/136-parent-new.jpg) |

连上后[恢复导读和说明](../evidence/walk/136-parent-finish.jpg)，仍等用户主动预览。[桌面网页接入](../evidence/walk/136-desk.jpg)沿用左侧常驻选择，窄屏才用下方入口。

### 第 137 轮 · 来宾选的语言跟到故事

| 390 × 844 旧版，英文提示直接指向壶边 | 新版先问没有计时器怎么办 |
|---|---|
| ![原导读](../evidence/walk/137-before.jpg) | ![来宾先看问题](../evidence/walk/137-now.jpg) |
| ![到场后突然出现中文](../evidence/walk/137-cn.jpg) | ![到场后延续英文提问](../evidence/walk/137-en.jpg) |

[茶寮练习](../evidence/walk/137-tool.jpg) · [改选中文](../evidence/walk/137-zh.jpg) · [360 宽东廊](../evidence/walk/137-turn.jpg) · [桌面击缶](../evidence/walk/137-drum.jpg)。轻量示意图与三维证据分开。截图发现[嵌入小横屏](../evidence/walk/137-embed.jpg)在外页留出侧栏后，游戏实际宽 453，锅和按钮要分屏找。另查 342 × 597 的实际内页。

## 第 138 轮 · 侧栏挤掉了锅

嵌入外页保留带团人需要的暂停与改选。568 × 320 的内页实际只有 453 × 320。原来点完舀水，自动滚到按钮，下一步加茶时锅在画外。现在把器物留在左侧，右边只放这一步要读和做的事。竖屏收紧的是托盘、说明与留白，继续露出回读和退出。下面是同尺寸同进度的轻量版。

| 原画面 | 调整后 |
| --- | --- |
| ![原嵌入页操作后](../evidence/walk/138-original.jpg) | ![嵌入页操作后仍能看到气泡](../evidence/walk/138-now.jpg) |
| ![453 宽初态缺少动作](../evidence/walk/138-old.jpg) | ![舀水与锅同屏](../evidence/walk/138-new.jpg) |
| ![342 宽回读在下面](../evidence/walk/138-up.jpg) | ![回读、再击与史料都可见](../evidence/walk/138-fix.jpg) |

[440 宽故事](../evidence/walk/138-story.jpg)保留标题、双语切换与进入器物的邀请。长文右栏可滚读，关闭键只占首行附近的空间。另看[320 宽止沸](../evidence/walk/138-mini.jpg)、[三倍像素比先奉行人](../evidence/walk/138-touch.jpg)、[换到大屏仍选中行人](../evidence/walk/138-after.jpg)。第一版把重置和关闭挤到一处，缩短竖屏后又发现器物与关闭相碰。现在分别给标题与出处留位。

## 第 139 轮 · 看到慢帧时能同时看到这一档画质

[原读数](../evidence/walk/139-before.jpg) · [补上实际画面尺寸和长间隔](../evidence/walk/139-after.jpg) · [展开统计](../evidence/walk/139-more.jpg)。单独列样本少的情况，设备类型由测试者自述。图中读数来自不同负载，只比较信息排列。

| 568 × 320，按钮在下方 | 同尺寸，左读右存 |
| --- | --- |
| ![纵向排列](../evidence/walk/139-short.jpg) | ![并排显示](../evidence/walk/139-landscape.jpg) |

[展开详情](../evidence/walk/139-details.jpg)可以在左侧单独滚读。把“浏览器模拟”和“首次内容绘制”各自留在整行。退出后不再显示工具。

### 第 140 轮 · 伞下能问路

| 现场 | 早先的实图 | 现有行为 |
|---|---|---|
| 江南同一人，去桥或喝茶 | [去桥](../evidence/walk/140-old.jpg) · [茶寮](../evidence/walk/140-oldtea.jpg) | [指北](../evidence/walk/140-now.jpg) · [转向西北](../evidence/walk/140-tea.jpg)。手、袖、脚跟和伞一起动，停稳时回望来人 |
| 扫雪人，横向空间 | [原先](../evidence/walk/140-oldice.jpg) | [东廊](../evidence/walk/140-day.jpg) · [梅下](../evidence/walk/140-plum.jpg)。腾出靠近去处的一只手，另一只手扶住扫帚 |
| 桌面 | [回复遮脚](../evidence/walk/140-oldpc.jpg) | [让开双脚](../evidence/walk/140-pc.jpg) · [另一境](../evidence/walk/140-icepc.jpg)。回复靠右，镜头向左留位，避开近处的白鹭 |
| 第一人称 | [伞太高，关掉后无法再问](../evidence/walk/140-cant.jpg) | [脸旁可点](../evidence/walk/140-call.jpg) · [对答](../evidence/walk/140-eye.jpg) · [扫雪人](../evidence/walk/140-reply.jpg)。先找伞顶，画外再找脸，仍尊重遮挡 |
| 小横屏、画卷 | [早期试转](../evidence/walk/140-turn.jpg) | [568 宽](../evidence/walk/140-short.jpg) · [画卷实图](../evidence/walk/140-paper.jpg)。画卷沿用方位和文字，无三维肢体 |

首轮试转角度过大，伞面出画且只能看背影。试转图与小横屏窗口不同，仅供过程复核。收窄到 1.36 弧度，分两次抬脚，移回视线。近处仍能看见两位居民共用的圆厚领巾，遮住了交领的折线。后续看不同天气、服饰与人物身份的区分度。

### 第 141 轮 · 解释访客在问什么

| 场景 | 修改前 | 修改后 |
|---|---|---|
| 说完接班问题，补充孩子要离开家乡 | [误判为乡愁](../evidence/walk/141-legacy.jpg) | [优先问是否给孩子选择空间](../evidence/walk/141-choose.jpg)，保留另外四种读法 |
| 英文问寄存 | [推荐藏书](../evidence/walk/141-luggage.jpg) | [说明信息范围和核实渠道](../evidence/walk/141-visit.jpg)。有故事和订票两个需求时[只引向有出处的部分](../evidence/walk/141-ticket.jpg) |
| 已到门前又折返 | [资料外](../evidence/walk/141-depart.jpg) | [先问去留](../evidence/walk/141-arrive.jpg)，自己确认再看出处 |
| 书店倒闭后重新出发 | [桌面泛问](../evidence/walk/141-oldpc.jpg) | [同机位给出类比并说明局限](../evidence/walk/141-restart.jpg) |

[两项要求](../evidence/walk/141-dual.jpg)中，主线进入雪夜，另一个明确点过的主题标成「你也提到」。[换英文仍是家庭同行](../evidence/walk/141-parent.jpg)。[改问茶事](../evidence/walk/141-switch.jpg)后已排除方向从备选中消失。

### 第 142 轮 · 一件衣服怎样搭上肩

两位路人原先共用厚而圆的披肩。近看像脖颈上的硬环，既挡住交领，也难看出雨城和雪城的区别。测试固定人物、光照、机位和镜头倍率，浏览器正常绘制原场景。设计为虚构人物服务，不能用作服制考证。

| 同一机位 | 先前 | 初试 | 调整后 |
|---|---|---|---|
| 江南，390 × 844 | [圆领盖住内层](../evidence/walk/142-r0.jpg) | [上襟直断在锁骨前](../evidence/walk/142-r1.jpg) | [薄衬与两道连续的衣边](../evidence/walk/142-r2.jpg) |
| 京华，390 × 844 | [肩巾近似硬壳](../evidence/walk/142-s0.jpg) | [俯身时红衣穿出冬巾](../evidence/walk/142-s1.jpg) | [交叠的冬巾绕过肩头](../evidence/walk/142-s2.jpg) |

- 江南的薄衬由 10 层不等高环面组成，前低后高。两边各有 8 道截面，沿原有的交领走向折入颈后。查看[侧面](../evidence/walk/142-side.jpg)、[递伞动作](../evidence/walk/142-work.jpg)、[回到游客面前](../evidence/walk/142-close.jpg)。
- 京华把前胸下垂的重量留给冬巾，下摆与上沿向两侧交错。前片按朝向的余弦改变垂量，背后收短，肩线逐层升高。查看[扫雪](../evidence/walk/142-sweep.jpg)和[停下](../evidence/walk/142-ice.jpg)。同一条件下远景和被裁去的人物截图与旧版逐字节相同。

## 第 143 轮 · 近身也能读出第一步

430 × 932，扫雪人，第一人称，先问东廊再问梅树。手是否伸到画面外比构图里多一只脚重要。

| 原来 | 现在 |
|---|---|
| ![左手指向屏外](../evidence/walk/143-crop.jpg) | ![手套、面部与脚都进框](../evidence/walk/143-uncut.jpg) |
| ![中间版 360 宽 2.3 倍，退出后问路贴在额头](../evidence/walk/143-brow.jpg) | ![同样的缩放，文字下移](../evidence/walk/143-below.jpg) |

沿用相遇时的眼位。交谈期间根据肩部外的手臂活动范围、近大远小与答话区域，临时调整视角和画面中心。两次答话之间不追着手来回摆。退出后恢复原放大倍数，根据投影头高避让。横屏最窄时人有些小，平板下摆和扫帚尖仍可能落到答话框后。不给回答加图形替身。

[江南竖屏](../evidence/walk/143-rain.jpg) · [568 × 320](../evidence/walk/143-side.jpg) · [平板](../evidence/walk/143-tablet.jpg) · [宽屏](../evidence/walk/143-desktop.jpg) · [真实模型顶点投影](../evidence/walk/143-poses.json) · [缩放恢复操作](../evidence/walk/143-zoom.json)

## 第 144 轮 · 热饭放多近

[旧入口](../evidence/walk/144-old.jpg)沿用原有史传问答。[新入口](../evidence/walk/144-in.jpg)可先试一碗饭，也能直读原典。屋檐下没有替陌生人设定一句回答。只让客人决定自己离对方多近。以下均为运行时画面。

| 第一稿，另一双筷子被碗挡住 | 改用靠前的两副碗筷 |
|---|---|
| ![初次共坐](../evidence/walk/144-alpha.jpg) | ![同一机位尺寸调整桌面](../evidence/walk/144-middle.jpg) |

[先问一声](../evidence/walk/144-near.jpg) · [一起吃](../evidence/walk/144-both.jpg) · [留出距离](../evidence/walk/144-away.jpg) · [原文和个人选择](../evidence/walk/144-proof.jpg) · [纸上示意](../evidence/walk/144-fallback.jpg) · [离开后](../evidence/walk/144-back.jpg)。

同一河岸、竹篮与光照。用三维近景摆一张临时矮桌，桌上有空陶碗、釉碗、编席、米粒、箸、木盖。沿桌面滑，左端留一双、中间摆两双、另一端加盖。投影算出拖动的起止点。桌面没有独立的 WebGL 实例，退出收起。纸上版也可拖动，明确标示意。桌面和动作都是当代设想，不能当作饮食史、器物断代或漂母事迹的物证。

## 第 145 轮 · 小横屏也能把图和留存信息放一起

| 568 × 320 老布局 | 568 × 320 新布局 |
|---|---|
| ![两个操作折到下面](../evidence/walk/145-cropped.jpg) | ![一屏可读并可走](../evidence/walk/145-short.jpg) |

长横屏把纪念笺、留存情况和出口分列。竖屏保留大图，状态字号从 13 调为 15。试测[阻塞回执复现](../evidence/walk/145-old.jpg)、[等候](../evidence/walk/145-wait.jpg)、[已存](../evidence/walk/145-done.jpg)、[重置后不确认](../evidence/walk/145-expire.jpg)、[三维游玩返回](../evidence/walk/145-real.jpg)。

### 第 146 轮 · 留下饭碗的位置

在浣纱埠看完引文再决定是否记下。空碗旁、同桌、独处都有各自的当代问题。第一盏茶也已留下时，行记依两次选择问一句，保留重新选择的余地。两种顺序都由玩家决定。原典在独立引文框中，不把这两顿饭茶说成同一时代发生的事。

| 568 × 320 重新读，禁用存储 | 同一滚动位置处理后的正文 |
|---|---|
| [![关闭按钮挡到行末](../evidence/walk/146-before.jpg)](../evidence/walk/146-before.jpg) | [![关闭按钮移至图文分界](../evidence/walk/146-after.jpg)](../evidence/walk/146-after.jpg) |

展开[一茶一饭](../evidence/walk/146-pair.jpg)，仍可以回到故事取景。要更换时先[核对上次的摆法](../evidence/walk/146-replace.jpg)。若另一页已改动，提供[返回行记](../evidence/walk/146-stale.jpg)。小横屏图文分栏都为关闭控件留出净空。

### 第 148 轮 · 伞缘与二次问路

长测转身时一条红色遮住了半个身子。最初推测是船桨。重载同一位置，取实际行人的三角形投射，复现伞沿与伞骨。过去只考虑到路人的胸口，镜头可能还在伞下。现在按手柄的姿态求镜头到人物与伞面所占短圆柱的交点。目标是让人和道具同进同出，避免只剩一把伞。近遮挡时整位路人和影子暂不画，离开后恢复，人物行走状态不变。进出边界留有差值，仍可能看到突然显隐。

| 同机位原图 | 此轮复验 |
|---|---|
| [![手机穿伞](../evidence/walk/148-parasol.jpg)](../evidence/walk/148-parasol.jpg) | [![手机转身](../evidence/walk/148-pier.jpg)](../evidence/walk/148-pier.jpg) |
| [原电脑画面](../evidence/walk/148-covered.jpg) | [同角度的渡口](../evidence/walk/148-free.jpg) |
| [第三人称局部出画](../evidence/walk/148-edge.jpg) | [保持 2.3 倍缩放与交谈距离](../evidence/walk/148-both.jpg) |
| [短横屏缺少问路](../evidence/walk/148-crowd.jpg) | [568 × 320](../evidence/walk/148-recall.jpg) 与 [440 × 320](../evidence/walk/148-small.jpg) |

调节跟随镜头角度与越肩距离，计算余量让两个人都在画面里。对话框不强制回到初始倍率。问路优先放在伞上，放不下再找离说话人最近、躲开脸、斗笠、路线提示和故事标记的空白。第一人称保留原来的应答构图。

### 第 149 轮 · 顶栏触碰区

[320 宽原位置](../evidence/walk/149-before.jpg)到[保留小圆边框的可点击范围](../evidence/walk/149-tiny.jpg)。顶栏六键都保留至少 44 × 44 CSS 像素，计数没有丢。缩小图形与扩大热区分开做。横屏的[漏点现场](../evidence/walk/149-miss.jpg)和[单触打开切境](../evidence/walk/149-menu.jpg)来自真实触摸模拟，姿态随操作而变。[事件证据](acceptance.md)能区分收到了抬手、收到浏览器点击和真正打开选单。

## 第 150 轮 · 一茶一饭，带走自己摆的席

[首稿 440 × 320](../evidence/walk/150-old.jpg)　[同尺寸大字版](../evidence/walk/150-read.jpg)　[手机竖屏](../evidence/walk/150-size.jpg)

原来两次选择只能在行记里读。各自记下后，在江南行记展开「一茶一饭」，可制成一页。图占上方一段，六个小碗按实际分茶顺序排列，点的数量表示每勺汤花。分完才选先给谁。古文与释义留墨色，自己的动作赭红，末尾留一个可以带回课堂的问题。窄屏不用猜小字，点「大字读笺」就地换成可滚动的文字，仍能切换语言或取回原图。

[同坐与家人](../evidence/walk/150-share.jpg)　[留出空位与自己](../evidence/walk/150-me.jpg)　[同一空位的示意图](../evidence/walk/150-key.jpg)

三维用本次游戏的江南场景与碗的位置重新拍摄，屏幕注明「三维重取景」。没有截存玩家当时的画面。京华、轻量模式或桌面模型不可用时，按同一位置画平面示意。两地是策展联读。漂母与韩信的故事、陆羽的文字不在同一时代。桌上陈设、数勺与递杯是当代创作。

## 第 151 轮 · 一行读完主要操作

[960 × 540 试录](../evidence/walk/151-start.jpg)　[修复后同机位](../evidence/walk/151-river.jpg)　[877 × 536 轻量原图](../evidence/walk/151-broken.jpg)　[同尺寸复测](../evidence/walk/151-fit.jpg)

矮窗口原本统一把按钮宽度设成手机横屏的 69 像素。电脑端还要显示图标和 E 键，最后一个「事」挤到第二行。现在按指针和宽度限制手机规则，保留电脑的自适应宽度和 52 像素高度。

[320 × 568 舟中](../evidence/walk/151-before.jpg)　[修复后同位置](../evidence/walk/151-boat.jpg)

恢复 45 像素视角键。首次试改虽能点中，测量发现右侧两项上下正好相接，继续分开 6 像素。日夜、地图与键鼠触屏共用相同的底栏结构。

## 第 152 轮 · 四张图要能读，也要能上手

[原稿](../evidence/walk/152-old.jpg)把横图缩小到一只手的宽度，读者要先看一张字很小的图，再点按钮。现在手机先读[编号步骤](../evidence/walk/152-read.jpg)，保留单独看图和试走。[平板](../evidence/walk/152-touch.jpg)随手指顺序下读。[桌面](../evidence/walk/152-wide.jpg)保留并排的输入、分支、回路与源文件。使用青绿深底指出当前动作，赤色写明退路。打印四页均逐张核图，边距已调整到四边平衡。后续若讲图与试走不符，以可复现实操为准。

## 第 154 轮 · 保住细线与落点

[手机原图](../evidence/walk/154-old.jpg)与[合并后](../evidence/walk/154-new.jpg)江南仍有 252 根瓦垄、36 组水波，[京华](../evidence/walk/154-hall.jpg)仍有 267 根瓦垄。屋顶与路面层级、红印与未读地点、人物和船位分别看图。点开故事后[回到满印图](../evidence/walk/154-end.jpg)。底部另有可滚动的操作。

两境各含游览图与轻量模式，十尺寸共 40 组同条件原尺寸 PNG。比对每个 RGB 通道的 [0–255 级差值](../evidence/walk/154-optical.json)，最大全图均方根差 0.362 以内，单通道最大差 5。合并后细线抗锯齿略变，不能声称字节相等。[之前](../evidence/walk/154-before.json)和[之后](../evidence/walk/154-first.json)的图尺寸、按钮、引线、当前位置、路线与船位数据均相符。保留合并版以[减少重复解析](performance.md)。

## 155 · 一盏灯照向谁

[原来的御道](../evidence/walk/155-open-old.jpg)有故事和推测题，读者很难看到两种说法如何并存。[保留原入口](../evidence/walk/155-open.jpg)，在故事里可先摆弄一座掌中桥。[顺着灯看](../evidence/walk/155-first-pass.jpg)或[转到斜侧](../evidence/walk/155-turn-pc.jpg)，让行人、车驾、马首和车轮共用一段可倒拨的时间。灯光只帮人转移注意，具体视线和步数为创作。桥不是汉代复原。模型由[自写几何](../web/walk/src/bridge-model.ts)逐块成形。逐段拱石、窄岸、阶梯、榫接色带和车盖分层，车轮随路程转，马腿用两节连杆解足端位置，视角按所有活动部件范围收放。

| 回看 | 问题 | 改后 |
|---|---|---|
| 桥下等候 | [初稿](../evidence/walk/155-shore-old.jpg)像踩在水上，发光覆盖深衣和发髻 | [同为 390 × 844 的新版](../evidence/walk/155-shore-match.jpg)补出石岸，减弱自发光，保留脚边明暗 |
| 手机英文 | [320 × 568](../evidence/walk/155-olden.jpg)首步操作在下缘被截 | [同一尺寸](../evidence/walk/155-smallen.jpg)压缩标题与空隙，仍能让出按钮高度 |
| 窄横屏 | [568 × 320](../evidence/walk/155-short-old.jpg)选后找不到保存键 | [保持桥景](../evidence/walk/155-short-zh.jpg)，右页独立滚动，看完问题能[直接保存](../evidence/walk/155-short.jpg) |
| 转动与故障 | [手指转看](../evidence/walk/155-turn.jpg)时若三维中断 | [改用同步示意图](../evidence/walk/155-paper.jpg)，视点、进度和问题由页面持有 |

[先看哪里](../evidence/walk/155-choice.jpg)决定[重读先听谁](../evidence/walk/155-compare.jpg)。用固定六种组合，避免生成虚构台词。人物是可动小景里的雕像，只表达出桥、走阶与回身。衣褶、关节写实和实地可见性都不在这处演绎的结论内。

## 156 · 最后一步的选择权

[旧版问路](../evidence/walk/145-late.jpg)已经转入对话。复现时从最后一米按着停步不松，在同样推进四个 132 ms 测试时钟步长后查看。

| 打开方式 | 之前 | 修改后 |
|---|---|---|
| 360×740 送伞人 | [顶栏消失，底部成了读故事](../evidence/walk/156-before.jpg) | [按住时仍在原位](../evidence/walk/156-after.jpg) |
| 568×320 横放 | [到达前触区只有 38 高](../evidence/walk/156-before-wide.jpg) | [顶栏最小 46，底部保留停步](../evidence/walk/156-wide.jpg) |
| 390×844 走向乌篷渡 | [松手却进了故事](../evidence/walk/156-before-story.jpg) | [停在柳下，等我决定要不要读](../evidence/walk/156-stopped.jpg) |

按住时暂停本段自动行走，松在原处才取消。关掉误触后仍可[移出按钮继续走向路人](../evidence/walk/156-mouse.jpg)。问路到达后还需转身，顶栏此时改为“取消”，不再显示虚假的距离。保护只作用在步行途中。图像内的视角变化由能否迈完最后一步造成。

## 157 · 不动排版，减小首次进入的样式

[原样式](../evidence/walk/157-before.jpg) · [构建后](../evidence/walk/157-after.jpg) · [568 横屏](../evidence/walk/157-compact.jpg) · [宽屏地图](../evidence/walk/157-atlas.jpg)。河岸、游览图、御道故事与纸上桥景各拍一对 PNG，11 种尺寸。实际比对用 PNG 文件摘要和页面元素位置，链接为缩图。首测 [42/44](../evidence/walk/157-initial.json)，1920 的两个背景各有 1 个像素绿色相差 1。两边换成同一份压缩 CSS，仅一侧用请求拦截，仍有 [17 与 1 个像素相差 1](../evidence/walk/157-control.json)。独立对照不能据此判为样式差异。改为两边都走同一个 HTTP 服务与缓存策略，保留整图一致断言，[44 对复测](../evidence/walk/157-styles.json)完全相同。

## 158 · 水驿碑的两张木案

390×844 [只有问答与直读](../evidence/walk/158-old.jpg) → [保留直读，增加动手入口](../evidence/walk/158-entry.jpg)。一圈黄铜嵌线包住渠岸的田埂和村舍，[拖动朱色游标引水](../evidence/walk/158-fill.jpg)。换到船坞，先辨认[悬起的构件](../evidence/walk/158-craft.jpg)，[转看船腹](../evidence/walk/158-turn.jpg)，再把[舷板、横梁和桨合到一起](../evidence/walk/158-join.jpg)。船坞旁的尺、绳和两只支架给出体量参照。旧稿里两案会跟着下方文字跳动，现以案面为定位基准。

[转后点舷板无反应](../evidence/walk/158-miss.jpg) → [收到同一动作](../evidence/walk/158-resolved.jpg)。[失去 WebGL](../evidence/walk/158-fall.jpg)后沿用选择和进度，改由按钮控制纸图。玩家决定先写谁，[原文两处都留](../evidence/walk/158-cite.jpg) · [英文版](../evidence/walk/158-en.jpg)。

## 159 · 从河道走到御道

[原有配对](../evidence/walk/159-before.jpg)只读题，现在能在三维中从[第一篇的选择](../evidence/walk/159-go.jpg)走进[另一篇的观察问题](../evidence/walk/159-walk.jpg)。[首选入口换到车上](../evidence/walk/159-light.jpg)，玩家仍须自己点灯。[两次决定与两处记载放在一起](../evidence/walk/159-compare.jpg)。反向英文体验可从[文帝的担心](../evidence/walk/159-from.jpg)转到[先看合舟](../evidence/walk/159-ship.jpg)，[读两种说明](../evidence/walk/159-desktop.jpg)。

保留失败稿。320×568 [英文与关窗键相遇](../evidence/walk/159-eng-old.jpg) → [关窗留在题图](../evidence/walk/159-eng.jpg)。568×320 [外层溢出](../evidence/walk/159-frame-old.jpg) → [右栏独立阅读](../evidence/walk/159-frame.jpg)。主题列表窄屏[修改前](../evidence/walk/159-menu-old.jpg)与[修改后](../evidence/walk/159-menu.jpg)。小横屏[只能看到第一篇](../evidence/walk/159-small-old.jpg) → [两篇并读](../evidence/walk/159-small.jpg)。[完成后回到主题](../evidence/walk/159-return.jpg)。短文点明借景和策展属性，放大文字时仍可纵向滚读。

## 160 · 让投影与手机都能看清决定

先看同一片同一时刻。[开场](../evidence/walk/160-small.jpg) → [加独立字幕](../evidence/walk/160-large.jpg)，[片尾](../evidence/walk/160-line.jpg) → [随想隐去](../evidence/walk/160-read.jpg)。窄屏把现在说到的句子放到控件外，章节高亮与 SRT 同一时间轴。跳到后面的章节后，把[横屏](../evidence/walk/160-rotate.jpg)画面带回视野。[宽屏](../evidence/walk/160-stage.jpg)可切换字号。保留[缺片](../evidence/walk/160-error.jpg)与[恢复](../evidence/walk/160-recover.jpg)，现场可改用系统播放器。

## 161 · 承霁殿在走近时也有锦棂

玩家穿过雪庭时，亮窗从空白突然长出纹样，比屋顶零散的瓦片更显眼。先看[常规院景](../evidence/walk/161-court.jpg)和[檐下](../evidence/walk/161-cornice.jpg)。以下均由游戏渲染器在相同相机和光照下回放。以持续慢帧输入触发自动画质的移动细节，换同一顶点集的索引，近景对照也沿用运动中的相机。不是实机性能图。

| 站位 | 原远景 | 改后 | 近景参照 |
|---|---|---|---|
| 殿前手机模拟 | [灯光连成片](../evidence/walk/161-390x844-prior.png) | [斜角回到棂心](../evidence/walk/161-390x844-live.png) | [完整开间](../evidence/walk/161-390x844-near.png) |
| 殿前横屏 | [旧](../evidence/walk/161-1280x800-prior.png) | [新](../evidence/walk/161-1280x800-live.png) | [完整开间](../evidence/walk/161-1280x800-near.png) |
| 侧廊 | [柱头与椽口](../evidence/walk/161-wing-prior.png) | [补齐长边和朝下的彩画](../evidence/walk/161-wing-live.png) | [同一帧的统计](../evidence/walk/161-main.json) |

单独拆出一个开间的教学图用正交投影、双面和简化光照，刻意不画相邻的大屋面。[原近景](../evidence/walk/161-original.jpg)、[原远景](../evidence/walk/161-before-roof.jpg)、[试做整片](../evidence/walk/161-flat.jpg)、[取唇口与瓦心](../evidence/walk/161-after-roof.jpg)。仍可看出远景减少了瓦垄、金属和背面细节。屋面是示意，场景未作古建筑断代。保留[近](../evidence/walk/161-dense.jpg)与[远](../evidence/walk/161-sparse.jpg)两档线框。

## 162 · 水道成本下降以后，柳条还要倒映在水里

先看江南夜间窄巷[之前](../evidence/walk/162-wide-before.jpg)和[之后](../evidence/walk/162-wide.jpg)，再看雨中西岸[之前](../evidence/walk/162-bank-before.jpg)和[之后](../evidence/walk/162-bank.jpg)。两侧没有换机位、调暗水面或收窄波动幅度。灯柱下的光线、瓦口贴着岸边的暗部、柳丝后面的街景均保留。另核对了[听雨桥下的月影和桨纹](../evidence/walk/162-arch.jpg)。压缩图供阅读，像素对照使用两张倒影纹理切换后在主画布实际读回的同一帧。夜景左缘可见近身人物，另查正常擦肩和遮挡的边界。

## 163 · 借过

在[桥坡窄处](../evidence/walk/163-before.jpg)，两顶帽子原来挤进同一条轮廓。让送伞人察觉迎面走来的旅人，略微举肘，向身侧斜伞。绕到身后只收肩，走远再放下。方向取自两个人的站位，转镜头不会引起他来回摆手。抬伞时手腕跟着转，手指仍然握在伞柄上。没有给人物另编史实或身份。

| 取景 | 第一版 | 抬伞后 |
|---|---|---|
| 390 × 844 | [伞缘和帽缘重叠](../evidence/walk/163-before.jpg) | [侧身让出天光](../evidence/walk/163-bridge.jpg) |
| 1280 × 800 | [台阶挡住伞下的人](../evidence/walk/163-beforepc.jpg) | [抬起的前臂与斗笠](../evidence/walk/163-shade.jpg) |

补看[傍晚](../evidence/walk/163-slope.jpg)、[夜色](../evidence/walk/163-night.jpg)、[仰视伞骨](../evidence/walk/163-glance.jpg)、[握柄](../evidence/walk/163-hand.jpg)、[指路](../evidence/walk/163-tell.jpg)和[换个去处](../evidence/walk/163-tea.jpg)。近景允许视野边缘出现伞柄和手。对准头部的光路与贴近眼睛的距离另用三维几何检查。

### 第 167 轮 · 看见路与停下读字

同一茶寮入口，第一张三维画布在负载较高的自动档从 [桌面 1280×800](../evidence/walk/167-before.jpg) 变为 [736×459](../evidence/walk/167-after.jpg)，从 [触屏 390×844](../evidence/walk/167-before-touch.jpg) 变为 [224×485](../evidence/walk/167-after-touch.jpg)。图按长边上限保存，[原始像素及恢复尺寸](../evidence/walk/167-frames.json)另记。旅人斗笠与栏杆仍可辨，檐角细节牺牲明显。文字与操作键由独立界面绘制。[停步](../evidence/walk/167-touch.jpg)、[倒退](../evidence/walk/167-step.jpg)、[到场](../evidence/walk/167-place.jpg)都核过恢复尺寸。看细节可选精细档。

### 第 168 轮 · 书页与两只手

横屏时右页只放可滚动的原文和注释，左页依次放标题、练习和离开动作。对照同一雪景、同一尺寸、同一章的[裁切](../evidence/walk/168-before.jpg)和[分栏](../evidence/walk/168-after.jpg)。先试右栏底部固定，竖屏留下贴边按钮。绝对定位改左栏，又在英文长标题和练习键间造成[重叠](../evidence/walk/168-crowd.jpg)。现在用网格按内容高度分配，[568 宽击缶](../evidence/walk/168-compact.jpg)、[模拟放大文字时核对来源](../evidence/walk/168-source.jpg)，另看[竖屏](../evidence/walk/168-inset.jpg)和[桌面](../evidence/walk/168-desktop.jpg)。仅带双语工具和练习的答案页启用。

### 第 169 轮 · 看得见五个地点，也看得见返回

收下第一枚印后，[390 宽原画面](../evidence/walk/169-before.jpg)下方的世界切换和返回只有半截。将问路与两项操作放在同一行，保留“虚构人物”，地图不挤进按钮行。[同尺寸复测](../evidence/walk/169-after.jpg)，小竖屏将图例排在地图右侧，见[360 宽上下均有系统留白](../evidence/walk/169-narrow.jpg)与[京华 393 宽](../evidence/walk/169-notched.jpg)。横屏把三项操作都带到标题栏，原[短横屏裁切](../evidence/walk/169-crop.jpg)改为[首屏可达](../evidence/walk/169-short.jpg)。另核[侧边缺口](../evidence/walk/169-landscape.jpg)、[教室投影](../evidence/walk/169-class.jpg)、[桌面](../evidence/walk/169-desktop.jpg)。

## 第 170 轮 · 灯下这扇门，第一眼见到什么

390 × 844，从船上到东岸，停在同一点切第一人称。旧版左环转轴已落到屏幕右边之外。右转补偿过大又裁了灯，提示还压在灯笼纸上。最终保留一盏完整灯和左环，第一人称提示让到右上，回到肩后仍看得到衣袖和两个门环。只在雪夜到门前且自动取景时启用，拖动和推拉仍由玩家接管。

| 实际游玩 | 第一次调整 | 再次调整 | 回到肩后 |
|---|---|---|---|
| ![旧版](../evidence/walk/170-before.jpg) | ![灯在画外](../evidence/walk/170-left.jpg) | ![手机](../evidence/walk/170-eye.jpg) | ![肩后](../evidence/walk/170-shoulder.jpg) |

[横屏](../evidence/walk/170-wide.jpg) · [电脑](../evidence/walk/170-land.jpg) · [游览图四种选择](../evidence/walk/170-paper.jpg)。天暗后门与人物同框，近物要有辨认度，又不能让铜饰比灯更像光源。将旧环、暗色方垫与球形铆钉改成原创八出花形底板，阴槽留青，轴带切边，环下缘增厚，环背静止时落在承击圆面。原作没有这处真实建筑，造型仅用作借景。

| 同一渲染器、机位与模型检查条件 | 之前 | 之后 |
|---|---|---|
| 到达姿态 | ![旧肩后](../evidence/walk/170-old-visitor.jpg) | ![现肩后](../evidence/walk/170-cast-visitor.jpg) |
| 正面观察镜头 | ![旧局部](../evidence/walk/170-old-lock.jpg) | ![轴和环](../evidence/walk/170-cast-lock.jpg) |
| 斜侧观察镜头 | ![旧侧面](../evidence/walk/170-old-side.jpg) | ![离门距离](../evidence/walk/170-cast-side.jpg) |

下两行是专用镜头的真实三维渲染，非普通操作截图。入口视线另看[手机旧眼位](../evidence/walk/170-old-eye.jpg)、[新眼位](../evidence/walk/170-new-eye.jpg)。[面数和批次](performance.md)与[校核](acceptance.md)分开记录。

## 第 171 轮 · 手已经抬起来了，还能放下

沿用[门前真实站位](../evidence/walk/170-shoulder.jpg)。靠近时在左门环上方投影一个入口，「观灯」仍可选原来的四种方式。点近看，从原场景取景，保留木纹、灯的色温和转轴，移走会挡住视线的主角。近看不改变站位。入口在游览图中关闭。

| 停在灯前 | 手指提起左环 | 轻叩之后 | 书中与眼前 |
|---|---|---|---|
| ![入口](../evidence/walk/171-access.jpg) | ![高提中，可放下](../evidence/walk/171-raise.jpg) | ![另一次轻叩](../evidence/walk/171-tap.jpg) | ![两种选择](../evidence/walk/171-check.jpg) |

[近看](../evidence/walk/171-close.jpg) · [电脑](../evidence/walk/171-key.jpg) · [横屏](../evidence/walk/171-wide.jpg) · [个人行记](../evidence/walk/171-memory.jpg) · [带着声音去桥下](../evidence/walk/171-bridge.jpg)。无声时可从环的位置及文字辨别，减少动效时直接落定。

| 轻叩后选「也许下次再去」 | 隐去随想，保留意向与原典 |
|---|---|
| ![原笺](../evidence/walk/171-finished.jpg) | ![隐去随想](../evidence/walk/171-privacy.jpg) |

未解决的观感是小屏读完下方的自写与确认可能需要滚动，长横屏还有第二个环，只可提起箭头旁的左环。

## 第 172 轮 · 转过身，看见走过的路

同一个京华院落，相同 60 毫秒动作步进，行走 4.44 米后回望，直行段只在结束时绘制，转弯段在中间再画一次。使用真实模型、行走器与指定镜头，目的是放大丢帧时的差别。直行原来会被误判为跳转，转弯的两端被直线相连。

| 轨迹 | 之前 | 修复后 |
|---|---|---|
| 直行 | ![未留印](../evidence/walk/172-old.jpg) | ![回望](../evidence/walk/172-new.jpg) |
| 走过转角 | ![斜穿转角](../evidence/walk/172-left.jpg) | ![沿真实转折](../evidence/walk/172-turn.jpg) |

正常游戏中另验[手机摇杆](../evidence/walk/172-step.jpg)和[电脑后退](../evidence/walk/172-back.jpg)。原[扫雪动作](../evidence/walk/172-broom.jpg)与[扫痕](../evidence/walk/172-snow.jpg)仍在。

## 第 173 轮 · 原文和决定放在同一页

在首页进入诗旅，登舟靠岸后选静候。先读到“吾本乘兴而行，兴尽而返，何必见戴？”，再看当时的自己怎么想。选择短句会立即记下，自己写要再按确认。明确标注当代想象、借景和书中记述。仍按原篇核对，未给门里的人编写答复。

| 画面 | 原样或未保留的试验 | 实际保留 |
|---|---|---|
| 360 × 740 | [旧页](../evidence/walk/173-before.jpg)见不到确认。[试验](../evidence/walk/173-clipped.jpg)能确认，却只露出半行原文 | [开页](../evidence/walk/173-phone.jpg)可看完整原句、书名和核对入口。[查原典](../evidence/walk/173-expand.jpg)后仍可选择 |
| 568 × 320 | [整页过长](../evidence/walk/173-short-before.jpg)，[固定底栏](../evidence/walk/173-fail.jpg)与备选句中心相撞 | [首屏](../evidence/walk/173-short.jpg)和[展开](../evidence/walk/173-rail.jpg)把退出、重选、确认放到右手边，左边通读 |
| 1280 × 800 | [过长的单列](../evidence/walk/173-desk-before.jpg) | [桌面双栏](../evidence/walk/173-desk.jpg)，左边是决定和书中说法，右边留给来访者 |
| 自己写 | [放大后空提交](../evidence/walk/173-errors.jpg) | [继续书写](../evidence/walk/173-correct.jpg)去掉错误。三维[赏景](../evidence/walk/173-real.jpg)与[填写](../evidence/walk/173-end.jpg) |

来宾选择和借景说明同排，简化重复叙述。为句子和典籍留空间。标准竖屏有足够高度时，展开说明只滚动原文区。键盘占高或字号放大后，按剩余可读高度改为连着读，控制区仍然独立。可用键盘聚焦滚动区域。正文滚动在短屏上仍然必要。

### 第 177 轮 · 桥洞里的人会看向你

[旧东岸](../evidence/walk/177-before.jpg)只有柳枝和倒影。沿相同视线[向河中看](../evidence/walk/177-after.jpg)，先见篾筐、鱼篓与湿竹篙，再看见船夫。手机从浣纱埠切到「第一人称」，朝桥下转头，向河边走几步。船夫撑完这一篙，双手握住竹节，[回头看你](../evidence/walk/177-watch.jpg)。走开他继续干活。减少动态时[停在一帧](../evidence/walk/177-quiet.jpg)，不需要等角色转身才能[读漂母的故事](../evidence/walk/177-story.jpg)。船夫是本游境原创人物，不能用作秦汉服饰、船制或淮阴地貌的依据。

[桥上](../evidence/walk/177-bridge.jpg) · [平视](../evidence/walk/177-meet.jpg) · [第三人称](../evidence/walk/177-third.jpg) · [晨](../evidence/walk/177-dawn.jpg) · [夜](../evidence/walk/177-night.jpg) · [靠岸](../evidence/walk/177-close.jpg)。船沿水面起伏，篙梢沾水处才起波。头部和脊背各有转角限制。两臂从篙上的握点反求肘部，驻足时篙脚不随船身漂移。最初帽沿与篙相交约 6.94 厘米，改握姿后仅余 1.11 厘米，最终净距 1.97 厘米。初版游船扫过距离过近，调整泊位后再验。

### 第 178 轮 · 拖延的画面会让人误以为没有按下

相同按住操作，动画回调延迟。[桌面原来](../evidence/walk/178-before.jpg)还在看桥，现在能看到[视角右转](../evidence/walk/178-after.jpg)，[松手后](../evidence/walk/178-rest.jpg)恢复常规绘制。[手机原来](../evidence/walk/178-phone-before.jpg)与[现在](../evidence/walk/178-phone.jpg)比较脚步和木桩位置。[打断](../evidence/walk/178-stop.jpg)也能打开地图。此组模拟同一操作，截图按浏览器实际时刻获取，不用于逐像素比对。

## 第 179 轮 · 保住船沿、倒影和奉茶手势

同源 PNG 逐对核对，再导成 JPEG 供浏览。先观察[篙下的手与竹篓](../evidence/walk/179-before.jpg)和[更新后](../evidence/walk/179-after.jpg)，再看[桌面茶寮](../evidence/walk/179-guest-before.jpg)与[改后杯口](../evidence/walk/179-guest.jpg)。两尺寸各看 15 组，共 30 组，镜面与衣缘未见差异。另看正常运行[走近看船](../evidence/walk/179-walk.jpg)与[横屏递茶](../evidence/walk/179-serve.jpg)。这次收益在[少传顶点](performance.md)，不重复计视觉提升。

## 第 180 轮 · 让人看清握篙的双手

[原站位](../evidence/walk/180-before.jpg)的竹篙穿过脸，招呼落在手上。临柳的第二个位置又挡住视线。从两种宽度的十五张近岸视图选在船尾斜前方停步。[移步后](../evidence/walk/180-after.jpg)能同时看见手、竹篓、船板。标记锚定于船夫，先给笠沿和手让位。相机在谈话时给纸面留空间，不移动脚下存档。核过[窄手机](../evidence/walk/180-small.jpg)、[平板](../evidence/walk/180-rotate.jpg)、[大屏](../evidence/walk/180-wide.jpg)。

横持 568×320 从[挤住手](../evidence/walk/180-brim.jpg)换成[左右分开](../evidence/walk/180-side.jpg)。440×320 [展开时盖住画面](../evidence/walk/180-low-before.jpg)，现让[中段单独滚动](../evidence/walk/180-low.jpg)，保留姓名、身份、语言、道别和去茶寮。极窄横屏阅读仍须滚动。另看[中文](../evidence/walk/180-source.jpg)、[英文](../evidence/walk/180-desk.jpg)和[画外已无故事选择时的招呼](../evidence/walk/180-call.jpg)。

### 第 181 轮 · 横过来，再转回去

同一帧的轮廓、伞骨和瓦垄都要对得上。[江南之前](../evidence/walk/181-before.jpg)与[之后](../evidence/walk/181-after.jpg)、[京华之前](../evidence/walk/181-palace-before.jpg)与[之后](../evidence/walk/181-palace.jpg)原始画布摘要一致。再看[手机横向](../evidence/walk/181-side.jpg)、[平板](../evidence/walk/181-tablet.jpg)、[转回竖向](../evidence/walk/181-return.jpg)、[高像素密度](../evidence/walk/181-high.jpg)。缩小后的 JPEG 仅供查构图。专测固定 2D 字纹写入方式，另在普通发布构建试提环、看船夫、短屏靠近和三档画质，未见闪回上一个尺寸或裁掉操作位。

### 第 182 轮 · 留住停止时的瓦线

[江南原图](../evidence/walk/182-wide-before.jpg)、[延迟转身](../evidence/walk/182-wide.jpg)、[复原](../evidence/walk/182-wide-rest.jpg)。同一视锥里，转动时远瓦和柳梢临时变软，初版自动档 0.575 提至 0.65。短边不足 248 绘制像素时保留原尺寸。复核[雪景之前](../evidence/walk/182-snow-before.jpg)及[补绘](../evidence/walk/182-snow.jpg)、[高密横屏](../evidence/walk/182-side.jpg)与[小屏](../evidence/walk/182-edge.jpg)。实际游戏中看[键盘环视](../evidence/walk/182-turn.jpg)、[按住摇杆](../evidence/walk/182-press.jpg)和[松手](../evidence/walk/182-release.jpg)，人物、建筑、飘雪仍在同一空间，前景操作和文字保持原密度。
