# 烟雨江南 · 从河埠头往里看

按 [V3.0](roadmap.md) 执行，[雪景第一条 168 帧样片](../evidence/motion/S70/flight.mp4)已完成内部复核。江南在独立的 Blender 场景内从米制空文件生成。河道方向为 +Y，水线为 0，高程为 Z。桥、河埠、房屋、船篷和雨后水面均为原创设计，借鉴 [R01](references.md) 的前后遮挡和 [R04](new-references.md) 的船影、窄水和居住尺度。这两条仅参考已存的观片记录，未复制图像、工程或招牌。

每个 J 编号记录一次真实的修改和复拍。连续对照固定机位、帧、种子和采样，主动改变机位或光线会注明。各目录保留相机凭据和执行参数。使用对应提交重建历史实验，命令中的输出目录应为新目录。

**J00 · 第一次放样**　[中灰相机原图](../evidence/jiangnan/J00/J-water.png)与[保留基础材质](../evidence/jiangnan/J00a/J-water.png)均为 608×342、5 样、3 次反弹、第 84 帧。灰模仅覆盖材质并替换天光。艇位在桥前偏右，沿两段弯折向桥洞看。另测了[高位](../evidence/jiangnan/J00a/J-high.png)和[船头](../evidence/jiangnan/J00a/J-cabin.png)，前者看见转弯，但近瓦挡住左半，后者只有船头没有纵深。桥心因重复栏柱变黑，墩底漏出黑口，桥后的空白太亮，优先闭合石拱。

```bash
scripts/cloud.sh scripts/river.py build/start J-water --grey --save
scripts/cloud.sh scripts/river.py build/start-color J-water J-high J-cabin
```

**J01 · 石券桥**　J00a 的中央黑柱、河面上的桥基开口和拱肩整块灰影最明显。先按同一 6.84 米净跨拆为 27 段放射券石，拱肩石材依弧度收口，桥板逐级分开，栏杆与望柱沿坡落脚。相同机位重看 [J01](../evidence/jiangnan/J01/J-water.png)，中间只留一根石榴头，水面下延的桥墩挡住了黑缝，券弧两道。屋顶和窗仍然单调，桥洞背后还露着水面的尽头。

**J02 · 里河转弯**　J01 的桥洞后直见灰天，两岸房高相同，都是竖直窗块。改远岸折返方向，逐地块设进退、层高、封火山墙、挑檐和走廊。固定 [J-water](../evidence/jiangnan/J02/J-water.png) 时，洞后由水阁接住亮口，高低两岸分开了。[高视点](../evidence/jiangnan/J02/J-high.png)暴露了墙体剖面和瓦面相穿形成的白条，以及廊柱冒出屋面的短头。先改施工关系再深做屋瓦。

**J03 · 黛瓦与飞椽**　J02 高处有整片白条，檐口露柱，瓦面缺起伏。优先把墙头的上表面沉入屋面托层，依据实际出檐长度反求柱顶。重新铺仰瓦、筒状覆瓦、搭头、灰梗和端部上翘的清水脊。[高位](../evidence/jiangnan/J03/J-high.png)的白条和短木头已消失，近端仍有数个亮点，封火山墙上部还有一道弯线。[低机位](../evidence/jiangnan/J03/J-water.png)的左檐能读到细密边缘。下一步处理船旁两道大块岸墙。

**J04 · 河埠**　岸墙截面没有分层，两岸高度一致，廊柱和岸上的人都无法合理接近水面。先按驳岸实际转角排分层石块，在五处错开入水阶，两侧插木桩并为探出岸线的柱脚补墩。[左近与右远石阶](../evidence/jiangnan/J04/J-water.png)压住平滑的大块石面，能从阶高读船舷尺寸。桩脚和岸脚偏黑，反射像磨砂镜。接下来试水面。

**J05 · 水里见桥**　[上轮](../evidence/jiangnan/J04/J-water.png)反射过散，接触阴影没有明确水线，桥洞内外像同一块平板。在河床上方按 8 组波长、来向、相位和毫米级振幅计算真实网格，另用两档细纹扰动法线。水体按 1.333 的折射率设表面，深处用暗色近似吸收。取第 84 帧的时间作为静态切片。[同机位](../evidence/jiangnan/J05/J-water.png)的桥洞下有了横向短波，船旁有暗色倒影，未布光的船头和水混成黑块。这一版先封存接触和反射关系。动态部分尚未制作。

## 第二十一次复盘 · J01–J05

| 开始 | 石桥、白墙与原水面 | 入水阶与波面 |
|---|---|---|
| ![](../evidence/jiangnan/J00a/J-water.png) | ![](../evidence/jiangnan/J03/J-water.png) | ![](../evidence/jiangnan/J05/J-water.png) |

留用眼平主视角和转弯后的背街，暂不沿用原来的高视点。水面有反射之后必须先解决船头过暗、白墙缺少远近和桥体压住船篷的问题，再确定灯与门窗在画面的面积。下一轮按实景相同条件加天光和薄雾，校正构图。

**J06 · 雨后天光**　[原图](../evidence/jiangnan/J05/J-water.png)的桥、篷和门廊暗成一片，天色只有纯色，反射内没有高亮。用有方向的软光、分层云天及随距离衰减的水汽，镜面也接入天穹。保持相机与几何不变。[新图](../evidence/jiangnan/J06/J-water.png)的水线、桩头和拱底分开了，窗前有了天光。但桥洞后的铺面几乎被吞没，右岸太灰，桥拱和船篷轮廓相接。先用这一光线测试机位。

**J07 · 从桥前选视线**　原镜头的船篷贴着桥孔，左右岸相似，老高机位压了一片瓦。保留光线与第 84 帧，换眼位与焦段。[西侧低机](../evidence/jiangnan/J07/J-arch.png)被木桩挡着，[东廊](../evidence/jiangnan/J07/J-east.png)能看全篷侧和窗柱，船头稍近。[顺水](../evidence/jiangnan/J07/J-lane.png)最利于交代两岸，[俯看](../evidence/jiangnan/J07/J-loft.png)终于看见桥面但切了船头。[斜角](../evidence/jiangnan/J07/J-corner.png)切船也切桥，[桥下回看](../evidence/jiangnan/J07/J-window.png)适合做近景。保留东廊、顺水，俯角后移后再看。

**J08 · 水汽留在第二进**　J07 中段桥肩发灰，桥洞后看不到物体，船篷内外过于接近。先把雾的衰减拉向第二进，天空改为稍冷的青灰，调整阳光强度和角度。固定[东廊](../evidence/jiangnan/J08/J-east.png)、[顺水](../evidence/jiangnan/J08/J-lane.png)与[原低机位](../evidence/jiangnan/J08/J-water.png)。桥内弧和石栏恢复层次，水底青色落得住，船头却失去一些反光，东廊正对桥后的白色破口。暂用新天光，优先试暖窗。

**J09 · 窗火隔岸**　J08 两岸窗格明度相同，水面缺暖色，洞后仍有亮口。先按铺面、楼层和开间分别安排灯色与熄灯的旧窗纸。[顺水试片](../evidence/jiangnan/J09/J-lane.png)能读出桥后的倒影和左岸较早亮灯的两扇窗，另一侧沿岸只选少量窗格。[东廊](../evidence/jiangnan/J09/J-east.png)的船篷内仍然漆黑，拱洞内有一列齿状破口。暖色留在这些位置，后续用实构窗棂拆散平面。

**J10 · 北埠与后街**　J09 拱洞透天，左岸近远两栋间有白缝，封火墙上跨了一条屋面暗线。沿第二道弯水布置北埠，两侧补入后街，封火墙处把瓦与檐板内收。比较[东廊](../evidence/jiangnan/J10/J-east.png)和[顺水](../evidence/jiangnan/J10b/J-lane.png)，桥弧下终于有收尾，暗线退掉。按[九条实测射线](../evidence/jiangnan/J10/rays.json)，原破口中 325–346 列的四条光线命中约 68 米外的白墙，低处落在青砖上。旁边细密的暗线是约 41 米处的西九檐廊，有些过细。白墙上空，须继续做墙面和侧窗。

## 第二十二次复盘 · J06–J10

| 原薄雾 | 减雾见缺口 | 后街和窗火 |
|---|---|---|
| ![](../evidence/jiangnan/J07/J-east.png) | ![](../evidence/jiangnan/J08/J-east.png) | ![](../evidence/jiangnan/J10/J-east.png) |

保留 jade 作为制作灯位，主要从[顺水](../evidence/jiangnan/J10b/J-lane.png)和东廊看。另看[原低机](../evidence/jiangnan/J10b/J-water.png)、[向南回望](../evidence/jiangnan/J10b/J-window.png)、[船头](../evidence/jiangnan/J10b/J-cabin.png)。乌篷下是从头封至尾的整块假甲板，舷缘断开、篷身没有厚度，船与水的暗部失去层次。优先为船拆出实舱、舷板和扣篷，先让近机位成立。

```bash
scripts/cloud.sh scripts/river.py build/north J-east --revision 10 --sky jade --save
scripts/cloud.sh scripts/pick_surface.py build/north/J10.blend build/north build/north/rays.json 84 313,171 314,172 325,171 330,173 338,176 346,179 329,196 64,161 110,82
```

**J11 · 实舱**　[上轮船头](../evidence/jiangnan/J10b/J-cabin.png)的封板、断舷和立直端面是最明显的三个问题。先做有倾斜艏艉的实木船壳。每侧七列搭接船板从吃水以下收到舷边，上有压条、铜钉与内肋，舱内分脚板与短凳。[正看](../evidence/jiangnan/J11/J-cabin.png)舷缘能连上艏板，[侧看](../evidence/jiangnan/J11/J-east.png)能辨出内外和两条细亮线，入水处依然暗。原来的罩子已超出收窄的后舷，需随船型重做。

**J12 · 叠篷**　J11 的两个等宽等高圆顶悬出后舷，篷壁只有一层，正面成了一个黑圈。改为三段可搭扣的油篾，按舷宽逐环收分，分外席、内衬、箍弓与绳结。顺带去掉艏艉与封板重叠的面。[侧面](../evidence/jiangnan/J12/J-east.png)的前篷高、过渡篷下沉，和桥券弧度分开了。[正面](../evidence/jiangnan/J12/J-cabin.png)两篷之间还有一线空，承接处缺少衬布。船板与篷里依然太黑，先给船首加灯。

**J13 · 引泊**　船舱深黑、桥与舟在远机混在一起、岸窗的倒影独占水面。把竹丝提灯挂在左舷实木支架上，内置灯光，另用微弱暖光近似篷下反射，所有灯与船共用父级。保持[东廊](../evidence/jiangnan/J13/J-east.png)的构图，篷沿和前舱地板都能分辨，[顺水](../evidence/jiangnan/J13/J-lane.png)下半画幅终于有一截漂浮的灯影。东廊裁掉了灯影，[正面](../evidence/jiangnan/J13/J-cabin.png)灯纸高亮压过竹丝，篷里还透见另一端。先补舱内的遮挡和船头物件。

**J14 · 橘子与布帘**　J13 看穿了两篷的夹缝，船头和舱内没有人用过的痕迹，灯面发白。先加挡风、系帘、舱底盘绳和艏桩，船头放一只交织篾筐。[正面](../evidence/jiangnan/J14/J-cabin.png)的高处亮缝消失，中央的帘缝留一小块远岸。[东廊](../evidence/jiangnan/J14/J-east.png)里几枚橘子把船头的视线带回灯上。[新增近机](../evidence/jiangnan/J14/J-market.png)可见筐耳、压条、环与灯纸。灯的亮区已经接近一片白，篷面和木料的反光都太整。

**J15 · 桐油与灯纸**　J14 灯面过白，杉板与篷面接近纯色，木料缺细纹。先在灯纸的视线斜角处加深橙色，分别设纸褶粗细、透光和边缘。湿木、篾席与帘布分别沿物体局部坐标布纹，便于随船移动。对照[原近机](../evidence/jiangnan/J14/J-market.png)和[改后](../evidence/jiangnan/J15/J-market.png)，弯篷下能见较深的横竖痕，亮面不再整块泛白，远处的[倒影](../evidence/jiangnan/J15b/J-lane.png)还在。竹箍亮处稍密，艏下船板仍暗。

## 第二十三次复盘 · J11–J15

| 试装 | 舱内灯 | 交织篾筐与帘 |
|---|---|---|
| ![](../evidence/jiangnan/J10/J-east.png) | ![](../evidence/jiangnan/J13/J-east.png) | ![](../evidence/jiangnan/J15b/J-east.png) |

保留有盖篷、舱灯与橘筐的版本。船身约 6.12 米，收口沿水面以下约 0.32 米的龙骨上翻。船灯随父级移动，水面的方向与时刻目前仍固定。本轮只验了几何和静态照明。接下来试摇橹人的尺度、橹柄与手脚接触，先看轮廓和构图，保留无人物版本作为备选。后面再给建筑加细节、雨后湿痕与生活用品。

```bash
scripts/cloud.sh scripts/river.py build/skiff J-market --revision 15 --sky jade --save
scripts/cloud.sh scripts/river.py build/skiff-wide J-east J-lane --revision 15 --sky jade
```

**J16 · 一叶舟**　J15 舟尾太空，没有人的尺度，也缺少行船的支撑。先做一位穿靛蓝短褐、草蓑和箬笠的原创舟子。双手搭在有枕托的斜橹上，下端浸水。[东廊同机](../evidence/jiangnan/J16/J-east.png)斗笠在拱洞下留了细细的亮边，长橹接上倒影。[顺水](../evidence/jiangnan/J16/J-lane.png)斗笠和暗桥肩贴在一起，效果弱。[东廊后移](../evidence/jiangnan/J16/J-back.png)时能读出人、篷和船头，灯影下部出框。[船尾近机](../evidence/jiangnan/J16/J-hat.png)双手接上橹柄，衣着和下颌混成黑影。保留人物，以后移的东廊为取景起点。

**J17 · 蓑草还光**　J16 的手和袖子都读不清，帽檐下空，肩线过硬。先在船尾模拟一块来自对岸的暖反光，补内领、蓑草第二层、帽绳与短须。[近景同机](../evidence/jiangnan/J17/J-hat.png)能见左右手的高度差，身前抬起的橹柄与底下的枕托也分开了。[略退机位](../evidence/jiangnan/J17/J-row.png)还能见脚。人物近看仍偏写意，选择[远一点的东廊](../evidence/jiangnan/J17/J-back.png)让主次回到小舟和桥。反射带在船篷背上略宽。

**J18 · 推橹与回橹**　J17 只能摆拍，手腕和衣袖未连接到动作，鞋底预留了 1 mm。给橹枕一个水平旋转支点，橹叶绕柄换攻角，手掌跟随支点，身躯按两端姿态转移重心，双脚落回实际铺板。固定 J-row，第 [69](../evidence/jiangnan/J18/J-row-0069.png)、[84](../evidence/jiangnan/J18/J-row-0084.png)、[99](../evidence/jiangnan/J18/J-row-0099.png) 帧可见橹柄、手指与肩膀联动。中位与 J17 的握点重合，右肘还偏直。[复开后检查全部 168 帧](../evidence/jiangnan/J18/scull.json)，鞋底与所测脚板的间距接近零，袖口和手掌最近采样点间距最大约 6.63 mm，柄末半米扣除半径后距后篷至少 0.101 m。此处只验证分件接触与摇橹，船和水面还没有随之运动。

**J19 · 实测转弯**　J18 只有橹在摆，船没有前进，行进中会不会碰河埠、会不会滑出画面都不明确。按弧长计算弯道和航向，叠加小幅纵倾与横摆。后移东廊固定不动，[首帧](../evidence/jiangnan/J19/J-back-0001.png)见船头，[84 帧](../evidence/jiangnan/J19/J-back-0084.png)保持原侧面，[末帧](../evidence/jiangnan/J19/J-back-0168.png)船头已抵近左边。约 7 秒走过 5.79 米。[逐帧实测](../evidence/jiangnan/J19/voyage.json)的网格顶点离近岸三角面最近约 0.395 m，有 38 帧部分构件在桥下，距内收 50 mm 的设计拱线保守余量大于 1.07 m。这里只是船尾过桥口，完整穿桥另验。脚本用近岸面距离与样点，接近 90 mm 才额外交叉检测，不能推出每个三角面在任意子帧都无交叠。保留航线，后续镜头跟移，不用本轮的固定机位剪全段。

**J20 · 活水**　J19 原地的窗影凝固，橹叶入水无响应，船影随舟走却不随河动。先把 J05 的 8 组色散波拆为 16 个正交形态键，按时间给每个权重打关键帧。保持 84 帧原相位，对比[原首帧](../evidence/jiangnan/J19/J-back-0001.png)和[新首帧](../evidence/jiangnan/J20/J-back-0001.png)，左窗的倒影由竖片变成短条，灯影不再停在同一处。[画面下部与其余部分的平均绝对变化](../evidence/jiangnan/J20/compare.json)为 7.54 与 0.045 个色阶。[回读 168 帧 × 56 点](../evidence/jiangnan/J20/waves.json)，与独立计算的水面公式最大偏差低于 0.000001 米，一处探针高度变化范围 27.53 mm。没有把公式吻合当成影视质量证据。还要看小波闪烁，并单独做船行波。

## 第二十四次复盘 · J16–J20

| 从桥下出来 | 露出整船 | 转向东廊 |
|---|---|---|
| ![](../evidence/jiangnan/J20u/J-through-0001.png) | ![](../evidence/jiangnan/J20u/J-through-0084.png) | ![](../evidence/jiangnan/J20/J-back-0084.png) |

保留远景原创新舟子与握橹节奏。[第二次试航](../evidence/jiangnan/J20u/voyage.json)把弧长起点沿同一航线往上游移 6.43 m，168 帧都有部分船体在桥下。含斗笠在内的样点距内收拱线至少 0.556 m，离近岸样面的距离均超过查找上限 0.46 m。中段人物卧在亮口里，第一帧桥洞的暖色来自灯光照到石券。[第 168 帧](../evidence/jiangnan/J20u/J-through-0168.png)船头已出右边，最后几秒需要跟移或有意留出向空水的镜头。先解决船首、船尾和橹叶接触水面的问题，再分别精修两岸和视线投向的近处。

```bash
scripts/cloud.sh scripts/river.py build/live J-back --revision 20 --sky jade --frames 1,84,168 --save
scripts/cloud.sh scripts/river.py build/under J-through --id J20u --revision 20 --sky jade --station -6.43 --frames 1,84,168 --save
scripts/cloud.sh scripts/scullqa.py build/live/J20.blend build/live/rowing.json
scripts/cloud.sh scripts/voyageqa.py build/under/J20u.blend build/under/arch.json
scripts/cloud.sh scripts/waveqa.py build/live/J20.blend build/live/waves.json
```

**J21 · 劈水与拖尾**　原长短波不会被船推开，船行没有延迟尾迹，斜橹也没有扰动。先按首部劈水与艉部转向，生成两张原创标量高度场，嵌入工程并由实船与延迟航向控制网格置换。与 J20 同样的[第一帧](../evidence/jiangnan/J21/J-back-0001.png)、[中位](../evidence/jiangnan/J21/J-back-0084.png)和[末帧](../evidence/jiangnan/J21/J-back-0168.png)相比，灯影边缘散开、尾端轻皱，远景变化很小。[船头](../evidence/jiangnan/J21b/J-fair.png)右侧翘曲的反光能读出前进方向。[五个时刻回读](../evidence/jiangnan/J21/wake.json)相对基础波面最高额外隆起约 22 mm，尾区最大绝对偏移约 16.55 mm。仅模拟局部波包，不声称是流体解算。[侧后](../evidence/jiangnan/J21b/J-wash.png)与[较高机位](../evidence/jiangnan/J21b/J-scull.png)暴露中篷蓝色穿出，先修这个问题。

**J22 · 帘顶重裁**　近机看见中篷露蓝，帘子顶边与撑弓不同弧，橹周的水还太平。先把帘子按皱褶起伏和当地截面逐列裁到内衬以下，并对[前后两件的实际三角面](../evidence/jiangnan/J22/cloth.json)验交。去掉本来就缝在篷边的两条补片，旧帘与内外两层有 518 对相交面，新帘为零，所测顶点最近距离约 25.3 mm。[侧后原位](../evidence/jiangnan/J22/J-wash.png)的破口消失，[船头](../evidence/jiangnan/J22/J-fair.png)还看到对开的帘边。需要补实那段距离上的吊环。

**J23 · 橹花**　J22 入水点的明暗与橹不相干，帘顶缺吊点，水阁山墙太空。先把橹轴和水平面的交点记成独立水纹坐标，按行程和攻角改变置换。在弯撑上系住新帘。[取中位看水纹](../evidence/jiangnan/J23/J-wash-0084.png)，长橹末端旁有一对弯折短反光，比[静波](../evidence/jiangnan/J22/J-wash.png)更清楚，推回两端的纹路随位置转移。[五个时刻回读](../evidence/jiangnan/J23/wavecheck.json)，坐标距橹轴和静水面交点小于 0.001 mm。水体表面有波高，实际波峰位置并不严格落在这一点上。远处采样与基础波面偏差小于 0.032 mm。[东廊](../evidence/jiangnan/J23b/J-back.png)和[西山墙](../evidence/jiangnan/J23b/J-patio.png)显示最迫切的问题转为浅墙空置，先停在这版水形。

**J24 · 山墙里见花**　J23 西面露出一大块墙面，左右轮廓近似，封火墙压顶只有水平板。先给西侧加圆形砖套和八瓣木花窗，东侧做一对高窄窗，上层开小气孔。压顶逐段排小青瓦并转起角。[西墙近景](../evidence/jiangnan/J24/J-patio.png)的花格能读出内外两圈，[东廊](../evidence/jiangnan/J24/J-back.png)中圆窗仍可辨认。[顺水](../evidence/jiangnan/J24/J-lane.png)下半被临河低檐挡住，东岸窄窗位置能区分两侧。保留这种不对称。最抢眼的是新墙的干净表面。

**J25 · 雨痕留白**　圆窗周围缺少尺度线索，墙顶与底部干湿相同，泥灰没有层次。按各地块实际檐高和脚线算两道受水范围，叠加垂直细纹、砂粒和少量露底。近看[新西墙](../evidence/jiangnan/J25b/J-patio.png)，水痕在分层线下拉长，花窗下还有完整的灰白，远看[东廊](../evidence/jiangnan/J25/J-back.png)没有压过斗笠和船火。保留。水痕形成于指定檐线而非每个压顶的实际落水点，局部还需结合屋面调整。

## 第二十五次复盘 · J21–J25

| 上一组的墙 | 砖套与盖瓦 | 雨痕 |
|---|---|---|
| ![](../evidence/jiangnan/J23b/J-patio.png) | ![](../evidence/jiangnan/J24/J-patio.png) | ![](../evidence/jiangnan/J25b/J-patio.png) |

船行波和橹花用作近景细节，桥与船的中远机保留。布帘旧穿插经几何和实图双查，已通过。[顺水](../evidence/jiangnan/J25b/J-lane.png)的重点移到两侧。对准[西四茶铺](../evidence/jiangnan/J25c/J-tea.png)、[西三河埠](../evidence/jiangnan/J25c/J-quay.png)和[东岸](../evidence/jiangnan/J25c/J-court.png)都看到同样的问题，薄窗悬在墙上，没有通到屋内的门，台基也没有与巷道接上。先打通一间沿河茶铺。

```bash
scripts/cloud.sh scripts/river.py build/west-gable J-back --revision 25 --sky jade --save
scripts/cloud.sh scripts/wakeqa.py build/west-gable/J25.blend build/west-gable/wake-qa.json
scripts/cloud.sh scripts/clothqa.py build/west-gable/cloth-qa.json
```

**J26 · 西四一间**　原茶铺的门只是亮片，地台与岸石断开，窗棂整面一个式样。先把这间挖空，换双层推扇、三扇格窗、横披、槛墙和低石阶，室内做铺板、穿堂与后架。固定[茶铺](../evidence/jiangnan/J26/J-tea.png)和[河埠](../evidence/jiangnan/J26/J-quay.png)，从门缝能看见后架，开门一侧的拉环和两边格心能分开。[东廊](../evidence/jiangnan/J26/J-back.png)左侧却损失了一片有用的暖反射，右窗和店内都太空。先用檐下低灯测试水面。

**J27 · 枕河茶寮**　J26 推门后损失水中灯火，架上空置，檐下没有可以识别的店面。先在檐下悬两盏朱纸灯，补原创店号和盛茶陶罐，四字从右至左。试装时茶罐脚本先取用了还未建立的船木材质，已换成独立的陶色，失败时没有成图。[近看](../evidence/jiangnan/J27/J-tea.png)能见白罐与一排小坛，[从河埠](../evidence/jiangnan/J27/J-quay.png)看招牌轮廓尚能分开。[东廊](../evidence/jiangnan/J27/J-back.png)水面左下重新接住一点暖反射。右灯与墙面略贴，门前缺使用痕迹。

**J28 · 雨歇**　J27 的台阶两边没有生活尺度，窗下缺阴影，右窗空。屋檐下放榉木小案、矮凳、提梁壶、三盏和高低一叶兰。[正面](../evidence/jiangnan/J28/J-tea.png)两边压住了门槛高差，仍有完整的登阶空位。[侧面](../evidence/jiangnan/J28/J-quay.png)不抢行船位置，近岸整排长窗却过于简单。[靠近壶嘴](../evidence/jiangnan/J28/J-pour.png)能看出小件和格扇之间的距离，板面光滑、缺木纹的问题暴露得更明显。先用这一组门窗的分件方式做相邻住家。

**J29 · 邻里**　西三长窗一片通亮，东西岸无门，室外的脚线没有接到住户。沿用茶铺格扇的收边与三种格心，为靠水的住家按进深、开间宽度与上下层选窗数。只有茶铺保留开门的完整室内。重看[西埠](../evidence/jiangnan/J29/J-quay.png)、[东阁](../evidence/jiangnan/J29/J-court.png)、[顺水](../evidence/jiangnan/J29/J-lane.png)和[东廊](../evidence/jiangnan/J29/J-back.png)，迎光窗下半能读出板心，楼下开门的位置不同。东阁亮度太低，原六根立柱压到部分门扇，二层栏板仍然成块。先处理廊下的受力与出入。

**J30 · 悬廊落柱**　旧廊柱重复遮门，柱脚与开间没有关系，楼上是大块平板。取门窗开间的交界点复算柱位，给柱脚、石墩和防潮铜箍共用同一放样，增挑梁、牛腿、搁栅和透空长栏。对照[西三](../evidence/jiangnan/J30b/J-quay.png)和[东岸](../evidence/jiangnan/J30b/J-court.png)，都能从门走到台阶和柱间。[顺水](../evidence/jiangnan/J30/J-lane.png)右上两个木廊也分得开了。[东廊](../evidence/jiangnan/J30b/J-back.png)最右的柱间依然偏暗。保留几何，接下来专门处理石面、潮木和门内光。

## 第二十六次复盘 · J26–J30

| 西四旧窗 | 进深与门槛 | 枕河茶寮 |
|---|---|---|
| ![](../evidence/jiangnan/J25c/J-tea.png) | ![](../evidence/jiangnan/J26/J-tea.png) | ![](../evidence/jiangnan/J28/J-tea.png) |

先做一间再复用有效。看得见内部的空间只做到茶寮后架，从两岸远看的其余格扇背后保留封闭墙，优先把计算花在驳岸、近檐、湿石和前景。新近机能看出墙角接触、地面发灰和台边整齐划一。下轮沿用 J30 封存工程，提高雨后各类材质的辨识度。

```bash
scripts/cloud.sh scripts/river.py build/porch J-lane --revision 30 --sky jade --save
scripts/cloud.sh scripts/river.py build/west-shop J-court J-quay J-back --revision 30 --sky jade
```

**J31 · 雨落在阶上**　J30 岸石干湿混成平板，阶前无灯光，上下水线缺落差。改为回读已验过的 J30 工程后叠加材质，保持摄影数据。按高程控制水脚的浸润，铺面改用低处积水的连续遮罩，每块石材的亮点和凹坑另算。[河埠近处](../evidence/jiangnan/J31/J-quay.png)下层明显变深，接水的一面有了潮带。[茶铺](../evidence/jiangnan/J31/J-tea.png)前灯光成了断续的几点，[东廊](../evidence/jiangnan/J31/J-back.png)左岸不再发白。茶铺第二级仍用原灰泥，过平。邻近门窗和茶案没有相称的旧痕。

**J32 · 长纹入木**　茶案侧面像一片颜色，柱与槛没有纹理方向，临水的下端过亮。先为扇梃和长板分别指定纵、横纤维，用局部坐标做木纹，世界高度决定返潮。看[门面](../evidence/jiangnan/J32/J-tea.png)与[西三](../evidence/jiangnan/J32/J-quay.png)，灯下有了方向性反光和深浅木节。[茶壶近机](../evidence/jiangnan/J32/J-pour.png)的横纹更显眼，和 J28 的这张近机相比也包括了铺地变化。瓷杯依然简略，暂不拿它做主镜。另对准[拱洞](../evidence/jiangnan/J32b/J-portal.png)、[桥心](../evidence/jiangnan/J32b/J-brow.png)和[东廊](../evidence/jiangnan/J32b/J-back.png)，桥面色块生硬，栏杆和桥墩的材质过于相似。

**J33 · 石色下沉**　桥面浅色块过硬，拱脚和栏杆没有干湿差，茶寮下一级踏步仍过平。收敛相邻块石的基色，按离水高度改变粗糙度，加入低处的苔色和不规则砂眼。固定[桥洞](../evidence/jiangnan/J33/J-portal.png)、[桥心](../evidence/jiangnan/J33/J-brow.png)、[茶寮](../evidence/jiangnan/J33/J-tea.png)和[东廊](../evidence/jiangnan/J33/J-back.png)，下游桥脚终于能贴着水暗下去，踏面湿痕连上了。桥下暗区稍重，栏杆中央还有一段平直的灰面。下一步在合拢石上方试石刻桥名。

**J34 · 听雨桥**　原合拢石上方的灰缝太黑，近栏单一，茶寮以外没有地名线索。先在桥心压一方石额，加一组线脚和四档石圈。对照 [J33](../evidence/jiangnan/J33/J-brow.png) 和 [J34](../evidence/jiangnan/J34/J-brow.png)，三字从右读，后侧栏杆有透气感。题额近看的厚度稍大，[拱洞](../evidence/jiangnan/J34/J-portal.png)上方有了明确中心，[东廊](../evidence/jiangnan/J34/J-back.png)远处只留一个低对比标记。采用此版，等高清检查。右岸开间仍成片发黑，接下来补稀疏照明。

**J35 · 灯下湿木**　J34 右岸近景成了黑框，窄窗下没有光，远处住家仿佛停业。按地块挑六处檐灯，补四处门内返光。重看[东廊](../evidence/jiangnan/J35/J-back.png)最右门框、柱脚与街沿，三者分开了，一盏近灯留在右上。[顺水](../evidence/jiangnan/J35b/J-lane.png)右下多了一道弱反光，[东侧近机](../evidence/jiangnan/J35b/J-court.png)远端门扇不再消失，[西埠](../evidence/jiangnan/J35b/J-quay.png)灯架与檐下牛腿有承接。东廊的近灯在小图上有些抢，留到薄雾与树影试验中比较。

## 第二十七次复盘 · J31–J35

| 干石与平光 | 湿石与旧杉 | 进深与返光 |
|---|---|---|
| ![](../evidence/jiangnan/J30b/J-quay.png) | ![](../evidence/jiangnan/J32/J-quay.png) | ![](../evidence/jiangnan/J35b/J-quay.png) |

选用近房的雨中材质和桥题，保留 J30 的可回退构架。从 J31 起可用 `--base` 读回已验过的 .blend。接缝、木纹与暖反射在近机有效，桥肩低处还有点暗，人家临水处缺少自然生长的痕迹。后续先做桥畔垂柳与河埠植被，控制遮挡。

```bash
python3 scripts/restore.py J30
scripts/cloud.sh scripts/river.py build/hearth J-back --revision 35 --sky jade --base J30 --save
```

**J36 · 临水一株**　上轮桥畔天空太空，房屋轮廓过直，茶铺和桥之间缺少承接。用实际枝杈截面、下垂软梢和脊状叶片做一株试植。[顺水](../evidence/jiangnan/J36/J-lane.png)的树能压住桥头，[西埠](../evidence/jiangnan/J36/J-quay.png)有了与木柱不同的线条。退回[东廊](../evidence/jiangnan/J36/J-back.png)主干正好穿过圆窗，且细叶在天光下离散得像噪点。保持根部位置，改主干倾角与枝叶密度。

**J37 · 增叶与倾身**　首株太疏，树干挡窗，梢头细碎。保持根盘不动，主干向河上斜出，外枝每束增加两股不同长度的垂梢。[东廊](../evidence/jiangnan/J37/J-back.png)里主干终于避开圆窗，低处一团叶却遮得更实。[顺水](../evidence/jiangnan/J37/J-lane.png)上部较松，垂枝落到拱心左侧，有几束不知会不会穿栏。保留倾角，分枝修改，另查几何。

**J38 · 剪出一方白墙**　新增低叶遮窗，梢头扫进桥栏，天光下的树冠太小。保留右倾树干，提左分枝，缩短靠近石桥的披垂部分。用同一 J35 在 84 帧验交，[原版记录](../evidence/jiangnan/J38/old-tree.json)确实有垂枝和叶片穿过券石、栏杆与踏步，[新一轮](../evidence/jiangnan/J38/open-tree.json)对包围盒重叠的 64 组几何检查没有检出相交。[东廊](../evidence/jiangnan/J38/J-back.png)还留一根细枝经过花窗，能看清圆形，桥名和船夫都在。[顺水](../evidence/jiangnan/J38/J-lane.png)有几条在桥前的枝仍与弧线重叠。先保留，后面改善远处亮天与水面接缝。

**J39 · 楼在远水**　J38 跨过桥弧后是一块空天，桥后浅屋在同一层，两种机位对远处的交代相似。沿水弯外另设一座原创的五层八角楼，后面以三片独立地形接山。固定[东廊](../evidence/jiangnan/J39/J-back.png)能见右上近灯和桥后雾中的楼尖，[顺水](../evidence/jiangnan/J39/J-lane.png)楼影被柳树遮住，只剩山色起伏。选择这组有视差的背景。山与天的反差还有些小，后续跟天气一起看。

**J40 · 风过桥头**　枝叶不动，船水都在动，柳条和山墙叠处仍然显碎，船尾的堆栈台阶过净。这轮先解决枝叶。把柔梢及相连叶片按弧长加权，根部不动，摆幅与相位沿梢长变化。[69](../evidence/jiangnan/J40/J-back-0069.png) → [84](../evidence/jiangnan/J40/J-back-0084.png) → [99](../evidence/jiangnan/J40/J-back-0099.png) 帧能看到桥名始终清楚，叶隙的天光能从后墙上露出来。与 J39 的 84 帧[同位裁区](../evidence/jiangnan/J40/wind.json)分离了船和水的影响。[重开工程](../evidence/jiangnan/J40/tree.json)后五个时刻均未检出与桥及邻房、船的交叠。仍要在连续实帧验细叶闪烁。

## 第二十八次复盘 · J36–J40

| 初植 | 避开花窗与桥栏 | 远楼与风 |
|---|---|---|
| ![](../evidence/jiangnan/J36/J-back.png) | ![](../evidence/jiangnan/J38/J-back.png) | ![](../evidence/jiangnan/J40/J-back-0084.png) |

留 J40。桥只是一个层次，视线还能穿到桥后。另拍 [西阶](../evidence/jiangnan/J40b/J-steps.png)、[东阶](../evidence/jiangnan/J40b/J-tide.png) 和 [水巷](../evidence/jiangnan/J40b/J-lane.png) 作下一轮对照。补岸脚草、潮线和岸上生活痕迹，随后做雨。

```bash
python3 scripts/restore.py J35
scripts/cloud.sh scripts/river.py build/wind J-back --id J40 --revision 40 --base J35 --sky jade --save --frames 69,84,99
scripts/cloud.sh scripts/arborqa.py build/wind/J40.blend build/wind/tree.json
```

**J41 · 石缝菖蒲**　[西阶原片](../evidence/jiangnan/J40b/J-steps.png)石面太齐、低处暗成一条线，木桩缺少使用痕迹。用有折面的窄叶试做水边菖蒲。重看[西阶](../evidence/jiangnan/J41/J-steps.png)有草从水平灰缝探出，但[对岸](../evidence/jiangnan/J41/J-tide.png)能看出每级一簇的重复规律。远退至[顺水](../evidence/jiangnan/J41/J-lane.png)只影响近处的埠头。留岸脚，台阶改为只在少数大灰缝留草，并让潮线连起来。

**J42 · 潮间藓**　J41 踏步的草重复，水位与石缝脱节，远看草根漂在黑水上。按各自的湿度与缝宽保留两处缺口，沿潮线混合粗、细藓斑，在原石材节点后叠加。看[西侧](../evidence/jiangnan/J42/J-steps.png)第一段石阶与[东侧](../evidence/jiangnan/J42/J-tide.png)高差最明显的一级，现在能从干石读到潮湿处。[固定相机裁区](../evidence/jiangnan/J42/steps.json)外变化极小。[东廊](../evidence/jiangnan/J42/J-back.png)仍能辨认三座远灯。选这一版，西岸绿色在近景略亮，下一步核对与器物的关系。

**J43 · 浣衣和早市**　新拍的[西埠](../evidence/jiangnan/J42b/J-washday.png)与[东埠](../evidence/jiangnan/J42b/J-citrus.png)除了木桩很难区分，石板空，近机缺少日常器物提供尺度。西侧放洗衣的[木盆和蓝布](../evidence/jiangnan/J43/J-washday.png)，东侧加一大一小两篓和[几层柑子](../evidence/jiangnan/J43/J-citrus.png)。在[主画面](../evidence/jiangnan/J43/J-back.png)中小小一篮从柱旁露出，和船头的暖色相呼应。取用。新问题是桩上粗绳太光滑，绕法对不上，盆和杆也显新。

**J44 · 三股缆**　木桩原来只有浅色圆环，缆绳断开，果篮挤到缆圈。去掉这两处的旧圆环，按弧长连续绞合三股麻绳，从木桩绕到石板上。比较[西侧](../evidence/jiangnan/J44/J-washday.png)的窄阴影与[东侧](../evidence/jiangnan/J44/J-citrus.png)的线头，选绞合式。用 J40 单独重建道具后做[几何复核](../evidence/jiangnan/J44/seat.json)。绕线撞到木桩和石面，最低处压进石面约 3.3 mm，蓝布与横杆最近还有 6.47 mm。下轮修正这些接触。

**J45 · 落地**　绳圈压进石板，横杆与布脱离，木质和棉布光泽过于相似。把桩的斜度写进缠绕轴，改为转角处贴杆、垂下时起褶。调整竹箍和棉线粗糙度。[第一轮量测](../evidence/jiangnan/J45/probe45.json)虽然解开绳圈与石面，布依然与杆相交。改半径后[第二次](../evidence/jiangnan/J45/probe45a.json)和[第三次](../evidence/jiangnan/J45/probe45b.json)仍有交点，转而约束绕杆段的形变，限制折皱只在垂段加深。[第四次](../evidence/jiangnan/J45/probe45c.json)与[保存重开](../evidence/jiangnan/J45/seat.json)都没查到上述交叠。绳底离石面 0.073 和 0.106 mm，布上采样点与杆最近 0.629 mm。保留[手巾](../evidence/jiangnan/J45b/J-washday.png)和[柑篓](../evidence/jiangnan/J45b/J-citrus.png)的湿光，右侧布角现在稍低。调整也影响到[船上的细竹篾](../evidence/jiangnan/J45b/J-wash.png)，箍条依然可辨。

## 第二十九次复盘 · J41–J45

| 空埠 | 清晨洗衣 | 桩上绞缆 |
|---|---|---|
| ![](../evidence/jiangnan/J42b/J-washday.png) | ![](../evidence/jiangnan/J43/J-washday.png) | ![](../evidence/jiangnan/J45b/J-washday.png) |

选 [J45](../evidence/jiangnan/J45/J-back.png)。生活器物集中在靠岸的两组空位，从远处只露出一小篮，保留洁净的水上行船通道。下一步在[静水反射](../evidence/jiangnan/J45b/J-drops.png)中做余雨，比较反射的完整程度与涟漪能见度。

```bash
python3 scripts/restore.py J40
scripts/cloud.sh scripts/river.py build/banks J-back --revision 45 --base J40 --sky jade --save
scripts/cloud.sh scripts/berthqa.py build/banks/J45.blend build/banks/seat.json
```

**J46 · 初滴**　墙面和石板湿，天空有雾，水面却只有风和航迹。近水一片平，船灯亮部连续，雨还没有落到河里。按秒打关键帧，在随水漂移的世界坐标上安排独立起始相位的雨圈，以凹凸节点叠在几何波与底纹上。对比[原水面](../evidence/jiangnan/J45b/J-drops.png)，[近处](../evidence/jiangnan/J46/J-drops.png)中央和右上有外环和一重弱波，[船边](../evidence/jiangnan/J46/J-wash.png)只剩一个浅圈，[东廊](../evidence/jiangnan/J46/J-back.png)不易觉察。保留扩散和衰减方式，再增加更短的波。

**J47 · 雨痕跟着流向走**　上一轮近处的环间距太大，细雨只有一种尺寸、同一扩散周期，倒影边少了被扰动的痕迹。第二组以 0.979 s 周期和更短的波长错开。固定镜位看 [80 帧](../evidence/jiangnan/J47b/J-drops-0080.png)、[84 帧](../evidence/jiangnan/J47/J-drops.png) 和 [88 帧](../evidence/jiangnan/J47b/J-drops-0088.png)。中间一滴从小圈扩成大环，中心跟着水流微移，桩子的黑影依然完整。保留这一版。[船边](../evidence/jiangnan/J47/J-wash.png)可见散点，[远处](../evidence/jiangnan/J47/J-back.png)仍很轻。下一步试空中细雨。

**J48 · 细雨落入镜头**　上一轮近水已有雨圈，离开水面仍觉空气静止，石桥画面也缺少前景的运动。沿直河段做三组轻微倾斜、速度各异的立体雨丝，让它们在水面前淡出，避开桥洞和船篷。看[东廊](../evidence/jiangnan/J48/J-back.png)右下和[舟边](../evidence/jiangnan/J48/J-wash.png)橹上方，前者在深水上过亮，后者近看像白短棒。看过[固定种子差分](../evidence/jiangnan/J48/streaks.json)后，保留三维运动和遮挡，下一步缩短、减淡并略加密度。一并将船、延迟尾迹和橹花重定位到同一段水巷的上游，以复查桥下对比。

**J49 · 余雨渐歇**　上一版右下有一根很亮的雨丝，[桥拱前](../evidence/jiangnan/J48b/J-through.png)恰好有一条直指斗笠，船尾出现高反差白点。把最近一段淡出，快门等效长度减到 9.6–16.7 ms，稀疏的大雨滴换成更多短雨。看[东廊](../evidence/jiangnan/J49/J-back.png)、[船边](../evidence/jiangnan/J49/J-wash.png)、[过桥](../evidence/jiangnan/J49b/J-through.png)和[同裁区](../evidence/jiangnan/J49/streaks.json)，亮点少了，水圈还在，取 J49。气氛偏暗，另试两种天光。

在 J48b 的 -6.43 m 航程上重开复核。[雨时钟与三组速度](../evidence/jiangnan/J48b/rain.json)在整段连续，桥洞区没有雨片，船舱的遮雨渐隐绑在船体的局部坐标上。遮雨近似采用包围区，水圈按着色计算，逐滴与雨丝没有强制一一配对。[五帧水面检查](../evidence/jiangnan/J48b/wake.json)通过，近处橹花随轴心移动。[168 帧](../evidence/jiangnan/J48b/voyage.json)与内缩的桥洞净距最小 0.557 m。右边缘到最后会裁入约 22% 画宽的船组范围，包含橹和水下点。后面需要真正移机跟随。从本轮起逐次诊断记录额外的进程 CPU 时间，不把并发耗时当作独占耗时。

**J50 · 江明雨歇**　原青灰天光压平了屋瓦，远处白墙和天空接近，廊下的物件不够分明。先固定船位、焦距和 5 采样，改变整组天光、雾色和曝光。[冷光](../evidence/jiangnan/J50i/J-back.png)的桥后能看清山影，左侧店铺偏暗。[暖光](../evidence/jiangnan/J50r/J-back.png)照出了瓦面和湿石的亮边，远楼又显淡。另在同一工程试制 Brook，保留暖侧光，同时把天空和纵深雾调回偏青的色相。[实渲](../evidence/jiangnan/J50/J-back.png)里廊下近石、茶寮白墙和桥后小楼各自能读，主方向选这版。关掉雾、雨丝和雨圈的[原景](../evidence/jiangnan/J50clear/J-back.png)中，柳树托住桥肩，乌篷和桥洞的轮廓依然错开，远山偏硬，楼阁与桥贴近，需在实拍运动中再查。

## 第三十次复盘 · J46–J50

| 原青灰 | 冷调 | 暖调 | 冷雾与侧光 |
|---|---|---|---|
| ![](../evidence/jiangnan/J49/J-back.png) | ![](../evidence/jiangnan/J50i/J-back.png) | ![](../evidence/jiangnan/J50r/J-back.png) | ![](../evidence/jiangnan/J50/J-back.png) |

选择雨歇时刻。近水保留两种波长，空中只留短雨。J50 重开后[雨层时间](../evidence/jiangnan/J50/rain.json)与[首尾波](../evidence/jiangnan/J50/wake.json)重测通过。后续用两条独立轨道检查入画、船头留白、舟子的剪影和短雨。优先解决固定过桥机位在片尾丢失船头的问题。

```bash
python3 scripts/restore.py J45
scripts/cloud.sh scripts/river.py build/riverlight J-back --revision 50 --base J45 --sky brook --save
scripts/cloud.sh scripts/rainqa.py build/riverlight/J50.blend build/riverlight/rain.json
scripts/cloud.sh scripts/plates.py build/riverlight/J50.blend build/off --mode clear --width 608 --samples 5 --bounces 3 --frame 84 --no-blur
```

**J51 · 先出桥**　固定摄影机会丢船头，桥洞外灯影的形变化小，船夫和后街的窗光黏在一起。以 -6.43 m 航程向右后移 2.35 m，焦点跟随船篷前箍。[首帧](../evidence/jiangnan/J51/J-archway-0001.png)水光从拱腹回到船顶，[中段](../evidence/jiangnan/J51/J-archway-0084.png)船头和灯贴近右侧，[末帧](../evidence/jiangnan/J51/J-archway-0168.png)保住了完整船身。重开[轨道](../evidence/jiangnan/J51/trajectory.json)和[投影](../evidence/jiangnan/J51/voyage.json)复核，168 帧的右侧留白最小还有 12.1%。但末段斗笠融进拱底。将斗笠网格中心投到前、后券面的名义椭圆查[剪影](../evidence/jiangnan/J51/silhouette.json)，27 帧至少有一面越界。这里只判断衬底，和净空测量分开。保留运动方向，下一轮增加后半段向河心的侧移。

### J50 · 第一张高清原件

[东廊原图](../showcase/stills/river/J50/J-back.png)由仓库原有的[托管作业](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49544811295)在免费标准 Ubuntu 运行器复开 [J50](snapshots/J50.json)渲染。Blender 4.5.17 LTS，2f5ec98689b8，四线程 Cycles CPU，1920×1080，36 采样、4 次反弹，无运动模糊，84 帧。渲染 297.032 秒，进程 1171.663 CPU 秒，峰值 3378.95 MiB，文件 2,809,001 字节。运行器在独立检出中核验了文件，随后在云端按源提交、工程、来源记录和帧哈希[取回](../showcase/stills/river/J50/remote.json)。

- 西侧店招、茶案与石阶，桥名，篷箍和绑扎比预览更易读。近处竖向雨滴显得粗，最靠近镜头的几滴像雪点。后续减少它们的截面并检查连帧。保留第一张原片，不覆盖。
- 已有托管作业只会在指定文件明确改变时触发。离线复渲使用 `python3 scripts/restore.py J50` 和 `scripts/cloud.sh scripts/plates.py checkpoints/J50.blend build/J50-original --frame 84 --samples 36 --no-blur`，不需触发新作业。复查既有高清及其回执用下方命令。

```bash
scripts/cloud.sh scripts/receive.py J50 49544811295 88dee9d250c66ac8a4270d9826a72ec6d73bc104
```

**J52 · 出桥看两岸**　原固定机位会切船头，西岸茶寮在边缘，灯笼和柱的相对位置没有变化。把过桥后的第二条轨道放在东廊旁，先看[近灯和船头](../evidence/jiangnan/J52/J-stern-0001.png)，从[主画面](../evidence/jiangnan/J52/J-stern-0084.png)经过，退到[茶寮与左岸](../evidence/jiangnan/J52/J-stern-0168.png)展开。左侧前进方向留白最小仍有 21.6%，[船和画框](../evidence/jiangnan/J52/voyage.json)及[相机路径](../evidence/jiangnan/J52/trajectory.json)检查通过。但最后右侧还剩小半盏灯，远楼似乎要压到桥栏，茶寮左边刚好收住。留前半段，改后半段的抬高和向左转幅。代码同时登记两条待对比的跟拍候选。

**J53 · 让斗笠走在亮处**　J51 的斗笠叠进拱石、后段船头偏右，前后船篷一直相互遮挡。相机更快地离开西岸向河心走，后半段稍抬高。看[起](../evidence/jiangnan/J53/J-archway-0001.png)、[中](../evidence/jiangnan/J53/J-archway-0084.png)和[收](../evidence/jiangnan/J53/J-archway-0168.png)。结尾能看到船舱内的帘子和舱板，斗笠大半落在青灰色的后景中，但尖端还贴着拱石，底边几乎触到船头，右缘留下半盏灯。采用横移，进一步后退和变焦段以留出水面。

**J54 · 灯出画**　J52 右上压着半盏灯，远楼首层贴着桥肩，水面在尾帧下部缺少转向的亮线。保持前半段，过了 84 帧再抬高、向左移视线。只重拍[126 帧](../evidence/jiangnan/J54/J-stern-0126.png)和[168 帧](../evidence/jiangnan/J54/J-stern-0168.png)。前一张近灯仍完整，后一张它已经退出，留下更远的檐灯。桥与楼仍在上下相接，但楼顶与天空分开，水映白墙成了从桥洞到船头的曲线。船身下方可见的水面变少。留下这个收尾，另验全段投影。

**J55 · 拱里的亮隙**　J53 的笠尖贴券、船头贴框、右灯被裁。保留起势与横移，拉长相机退距，末端收至 32.41 mm，视线低一点。看[起](../evidence/jiangnan/J55/J-archway-0001.png)、[中](../evidence/jiangnan/J55/J-archway-0084.png)与下表。拱肩下方的青雾托出斗笠，原先擦边的灯笼移入画面，船头与橙色碎影之间有了水的暗部。代价是船篷占画比例略小。选 J55。

### 第三十一次复盘 · 桥下至茶寮

|J51 跟船|J53 向河心移|J55 拉开与船的距离|
|---|---|---|
|![贴拱](../evidence/jiangnan/J51/J-archway-0168.png)|![抵边](../evidence/jiangnan/J53/J-archway-0168.png)|![离拱](../evidence/jiangnan/J55/J-archway-0168.png)|

两次取景都把船留在框内，但仅看矩形边界会漏掉斗笠和拱券的重叠。桥下选 J55，东廊选 J54。保留两条独立轨道与同一艘船的连续里程。下一步检验细雨、拱洞遮挡、泊位与镜头稳定性，再定成片的雨量。

**J56 · 廊下细雨**　近处粗滴像雪、白墙上有黑点、窄雨线在低采样下可能忽明忽暗。选雨线宽度，保持每条雨的中心、速度、起点和檐下避让，宽度收至原先的 43.8%，透明混合权重改为 0.0746。东廊[起](../evidence/jiangnan/J56/J-stern-0001.png)、[中](../evidence/jiangnan/J56/J-stern-0084.png)、[末](../evidence/jiangnan/J56/J-stern-0168.png)对比 J52 前两张和 J54 末张，天上少了两处短黑痕。水波和船身的倒影仍比雨线好读。缩图几乎看不出雨，只作候选，回看高清原片和连续帧再判断。

**J57 · 桥腹避雨**　桥影里的亮线、近岸的雨滴和远楼的淡窗争夺视线，船篷上的斑点在运动中也可能发跳。选与东廊相同的窄雨，实渲[起](../evidence/jiangnan/J57/J-archway-0001.png)、[中](../evidence/jiangnan/J57/J-archway-0084.png)、[末](../evidence/jiangnan/J57/J-archway-0168.png)。相对 J55，船头、石拱以及柳梢几乎不变，拱券内的暖光仍然是起幅的重心。连续两轮小样都很难凭肉眼评判雨丝，停调截面。用高清和时间序列查雨丝，换到贴岸和生活细节找补充静帧。

**J58 · 水边三处人的痕迹**　J56 的埠头只剩浅色小点、茶寮在画缘，远桥与人抢焦点。把视线移到住家门前。同一帧[茶寮](../evidence/jiangnan/J58/J-tea.png)的门扇灯架和瓷坛可辨，但案上的器物仍陷入暗部，棚顶也被切掉。[埠头](../evidence/jiangnan/J58/J-quay.png)有三层灯火和刚挂好的蓝布，右边止于桥脚。[沿河](../evidence/jiangnan/J58/J-lane.png)完整交代两岸与桥，但右灯被裁，笠帽贴到石阶。取埠头作岸线参考，把茶壶提到前景，登记两条待试的近摄视线。

**J59 · 落座**　J58 的茶案太暗，壶被凳子抢掉，门匾和瓷坛同在视觉中心。把眼位压低到提梁上方，光圈 f/4.67，焦点落在壶腹。[北侧](../evidence/jiangnan/J59/J-seat.png)遇到实体遮挡，黑区占了七成，淘汰。[南侧](../evidence/jiangnan/J59/J-sip.png)看得见券洞下的暖色水光。保留南侧，但船已驶出取景范围。远看够用的器物近看显出实心壶嘴、悬在壶身外的单色把手、空杯和无纹理漆面。先补桥下的船，再按近景精度重做案头。

**J60 · 此刻桥下有船**　南侧座位看不到船，亮窗落在拱心正中，茶杯内侧的阴影像一块白蜡。先选船行时刻。保持壶、相机和光源不动，沿已验证的水路回移 7.654 米，将船及船行波一同移到桥下。[同机位结果](../evidence/jiangnan/J60/J-sip.png)里船灯和倒影替代暖窗，但舟子被拱石遮住，乌篷和暗壶的视觉重量接近，壶身仍然单薄。

### 第三十二次复盘 · 从船头到案头

|东廊 J56|桥下 J57|茶席 J60|
|---|---|---|
|![东廊](../evidence/jiangnan/J56/J-stern-0084.png)|![拱下](../evidence/jiangnan/J57/J-archway-0084.png)|![茶席](../evidence/jiangnan/J60/J-sip.png)|

细雨已进入高清复核。桥下和东廊仍是两条正式运镜候选。茶寮保留视线与水路，需重制近景提梁、杯盏、水面和光线。J59 的北侧和 J58 的沿河不入选。

### 复开成片工程 · 东廊与船头细雨

两条轨道从 J45 分别恢复 [J56](snapshots/J56.json)、[J57](snapshots/J57.json)，不是渲染小样的临时相机。东廊 [J56 高清原片](../showcase/stills/river/J56/J-stern.png)来自[实际托管渲染](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49548121711)。第 84 帧，1920×1080，36 采样，4 反弹，四线程 CPU。300.253 秒，1183.697 CPU 秒，峰值 3378.75 MiB。用 `scripts/cloud.sh scripts/receive.py J56 49548121711 92c0af725c57fbf86048490993a2ed269dc1ef76` 核验。

![上 J50，下 J56，原大裁切](../evidence/jiangnan/J56/rain-compare.png)

原图像素左上 (372,723)，宽 784、高 258。相同帧、位置、朝向、焦段、灯光、种子和采样。上为 J50，有几滴接近白色椭圆。下为 J56，还可看见水面上斜落的细线，横向已明显收窄，船帮上的铜钉和弧线保留。J56 的相机也启用了跟焦，f/3.84，11.025 米，这张高清比较包含这项变量。J52 和 J56 的小样则有相同景深。选 J56 作为东廊原片。

[东廊逐项记录](../evidence/jiangnan/J56/qa/)显示 168 个相机位置，累计移动 2.792 米，速度从 0.179 到 0.736 m/s，镜头最小采样距离 2.731 米。船头最接近底边时还有约 8.12% 画高。帧间路径逐段投射，中心、四角与四边中点每六帧及尾帧抽查。三组真实落雨几何不参与镜头碰撞判定。水纹时钟和雨线运动、摇橹支点和掌握位置、舟子两脚、桥孔净空、行波与泊位另有专项检查。

**J61 · 提梁壶入近景**　壶身像两半相扣、把手没接到陶耳，杯内无茶。以近景可辨的实物层次重车壶足、腹、唇、盖钮，流嘴沿三次曲线向内折回形成空心，双耳用铜环衔接缠篾提梁。三只敞口小盏有圈足、青花边和不同高度的茶汤。草稿在壶嘴末端超出曲线时出现负数小数幂，改为端点延伸后出图。[同位重拍](../evidence/jiangnan/J61/J-sip.png)壶嘴朝着船灯，提梁弧线有了对应桥拱的意味，前杯能见茶色。保留。背后的一叶兰和后盏仍然切过提梁，壶胚太暗且光滑，茶托缺木纹。

[桥下逐项记录](../evidence/jiangnan/J57/qa/)显示镜头 7 秒移动 5.147 米，转向速度在 0.877–2.935 度/秒之间。船身投影离下边缘最少 12.61% 画高。168 帧中，斗笠顶点的几何中心反投影到拱券两端后都在轮廓内。最近是第 158 帧，离归一化椭圆边界 0.102，这只验证了中心，不能保证整圈帽沿和人物侧面没有遮挡。船体另按实际包络测得拱下采样余量最少约 0.56 米，视线上没有切掉船头。两条轨道均已通过 motion、voyage、wake、scull、arbor、rain、berth 项。橹叶最低点的采样深度约 0.50–0.54 米，桨柄、脚底和袖口数据见各自 scull.json。

**J62 · 案头受光**　壶下缘与茶盘融在一起、杯壁看不出厚度、铜环消失。加两片有实际面积的近处光源，以暖隔扇和冷水天为动机。相机与其余光照不动。[提梁与杯壁](../evidence/jiangnan/J62/J-sip.png)现在能读出薄厚，壶腹有从左到右的光带，壶和船的关系从双暗面变成近暖远冷。留灯位。暖色过强，釉面和紫砂缺少颗粒度差异，下一轮实做材质。

**J63 · 砂、釉与桐油**　J62 壶胚平滑、竹丝无色差、盘和旧梁共用黑漆。拆开材质，只替换茶案局部。用世界尺度调熟砂和积釉，以物体局部轴拉长木纤维。压低壶腹与茶汤亮度。[J63](../evidence/jiangnan/J63/J-sip.png)里木纹和提梁已能读到变化，壶身有一层细砂，杯壁却有点花。保留壶与托盘，降低釉斑反差；处理后盏与叶片穿过提梁的轮廓问题。

**J64 · 一人席**　提梁后方有两枚杯沿和叶片横穿，茶汤边缘偏直，釉色有粗斑。先清理提梁内的负形。将后盏收起，重排一人席，茶渍、水圈与水珠用实际微小几何保留在盘上。杯底放八瓣乌木托，减弱釉斑并缩小侧面盆栽。[同位](../evidence/jiangnan/J64/J-sip.png)提梁内现在只有砖缝与树干，壶与杯的轮廓能各自读出。保留这个更安静的摆法。水圈大半藏在壶后方，不把微小道具当作主视觉。

**J65 · 刻柳**　壶胚缺少可记住的特征，盖下到足圈空白大，主体和河岸柳枝没有联系。依实际壶身车削剖面逐点放样，枝与叶沿曲面变化宽度，米黄、深泥两色，压在壶腹下段。首次插值时 NumPy 标量和 Blender 向量类型不兼容，转换为普通浮点数后复拍。[刻柳](../evidence/jiangnan/J65/J-sip.png)在亮斑下方能读出一小枝，没盖掉壶的明暗转折。保留。

### 第三十三次复盘 · 近看一壶茶

|J60 原远景器物|J62 分离照明|J65 一人席、刻柳|
|---|---|---|
|![原](../evidence/jiangnan/J60/J-sip.png)|![灯](../evidence/jiangnan/J62/J-sip.png)|![新](../evidence/jiangnan/J65/J-sip.png)|

相同船行时刻、同相机、同采样比较，壶身、把手、茶盏有不同的光泽，桥和船透过虚焦仍可读。右下沿距杯托太近，左上留了残灯，船头灯又靠画缘。下一轮考虑构图和茶的余温。保留刻柳和无纹两版。

### 上沿复核 · 石榴头

[桥下 J57 原片](../showcase/stills/river/J57/J-archway.png)来自[托管作业](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49549406907)，1920×1080、36 采样、4 反弹，84 帧，f/4.5，焦距 32.41 mm。耗时 423.768 秒，进程 CPU 1674.977 秒，峰值 3382.68 MiB。船篷的压条、蓑衣、船头铜环、桥洞后的亮窗均可见。主栏顶端的石球正好顶到画外。为避免仅凭几张照片估计，将全部石榴头实际顶点投回 168 帧相机。按[逐帧结果](../evidence/jiangnan/J57/qa/headroom.json)有 81 帧超出上边缘，最差在第 55 帧，约 0.18% 画高，即 1080p 下接近 2 像素。J57 保留作对照，调整取景后再出过桥成片。

**J66 · 后移与取景**　J65 左上灯尾、右侧船灯、下方茶托离框都近。后退约 12 厘米并把视线移到右下。[实渲](../evidence/jiangnan/J66/J-willow.png)杯托已分开，船篷和倒影完整一些，壶身和提梁却切到左边缘。放弃机位，回原眼位只调整俯角和船行时刻。同期登记待验证的过桥焦段。

**J67 · 桥顶见天**　J57 石榴头擦边、最后灯位略挤、顶部进出太慢。保留相机位置和轨道，把焦距缩至 30.52 mm，目标点抬高 0.129 米。选[第 55 帧](../evidence/jiangnan/J67/J-archway-0055.png)和[第 84 帧](../evidence/jiangnan/J67/J-archway-0084.png)，桥顶和画框分离，[尾帧](../evidence/jiangnan/J67/J-archway-0168.png)能看全右边的竹篮。代价是右上多出圆窗和外檐边，船和桥的分量稍减。工程同时包含茶寮桌面升级，未改变船位。用较窄镜头作最后比较。这次提交还登记了茶席与桥下的待测变体。

**J68 · 桥边独坐**　J66 壶身裁断、灯在边缘、近处漆盘占比过大。回到 J65 的位置，将视线稍压低、焦距改至 26.452 mm，船站位改至 −8.28 米。[复拍](../evidence/jiangnan/J68/J-after.png)壶盖与杯托上下都留出空间，船灯离框，下方水里见到一点橙光。后座的船夫被遮，不影响主角是茶。留这一版试余温。

**J69 · 茶烟初试**　杯中茶没有热度、杯缘略平、杯口和壶嘴之间留了一处空隙。从实际茶汤表面起，在 24.2 厘米的体积中用三维噪波、渐扩半径、侧风和随高度消散的密度场模拟一缕蒸汽。保持镜头、种子及照明不动。[失败实渲](../evidence/jiangnan/J69/J-after.png)像一列亮点，特别是杯口到壶嘴之间。拒绝这版。保留 J68，对同一采样的体积原像、雾距与合成比较局部。

**J70 · 拱上留白**　J67 右上角短暂带入一段挑檐，船灯小了一点，收尾留水偏多。相机位置不动，取 32.343 mm，视线相对 J57 抬高 0.218 米。对照[起幅](../evidence/jiangnan/J70/J-archway-0001.png)、[第 55 帧](../evidence/jiangnan/J70/J-archway-0055.png)与[收尾](../evidence/jiangnan/J70/J-archway-0168.png)，右墙仍有一枚小圆窗随跟拍出画，檐角干净，桥头和斗笠上下两条缝都看得见。选 J70 复核。

### 第三十四次复盘 · 给主体留出呼吸

|J57 顶边|J67 广角|J70 较窄镜头|
|---|---|---|
|![裁边](../evidence/jiangnan/J57/J-archway-0084.png)|![广角](../evidence/jiangnan/J67/J-archway-0084.png)|![留白](../evidence/jiangnan/J70/J-archway-0084.png)|

J66 的茶席重拍切到提梁，回到 J68 保留整只壶和杯托，J69 亮点失败后先做局部。过桥保留 J70、东廊保留 J56。下一步把 J70 的实际几何再投影到 168 帧，做成片，另检查水汽原像。

### 蒸汽通道检查

[同一次裁切](../evidence/jiangnan/J69D/run.json)，12 采样，192×270。用 `scripts/cloud.sh scripts/steamstudy.py checkpoints/J69.blend build/cup 12` 复核。最初试验用压缩的 J69.blend，归档恢复得到相同项目的解压字节。四个输出来自同一次渲染，时间只在首个文件计入，距离和雾通道是显示变换后的定位图。

|未合入远雾|Mist|Z 替代 Mist 后的成图|Z 原通道预览|
|---|---|---|---|
|![原](../evidence/jiangnan/J69D/before-fog-0084.png)|![Mist](../evidence/jiangnan/J69D/mist-0084.png)|![Z](../evidence/jiangnan/J69D/depth-0084.png)|![Z 距离](../evidence/jiangnan/J69D/z-distance-0084.png)|

原始画面已能见一缕柔和的水汽。粒状亮点在 Mist 中出现，替换成 Z 仍有。体积内发生散射时，逐样本的距离不能当作背后石桥的表面距离。停止调采样或换深度插口，改为同机位单独测不含茶汽的雾距，主图仍保留真实体积光。

**J71 · 分开测距**　J69 的白点、蒸汽边界断裂及误染远雾在通道检查中指向同一原因，Z 替换也没有解决。单独建立只排除茶汽的雾距视图层，三采样，固定镜头不动。原图层仍有体积散射。[重拍](../evidence/jiangnan/J71/J-after.png)杯口到壶嘴的亮点消失，茶面有朦胧的浅色。一缕白气过直、头部偏淡，试稍变方向和浓度。

**J72 · 近水余温**　J71 烟气同向上升、顶部不易读，左侧刚好擦过壶流。令上升时横向漂移再偏约一厘米，收窄起始半径、增加局部密度，继续使用独立的雾距层。[仍在同一位置的杯](../evidence/jiangnan/J72/J-after.png)向石桥前送出略弯的浅色气流。没有重新出现白点，右侧船灯和左边刻柳仍然最醒目。选择 J72 作茶寮高清试印。只给这一张静帧加蒸汽，密度场没有动画。

### J70 取景复核

[复开轨道](../evidence/jiangnan/J70/qa/trajectory.json)后，沿 168 帧将石榴头所有顶点投影至镜头平面，另按每帧的船体包络量下沿。[原版](../evidence/jiangnan/J57/qa/headroom.json)有 81 帧裁切，[新取景](../evidence/jiangnan/J70/qa/headroom.json)没有越界。最窄的上沿在第 71 帧，3.575% 画高。末帧船在下方的余量最小，9.752% 画高。第 158 帧的[斗笠投影](../evidence/jiangnan/J70/qa/silhouette.json)离拱券内边界最近，仍在其内。主运镜取 J70，J57 的高清图保留作修正前对照。

```bash
python3 scripts/restore.py J70
mkdir -p build/recheck-J70
scripts/cloud.sh scripts/motionqa.py checkpoints/J70.blend build/recheck-J70/trajectory.json
scripts/cloud.sh scripts/voyageqa.py checkpoints/J70.blend build/recheck-J70/voyage.json --frame-guide
scripts/cloud.sh scripts/archview.py build/recheck-J70
scripts/cloud.sh scripts/archtop.py checkpoints/J70.blend build/recheck-J70
```

用复原的 J70 再查[船头行波](../evidence/jiangnan/J70/qa/wake.json)、[橹与持桨动作](../evidence/jiangnan/J70/qa/scull.json)、[柳枝](../evidence/jiangnan/J70/qa/arbor.json)、[雨线与时标](../evidence/jiangnan/J70/qa/rain.json)、[泊位和麻缆](../evidence/jiangnan/J70/qa/berth.json)，均通过对应检查。上述工程验证与成片的逐帧解码检查各自独立。

### J73–J75 · 雨后的青色

**J73**　[东廊原图](../showcase/stills/river/J56/J-stern.png)远山偏平，水下暗部染绿，茶寮牌匾的暖光与船灯相近。先用固定亮度曲线把雾和墙的颜色推向青绿，单独保护暖窗。看 [R01](../evidence/jiangnan/J73/J-stern.png)，桥洞更亮，船上油灯与水道出现冷暖对比。问题是白粉墙也泛绿，暖灯太橙，暗部略灰。

**J74**　保持同一次 Cycles 原始曝光，收回 R01 的暖色放大，降低绿色中间调，将明度低端分成微蓝的水和偏褐的木。边角收光中心略向左。[R02](../showcase/stills/river/J56print/J-stern.png)保留了灯下方几段橙色，桥洞反而可以见到更蓝的水雾。白墙还带天光色，亮部暖灰，比 R01 的全景发青协调。保留此版，船头的暗处仍需在动态里看。

|Cycles|R01|R02|
|---|---|---|
|![原](../showcase/stills/river/J56/J-stern.png)|![青绿](../evidence/jiangnan/J73/J-stern.png)|![蓝灰](../showcase/stills/river/J56print/J-stern.png)|

**J75**　从[未调色的 22 帧](../evidence/motion/pilots/J56/source/river-test-raw.mp4)看桥檐和木纹轻闪，灯影随水纹断开，篷骨在低亮处很细。先将本帧与前后两幅按运动对齐，只取速度接近、差异有限的同一块面，减轻连续低采样时的跳动。高反差细线与水面不一致处保留本帧。叠用 R02 得到[试片](../evidence/motion/pilots/J56/river-test.mp4)。[实帧检查](motion-river.md)里木牌仍有轻微变化，石桥题额、麻缆和踏步较稳定。此段不含片头、片尾。保留整条轨道渲染，完成后单独复评接缝。

### 第三十五次复盘 · 蒸汽和灯影

J71、J72 保留独立测雾，茶不需要再加白色亮点。J73、J74 用一张底片分别看偏青和蓝灰，在两种显示尺度下选 R02。J75 的八处局部没有明显重影，湿石上微弱反射和水波的颜色没有变成同一片黑。下一步用过桥和茶席各自的原图比较，色调取舍按镜头决定。网页与离线分开[审图](realtime.md)。

### J76–J78 · 暗处的木头

**J76**　[桥下相机原图](../showcase/stills/river/J70/J-archway.png)的桥额、斗笠和水中船首都完整。右岸墙纹偏暖，天空灰平，近侧船舷一片黑。沿用东廊同一曲线做[首版](../evidence/jiangnan/J76/J-archway.png)。水雾与东廊衔接更顺，桥下却比东廊暗，最下面两片船板几乎并在一起。

**J77**　左上枝叶发闷，拱下蓑衣与布帘不分，船底细节尤其少。把曝光中心移到船身一侧，稍微抬起暗部并减小暗角，[R03](../evidence/jiangnan/J77/J-archway.png)恢复榫接高光，斗笠后面更透，黑木内部仍需要辨认。

**J78**　再整体变亮会削弱水流的白亮反光，增加天光会让檐内发蓝，直接加饱和会使篷灯偏橘。对低亮度里微偏红的木色提高输出，明度越高、越接近中性色提升越少。同时稍降原先暖色的增量。[R04](../showcase/stills/river/J70print/J-archway.png)船身的两道板缝和船首竖材可以分开，船底仍与自己的影子相接。暖木与灯在近处同色，远处的窗偏白。定为这一个镜头的静帧版。后续还要检查色彩选择在连续帧中是否引出噪点。

|东廊用色|抬起近处|保留黑水|
|---|---|---|
|![R02](../evidence/jiangnan/J76/J-archway.png)|![R03](../evidence/jiangnan/J77/J-archway.png)|![R04](../showcase/stills/river/J70print/J-archway.png)|

### J79–J80 · 把画面放到原大

[J72 高清原件](../showcase/stills/river/J72/J-after.png)的提梁、茶汽与壶上刻柳都在焦内。盘沿有黑色斑点，最近端的边条不齐，远处桥栏虚化边缘有白蓝散粒。这些问题在 640 像素宽的小图上不够明显。保留整张原件，以下两轮先做 1920 × 1080 相机下的局部重渲。

**J79**　茶盘的四条边框相互穿过，两片上表面等高，重合处出现方形黑斑。去掉原来的四个长方体，重做成各自有 45° 斜面的格角，单端退 0.16 毫米，口沿倒角 0.91 毫米。看近侧转角，黑斑消失，留下一道由内向外的木缝。边框略收窄，跟随原桌位置。

|J72 原尺寸裁切|J79 同处重渲|
|---|---|
|![重面](../evidence/jiangnan/J72/crop/old-lip.png)|![木缝](../evidence/jiangnan/J79/lip.png)|

**J80**　左上栏杆小孔的天光跳点，右侧柳叶前的空气发脏，体积茶汽仍需和远处区分。先处理最大一处栏杆孔。独立测距层为 3 样，近景景深使每个间隙的远近样本变化大。将高斯滤波放在雾浓度的非线性变换之后，只平滑雾的混合权重，半径参数横纵各 7 像素。栏杆外远处的天光柔和下来，暖窗仍能分开。保留这次改动。下图左侧按整张图的像素截取。右侧用 Blender 裁切，因归一化坐标取整比左侧高 1 像素。

|J72 远处开口|J80 同处重渲|
|---|---|
|![颗粒](../evidence/jiangnan/J72/crop/old-pier.png)|![雾层](../evidence/jiangnan/J80/crop/pier.png)|

```bash
python3 scripts/restore.py J72
scripts/cloud.sh scripts/tea_review.py build/check-lip 79 lip
scripts/cloud.sh scripts/tea_review.py build/check-pier 80 pier
scripts/cloud.sh scripts/river.py build/tea-screen J-after --id J80 --revision 80 --width 640 --samples 6 --bounces 3 --sky brook --base J72 --station -8.28 --save --frames 84
```

### 第三十六次复盘 · 一处收光，一处留缝

J76–78 的 R04 更适合拱下的黑木。与东岸远景相比，船头近很多，船舷能看清两三块板的厚度会影响体量感。J79、J80 在同一茶席上分别解决木工接头和散点。回到[原 J72](../evidence/jiangnan/J72/J-after.png)的 640 × 360、6 样、3 次反弹做[复开整幅](../evidence/jiangnan/J80/J-after.png)。斜缝清楚，石栏虚化时仍有起伏，杯口以上那缕白气和盘上水滴都留着。[工程](snapshots/J80.json)已在远端回读。取 J80 为茶席的出片工程，高清原图出来后检查茶和倒影相对主镜头是否过暖。之后只在实际画面需要时改色。

#### J80 高清复核

[原图](../showcase/stills/river/J80/J-after.png)检查木盘右前角、木盘左后角、桥上栏板。斜接缝的颜色随木纹转向，桥头在焦外仍有深浅差，未发现 J72 的黑方块和密集亮粒。原图倒影稍绿，茶席、石壁、篷灯都偏暖，虚焦灯比杯盏亮。沿用[东廊 R02](../showcase/stills/river/J80print/J-after.png)后河面回蓝，壶和茶的饱和度分开，盘内暗木略深。右边的船灯仍是最亮处，顺着壶嘴能看过去，保留。光照的两档 WebP 以同一套 R02 为准，原 PNG 单独保留。

## J81–82 · 让补光随船过桥

[J70 的第一段连续实渲](../evidence/motion/pilots/J70/bridge-test.mp4)让右拱面突然发亮，舟子颈后与斗笠几乎同色，几帧雨线比远窗更亮。先解决随船移动的三角白斑。固定第 103 帧，1280 × 720 中取左上 (492,174) 开始的 433 × 269。12 样、3 次反弹、种子 3527，三次都用 J70 原相机和原动作。裁边会影响降噪器看得到的像素，比较只在三张相同裁边的原图间做。

|J70 原布光|J81 关掉补光|J82 收小并移近|
|---|---|---|
|![桥边白斑](../evidence/jiangnan/light/J70/arch-0103.png)|![全关](../evidence/jiangnan/light/J81/arch-0103.png)|![收光](../evidence/jiangnan/light/J82/arch-0103.png)|

- J81 只关掉父级在船上的“船尾 · 对岸漫反光”。亮斑随即消失，但帽檐、领口、肩上蓑衣几乎成一团，篷最左侧边线也淡。保留这张隔离原因，继续调整灯位。
- J82 把直径 2.12 米、23.7 W 改成 0.923 米、5.844 W，向中线移 0.985 米同时下调 0.401 米，重新朝向舟子。石面与暗拱平顺，帽檐下留有一小道暖光，肩上的细纹更清楚。亮雾仍是轮廓最主要的衬底。保留 J82 继续校验，整段必须用同一套光。
- 云端 [168 帧扫描](../scripts/arch_light.py)每帧测灯盘的中心和四圈共 385 个点，桥厚左右各外扩 0.224 米，两轴各向内收 0.035 米。这个距离是椭圆近似的保守余量，只反映整数帧的采样位置。[J70](../evidence/jiangnan/light/J70/sweep.json) 有 131 帧越过预留范围，不代表这 131 帧都有可见瑕疵。[J82](../evidence/jiangnan/light/J82/sweep.json) 0 帧越界，最小余量 0.169 米。[J56](../evidence/jiangnan/light/J56/sweep.json) 走另一段水路，灯盘全程在桥体范围之外，沿用原方案。

```bash
python3 scripts/restore.py J70 J56
scripts/cloud.sh scripts/arch_light.py build/arch-local
scripts/cloud.sh scripts/arch_light.py build/stern-local --source J56 --variants 70 --frames
scripts/cloud.sh scripts/river.py build/through J-archway --id J82 --revision 82 --width 608 --samples 5 --bounces 3 --sky brook --base J70 --save --frames 84,103,168,1
```

#### J82 整幅与 J83 隔岸

|J70 首尾|J82 首尾|
|---|---|
|![开头](../evidence/jiangnan/J70/J-archway-0001.png)|![新开头](../evidence/jiangnan/J82/J-archway-0001.png)|
|![结尾](../evidence/jiangnan/J70/J-archway-0168.png)|![新结尾](../evidence/jiangnan/J82/J-archway-0168.png)|

[第 84 帧](../evidence/jiangnan/J82/J-archway-0084.png) · [第 103 帧](../evidence/jiangnan/J82/J-archway-0103.png) · [工程](snapshots/J82.json) · [复开轨迹](../evidence/jiangnan/J82/qa/trajectory.json)

第 1 帧拱顶一小片亮色、第 168 帧船头灯上方泛白的石块都回到暗处。首尾的水位、反射与船的剪影保留。608 × 342，5 样，3 次反弹。远端独立取回的工程解压后逐字节匹配，对比 J70 全部 168 个相机姿态、视线、焦点和曝光，差别只在工程名和文件摘要。

|J80 茶席|J83 茶席|
|---|---|
|![亮角](../evidence/jiangnan/J80/J-after.png)|![收回](../evidence/jiangnan/J83/J-after.png)|

在[无前景茶席的辅助图](../evidence/web/light/J80/radiance.png)里看到拱内偏上的白角，回到原片，茶壶上方的窗与亮角连成了一团，水面短反光略抢眼，仓篷很暗。先换成刚刚测过的 J82 小灯，保持 J80 船位 −8.28 米和原有景深、分层雾。640 × 360，6 样，3 次反弹。白角退去，远窗仍亮，水里一道白反光也窄了。茶盏和壶口没有变化。保留 [J83](snapshots/J83.json)，下一步核对高清与网页遮挡。

```bash
python3 scripts/restore.py J80
scripts/cloud.sh scripts/river.py build/tea-lamp J-after --id J83 --revision 83 --width 640 --samples 6 --bounces 3 --sky brook --base J80 --station -8.28 --save --frames 84
```

**J83 高清回读**　[旧展示版](../showcase/stills/river/J80print/J-after.png) · [新展示版](../showcase/stills/river/J83print/J-after.png) · [新原片](../showcase/stills/river/J83/J-after.png) · [转运与 SHA-256](../showcase/stills/river/J83/remote.json)

![J80 与 J83 同位置比较，窗顶白斑消失](../evidence/jiangnan/J83/hd/window.png)

两次均为第 84 帧，1920 × 1080，36 样、4 次反弹。逐字段核对两次拍摄，除计时、内存和图像文件信息外，帧日志完全一致。上图从 R02 展示版各取左上角 1120,0，406 × 318 像素。白角从窗顶消失，拱底回到暗处，远窗、柳叶、篷顶与茶席层次仍在。近处壶身刻柳与提梁的清晰度保持，杯中茶汤略虚，壶口为合焦主体。保留 J83。

**J82 高清回读**　[原片](../showcase/stills/river/J82/J-archway.png) · [展示版](../showcase/stills/river/J82print/J-archway.png) · [远端回读](../showcase/stills/river/J82/remote.json) · [逐帧比较](motion-river.md#j82-同一秒复验)

![第 84 帧，左为 J70，右为 J82](../evidence/jiangnan/J82/hd/stone.png)

逐项对照 J70 与 J82 第 84 帧的高清拍摄日志，除了计时、内存和文件信息之外均相同。R04 展示版从 1012,294 截取 398 像素见方。船篷到券石上一道斜向亮痕消失，拱内的石纹更加连续，船灯还能看清纸肋。近景水面仍有一块亮倒影，位置在船下方，未遮住橹叶。保留 J82，与茶席采用同一套灯光修正。

## J84–J86 · 窗前有声，桥下舟来

茶席静帧中，船身停在画面的右侧，壶口对着船灯，左近右远。把[原工程](snapshots/J83.json)直接播放，第一帧船灯已经到桥中，末帧舟子几乎出了画面。镜头没动、船和接下来的过桥镜头重复一段水路、视线一直留在壶上。先解决时空关系。以下均为 480 × 270、4 样、3 次反弹、种子 3527，原光、26.452 mm、f/4.67、原始 AgX。工程按 J83 和下方命令恢复，J83 高清展图单独保留。

|版本|第 1 帧|第 84 帧|第 168 帧|
|---|---|---|---|
|J83 直接播放|![窗](../evidence/jiangnan/J83-start/J-after-0001.png)|![茶](../evidence/jiangnan/J83-start/J-after-0084.png)|![船尾](../evidence/jiangnan/J83-start/J-after-0168.png)|
|J84 退轨，焦点随壶|![被格扇遮住](../evidence/jiangnan/J84/J-after-0001.png)|![露船头](../evidence/jiangnan/J84/J-after-0084.png)|![灯色散开](../evidence/jiangnan/J84/J-after-0168.png)|
|J86 移轨，转焦|![茶具](../evidence/jiangnan/J86/J-after-0001.png)|![提梁](../evidence/jiangnan/J86/J-after-0084.png)|![篷灯](../evidence/jiangnan/J86/J-after-0168.png)|

- **J84** 将中间帧的舟站由 −8.28 米提前到 −12.77 米。船体、桨叶、船灯与水迹一起移动。摄影机从侧前方退到窗边，靠近画框的壶嘴逐渐让出拱下水面。第 84 帧右边才露出船头，收镜时船未驶出拱洞。问题是起镜的窗格穿过壶，结尾焦点仍留在前景，杯托离底边太近。
- **J85** 保留 J84 机位，先看叙事能否交给船灯。取第 86–147 帧的平滑曲线，在屈光度空间插值，目标逐帧从壶盖到随船移动的舱外灯。焦距固定，焦平面沿光轴移动。在末帧对比，纸灯的两侧、篷面竹筋和船舷利落许多，壶身小刻纹收进焦外，中段有两边都偏软的时刻。保留转焦，需处理窗格与下沿。

|第 116 帧，1.351 米|第 147 帧，9.361 米|第 168 帧，9.059 米|
|---|---|---|
|![半途](../evidence/jiangnan/J85/J-after-0116.png)|![灯起](../evidence/jiangnan/J85/J-after-0147.png)|![合焦](../evidence/jiangnan/J85/J-after-0168.png)|

### 第三十七次复盘 · 光也得留在拱内

J81–83 去掉补光穿出石拱的亮面，原有船夫轮廓与篷灯得以保留。J84–85 从固定近景找到接过桥的动作，焦点顺着壶嘴指向船灯。比较[真实同秒片段](motion-river.md#j82-同一秒复验)与静帧可见，单张检查漏掉了拱内白角，试拍首尾也未说明窗框穿模的具体位置。下一步先沿真实轨道逐帧检查固体，再调杯口白气与转焦速度。

**J86** 优先从结构上避让窗棂。把整条轨道向水面移 107 毫米，起点看高 14 毫米，终点看低 29 毫米。首帧茶具与格扇完全分离，末帧接近杯托底部的木色多出一线，水面反光留在船下。代价是尾帧右侧船头靠边，近柱刚好落在壶嘴后。中间帧白气细，和柱色过近，继续检查。取 J86 轨道。

[窗口几何测试](../scripts/tea_clearance.py)在 J83 的实际固定窗格和槛窗上逐段测两条候选轨道，并按 13 × 9 的视锥取样检查近裁面。J84 在 60 到 61 帧之间穿过一次，最近相距 0.32 毫米，73 帧有射线在近裁面以内遇到窗体。J86 无交叉、无近裁命中，最近相距 80.25 毫米。这里只覆盖西四号屋的两组实物，近裁按离散样点检查。详见[全部 168 帧记录](../evidence/jiangnan/J86/window.json)。

```bash
python3 scripts/restore.py J83
scripts/cloud.sh scripts/take.py checkpoints/J83.blend build/J83-start --frames 1,168,84 --width 480 --samples 4 --bounces 3
for n in 84 85 86;do
  f=1,168,84
  if [ "$n" = 85 ];then f=168,116,147;fi
  scripts/cloud.sh scripts/river.py "build/J$n" J-after --id "J$n" --revision "$n" --width 480 --samples 4 --bounces 3 --sky brook --base J83 --frames "$f"
done
scripts/cloud.sh scripts/tea_clearance.py checkpoints/J83.blend build/window-83.json
```

## J87–J89 · 热气从杯口升起

J86 的白气停在杯上，一离开杯面就消失在木柱里，远看又像从壶嘴里出来。先让气流有自己的速度。在[取样对照](../evidence/jiangnan/J90-focus/comparison/reading.json)里，固定 1280 × 720 的镜头和实际曝光，截取 240 × 424 局部，12 样、3 次反弹。每行从左到右为 J86、J87、J88、J89，每列从上到下为第 17、48、84 帧。每个时间点内的相机、焦平面、采样和裁边逐项相同。跨行时相机在移动，裁框跟着杯口。

![四版杯口蒸汽的相同裁边重渲](../evidence/jiangnan/J90-focus/comparison/vapour.png)

- **J87** 固定体积外壳与杯中液面，把内部三维噪声和弯曲相位以每秒 85 毫米的参考速度向上输运。两次起镜用 480 × 270、4 样重渲，[J86](../evidence/jiangnan/J86/J-after-0001.png) 与 [J87](../evidence/jiangnan/J87/J-after-0001.png) 的 RGB 逐像素相同。第 48 帧白气的弯折偏到右侧，杯口上方仍看不太清。这是程序化体积动画，未求解流体。
- **J88** 起雾偏淡，杯口附近缺少连续的细流，顺着壶嘴有一处叠影。保留运动，密度乘 1.89。第 17 帧茶面上方出现轻薄的一层，第 48 帧与木柱的暗色分开。看 [116](../evidence/jiangnan/J88/J-after-0116.png)、[143](../evidence/jiangnan/J88/J-after-0143.png) 和 [163](../evidence/jiangnan/J88/J-after-0163.png) 的整幅，最后一段很像壶嘴也在吹气。
- **J89** 优先隔开壶嘴与杯口的白气，同时抑制液面附近的横摆与外壳切边。横摆从起点 6.8% 缓放到 84 毫米高度的 100%，振幅改为 14.3 毫米，向河面方向倾斜并放宽外壳。17 帧有细小的弯曲，48 帧壶嘴右上出现一线深色分隔，84 帧能看出白气从茶面延伸到木柱。143 帧远离焦平面时仍有局部重叠，保留这一版，用连帧检查。

## J90 · 见灯转焦

![左 J89，右 J90，96、116、143 帧](../evidence/jiangnan/J90-focus/comparison/focus.png)

J89 的对焦过早离开壶身，中间两处都有些软，等船灯真正清晰时船头已快到画面右边。只动对焦曲线。以第 96 帧刚露出半盏灯为参照，把第 86–147 帧的变化收进第 92–129 帧。固定 512 × 288、5 样、3 次反弹和每帧位置。第 96 帧壶身刻纹稍锐，116 帧焦平面从 1.295 米变为 2.107 米，远窗、灯脚和船头更清楚，代价是铜边小碟的轮廓提早软化。143 帧两版都已能读出船篷的竹筋。取 [J90 可编辑工程](snapshots/J90.json)进入连帧试拍。恢复后与原始压缩工程解码逐字节比较，149711591 字节一致。

### 第三十八次复盘 · 看见茶，也要看见来船

这五轮从窗格穿镜开始。J86 回到实物净距，J87–89 将可动的体积留在茶面上方，J90 用来船决定转焦的时间。近处的壶身和船篷的比例已能在同一个镜头交代，灯是从拱后出现的。仍要看焦点变化在实际 24 fps 下会不会突兀、体积在低采样下的闪动和船头距画框右边的余量。J83 继续作静帧，J90 的船、光源和镜头按动态镜头单独核验。

```bash
python3 scripts/restore.py J83 J90
for n in 86 87 88 89;do
  scripts/cloud.sh scripts/tea_crop.py "build/tea-detail-$n" "$n" 17 48 84
done
for n in 89 90;do
  scripts/cloud.sh scripts/river.py "build/tea-focus-$n" J-after --id "J$n" --revision "$n" --width 512 --samples 5 --bounces 3 --sky brook --base J83 --frames 116,96,143
done
scripts/cloud.sh scripts/tea_compare.py build/compare-porcelain
scripts/cloud.sh scripts/river.py build/window-take J-after --id J90 --revision 90 --width 640 --samples 7 --bounces 3 --sky brook --base J83 --frames 1,84,168 --save
```

## 过桥后的取景

东廊 J91 与听雨桥 J92 解决同一个[雾量问题](air.md)，相机及航速与原版一致。新增的[南岸河湾](cove.md)是独立的反向构图，先看山墙与屋面，再看船灯位置。原始北向轨道独立保留。
