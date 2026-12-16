# 一间殿与一叶舟 · 三维拆装

双景六条网页镜头以[窄幅移动](realtime.md)保留离线光影。要从背后看斗栱，或把油篾掀起来看弯弓，可以转动这两套独立构件。[获取独立包](../showcase/web/guanzhi-parts.zip)，[嵌入示例](../web/parts/README.md)。正式网页选用双面明间。首版直接重开[明间](snapshots/Mingjian.json)和[乌篷船](snapshots/Skiff.json)的两条分解动画，保留八层、七层各自的真实几何、法线与位移。两份 GLB 没有投影贴图。它们用于讲解原作的分组和外形，未绘制全套隐蔽榫卯，不能据此施工。

| 初次合拢 G01 | 柔光 G02 | 缝隙 G03 | 投影 G04 | 校准 G05 |
| --- | --- | --- | --- | --- |
| ![朱柱](../evidence/web/parts/G01/bay-whole.png) | ![柱面反光](../evidence/web/parts/G02/bay-whole.png) | ![窗纱偏黑](../evidence/web/parts/G03/bay-whole.png) | ![檐下](../evidence/web/parts/G04/bay-whole.png) | ![窗纱](../evidence/web/parts/G05/bay-whole.png) |
| ![船篷](../evidence/web/parts/G01/boat-whole.png) | ![反光](../evidence/web/parts/G02/boat-whole.png) | ![船肋](../evidence/web/parts/G03/boat-whole.png) | ![投影](../evidence/web/parts/G04/boat-whole.png) | ![分件](../evidence/web/parts/G05/boat-whole.png) |

## 第一次五轮复盘 · G01–G05

同一云端 Chromium、WebGL2、正交视点、底色和截图尺寸。每版两套合拢、展开和六个单层，从浏览器读回像素并检查 48 个时点。以下按每次看到的问题和取舍记录。每个目录都有当次截图索引和实测记录。

1. [G01](../evidence/web/parts/G01/review.json) 将固定角度视频改成可转动的实体，能看到开间背面和船内结构。柱侧平、瓦面有细碎白点、梁枋像贴上去的。先解决反射面积。
2. [G02](../evidence/web/parts/G02/review.json) 在浏览器里生成两块软光和长顶光，用 Three.js 的预过滤环境贴图提供不同粗糙度的反射。红柱有纵向亮带，瓦色区分也比首版清楚。柱脚仍亮、窗棂和绢心深度相近、船板缝不易读。先处理接触面。
3. [G03](../evidence/web/parts/G03/review.json) 逐层建 BVH。每个不同的点和法线组合用 96 个球面方向中朝外的一半射线，余弦加权，按距离平方衰减。殿与舟的范围分别为 44、18 厘米，法线偏移 1.8、0.8 毫米。瓦沟、斗栱层次加深，窗纱暗、柱脚黑、跨层构件还缺投影。先让檐口能遮到门扇。
4. [G04](../evidence/web/parts/G04/review.json) 加入 1536 方形阴影图，按层位重新取景，绕行时复用。檐下有了明暗边界。绢心更暗，柱脚发黑，船篷反射又减弱了。优先修正过密的遮蔽。
5. [G05](../evidence/web/parts/G05/review.json) 绢心只保留 42% 的遮蔽差，朱漆与石头 53%，釉面 80%，其余 76%。按六位量化后写到线性顶点色中。窗棂重新从浅底上读得出来，础石仍有凹凸。保留此版几何和遮蔽。船篷暗、船板偏亮，且薄杆件在斜视角仍有锯齿，接下来分开处理两件展品的光和显示比例。

## 和 Blender 逐项核对

[提取](../web/tools/parts_mesh.py)对齐每个物体的世界矩阵与父层的位移，检查全部 48 帧没有独立形变或旋转。第 7 帧求值后转为 Y 向上、米制，按层、按材质合并。读取 Principled BSDF 的基础色、粗糙度和金属度，节点连接的底色取材质的显示色，粗糙度取输入缺省值。未移植 Cycles 的程序纹理、织物细痕和凹凸网络。棚拍光为本模块原创。[离线拆解](../showcase/breakdown/)保留着色器原貌。

[烘焙](../web/tools/parts_ao.py)按层分开，分开后相邻层的暗印不会固着在表面。详见[明间](../evidence/web/parts/bay-ambient.json)和[篷船](../evidence/web/parts/boat-ambient.json)的每层射线记录。[打包](../web/tools/parts_glb.mjs)用每层统一尺度与 16 位局部位置、8 位带符号法线、索引重排和 meshopt。无压缩版通过 glTF Validator。压缩版本逐个属性缓冲展开逐字节比对，按三角形检查索引，只允许循环换起点。记录里单列源零面积面与量化导致的坍缩。动画保留源帧 1–48，第 49 键重复末帧以足两秒。

| 核对项 | [明间](../evidence/web/parts/G05/bay.json) | [篷船](../evidence/web/parts/G05/boat.json) |
|---|---:|---:|
| GLB 字节 | 1,337,404 | 1,241,624 |
| 原有零面积三角形 | 1,176 | 1,796 |
| 量化坍缩 | 16，合计约 5.47 × 10⁻¹⁰ m² | 0 |
| 单轴顶点最大误差 | 0.0605 毫米以内 | 0.0478 毫米以内 |
| 浏览器逐层位移最大误差 | [0.000954 毫米以内](../evidence/web/parts/G05/bay-moves.json) | [0.000239 毫米以内](../evidence/web/parts/G05/boat-moves.json) |

在已核验云端执行，依赖使用 [web 锁文件](../web/package-lock.json)。入口需要两份已验证的结构动画工程，不能拿成片布景替代。历史版 G01、G02 省略打包最后一个参数，G03、G04 在最后追加 direct。早期浏览器程序按[脚本指纹](../evidence/web/parts/shaders.json)分别保留，可把相应字符串写到 build 下临时 JS，再通过 GZ_STAGE 指定。

~~~bash
scripts/setup-cloud.sh Mingjian Skiff
scripts/cloud.sh web/tools/parts_mesh.py build/parts-source
scripts/cloud.sh web/tools/parts_ao.py build/parts-source build/parts-light
node web/tools/parts_glb.mjs build/parts-source build/parts-asset build/parts-light
python3 -c "import json,hashlib;assert hashlib.sha256(open('build/parts-asset/bay.glb','rb').read()).hexdigest()==json.load(open('evidence/web/parts/G05/bay.json'))['sha256']"
cmp build/parts-asset/boat.glb web/parts/assets/boat.glb
GZ_RAW=build/parts-source node web/tests/parts-look.mjs build/parts-asset build/parts-views
~~~

## 第二次五轮复盘 · G06–G10

| G06 舟篷侧光 | G07 细线 | G09 展开入场 |
|---|---|---|
| ![船头](../evidence/web/parts/G06/boat-whole.png) | ![梁上金线](../evidence/web/parts/G07/bay-whole.png) | ![在竖屏展开船骨](../evidence/web/parts/G09/pocket-start.png) |

1. [G06](../evidence/web/parts/G06/review.json) 对着油篾看，外侧死黑、脚板有一层浅紫反光、船体和水线难分。移开正对着脚板的补光，改在油篾外侧，弧面亮带回来。船壳底部仍然很深。保留殿与舟各自独立的灯位。
2. [G07](../evidence/web/parts/G07/review.json) 窄金线和弓架斜杆有锯齿，端面花饰有断笔，弓顶绳头发虚。按原 CSS 尺寸，以 1.5 倍缓冲再看。金线和细杆稳定些，代价是像素约 2.25 倍。用于停止操作后的细看，设置总像素上限。
3. [G08](../evidence/web/parts/G08/review.json) 把分散测试页合并成[可切换的结构页](../evidence/web/parts/G08/desk-start.png)。石青底目录、浅纸背景与展页同色。初版[竖屏](../evidence/web/parts/G08/pocket-start.png)的船只占一小条，[矮横屏](../evidence/web/parts/G08/wide-start.png)的控制条在下方，亮灯前还要等一段时间。先解决竖屏的构图。
4. [G09](../evidence/web/parts/G09/review.json) 当画布高宽比达到 0.84，乌篷船以第 42 帧入场，船肋和篷面同时可读，能从[单独的篾席](../evidence/web/parts/G09/pocket-layer.png)回到展开状态。尚有首帧慢、全景旋转慢和矮屏折行三项。下一项先处理首屏成本。
5. [G10](../evidence/web/parts/G10/review.json) 在云端 WebGL2 把同两片柔光和顶光做成[六级半浮点反射](../evidence/web/parts/G10/studio.json)。每一级四乘四取均值，保留六面方向和粗糙度对应，gzip 后共 63,933 字节。逐像素比较[相同画布](../evidence/web/parts/G10/pairs.json)，五种尺寸的 RGB 通道平均绝对差均小于 0.35 级，99 分位不大于 3 级。船席暗面有少量变化。保留小贴图和无解压支持时现算的入口。构建命令在根目录执行。

~~~bash
node web/tools/parts_light.mjs build/studio-cache
cmp build/studio-cache/studio.bin web/parts/assets/studio.bin
node web/tools/parts_site.mjs build/parts-site build/parts-files.json
node web/tests/parts.mjs build/parts-site build/parts-report
~~~

[早版界面源码](../evidence/web/parts/G08/source.json)与[竖屏调整](../evidence/web/parts/G09/source.json)包含 G06 以来共享的立体棚灯和操作文件。重看 G06、G07 用其中的 stage.js，G06 仅看舟，G07 设置 GZ_DENSITY=1.5。新旧入口共用原始 GLB。

### 负载诊断

[在三项 Cycles 同时进行时](../evidence/web/parts/G10/shared.json)，Chromium SwiftShader 的 390 × 844 窄屏视口在每次提交后同步读一像素。首次可读约 20.23 秒，6 次旋转约 0.16 帧每秒、6 次拆分约 0.13 帧每秒。样本极短，运行器还在分时。这个测试能排除仅靠更换灯光就足以流畅操作的假设。保留 WebGL2 棚拍模式，继续试验软件环境下的几何绘制。硬件显卡和真机手机速度待单独实测。

## 第三次五轮复盘 · G11–G15

| 同机位的三维绘制 | G10 软件 GL | G11 深度缓冲 | G12 停留加密 |
|---|---|---|---|
| 明间 | ![GL](../evidence/web/parts/G10/desk-start.png) | ![自绘](../evidence/web/parts/G11/desk-start.png) | ![细线](../evidence/web/parts/G12/desk-start.png) |
| 篷架 | ![GL](../evidence/web/parts/G10/pocket-start.png) | ![自绘](../evidence/web/parts/G11/pocket-start.png) | ![细线](../evidence/web/parts/G12/pocket-start.png) |

1. [G11](../evidence/web/parts/G11/review.json) 纯软件下首次着色太慢，拖动停顿，分解耗时更长。继续沿用同一 GLB、世界坐标、正交镜头、六级灯光和 48 帧运动。把[三角形绘制](../web/tools/parts_raster.c)写成独立 WebAssembly。先从光源投影到深度图，再从观察点记录每个像素最近的三角形、深度和重心坐标，最后只对可见点求法线、顶点色、金属性反射、漫反射和阴影。由 Canvas 显示实际算出的 RGBA。原色反光位置接近，软件版的深浅、轮廓和遮蔽过滤有差异。[并行负载下同样六次短测](../evidence/web/parts/G11/shared.json)旋转约 6.72、拆装约 3.20 帧每秒。与 G10 测试时的具体 CPU 份额不同，不能换算成固定倍数。
2. [G12](../evidence/web/parts/G12/review.json) 船肋易断，椽端金线过锐，竹篷有锯齿。停下时按窄边给 2 或 3 倍像素密度，上限约 221 万像素。弓架和窗格更连贯。运动时少算像素，保留几何。
3. [G13](../evidence/web/parts/G13/review.json) 矮横屏的滑杆落在折页下，单列目录太长，标头占高。切成紧凑的双列目录，实机浏览器的 932 × 465 视口从[原先 648 像素长](../evidence/web/parts/G08/wide-start.png)收到[正好一屏](../evidence/web/parts/G13/wide-start.png)。
4. [G14](../evidence/web/parts/G14/review.json) 旋转不必更新灯光深度，移动分件却需要更新。拆分中把软件阴影图从 1152 方形降到 544，停止后恢复。修复复位图标与按钮重名。看灰模时发现[船肋与纸色太接近](../evidence/web/parts/G14/wide-grey.png)，[瓦行](../evidence/web/parts/G14/desk-grey.png)也容易消失，选中的箭头还伸出按钮 4 像素。
5. [G15](../evidence/web/parts/G15/review.json) 灰模改为稍冷的灰，收回箭头。五个视口各核对合拢或初始位置、展开、独立一层、灰模正视，检查页面宽度、控件和唯一标识。[转动、缩放、平移、暂停、正反向播放、切换、复位](../evidence/web/parts/G15/drive.json)已实际操作。保留[冷灰](../evidence/web/parts/G15/wide-grey.png)与[舱骨全角度](../evidence/web/parts/G15/ribs.png)。[转到背后](../evidence/web/parts/G15/reverse.png)会露出原正面布景的整片素板，下一组优先补内檐。

用与双景组件[相同的 Zig 工具链](realtime.md)编译，模块无宿主导入。G11 至 G15 的 source.json 是[按散列存放的源码](../evidence/web/parts/orbit.json)索引。G15 之前沿用 G05 的 GLB。软件光照算法和 WebGL2 版均使用项目生成的表面色和环境。中性高光压缩参考随附许可的 Three.js r187 中 NeutralToneMapping。页面无外部纹理请求。

~~~bash
web/tools/compile-parts.sh
node web/tools/parts_site.mjs build/structure-page
node web/tests/parts.mjs build/structure-page build/structure-check --full
node web/tests/parts-drive.mjs build/structure-page build/drive auto
~~~

## 第四次五轮复盘 · G16–G20

转到门后，原来用于外景与固定视点的隔扇只有一块平整的朱色衬板。保留外景、原明间动画以及 S10 的调用关系，仅从明间原件另存内外两面均供观察的版本。依据本项目原有的[外檐隔扇](../scenes/v3/joinery.py)推演内侧，金属饰件及云纹均为原创，未引入外部模型。中缝处有插闩，拆解仍按整组门扇移动，未模拟闩杆开合或透光纸的双面透射。

| [原件](../evidence/web/parts/G16/base/run.json) | G16 | G17 |
|---|---|---|
| ![朱色衬板](../evidence/web/parts/G16/base/back.png) | ![六扇并立](../evidence/web/parts/G16/back.png) | ![格心](../evidence/web/parts/G17/back.png) |
| G18 | G19 | G20 |
| ![裙板](../evidence/web/parts/G18/back.png) | ![门闩](../evidence/web/parts/G19/back.png) | ![内檐上槛](../evidence/web/parts/G20/back.png) |

第一次借用带动画的相机拍背面，位置被关键帧改写，全透明，弃用。之后另建检视相机，固定正交范围 8.52 米、侧光、484 × 568、Cycles 9 采样三次反弹，单独看第三组。与机位一同创建的检视灯不写入工程。前后比较如下。

1. 原件翻转后看不到扇缝、格心和开门位置。G16 先把窗扇分到与外檐相同的六个中心，立边梃、抹头、裙板和格眼。轮廓清楚，方格与外侧棂心不合，底部还是整片暗红，上边空。
2. G17 先把主扇每列十二格与顶窗三格对齐，四角斜接，形成和正面呼应的八边亮口。窗纸不再像方砖，裙板、上槛和中缝仍无层次。
3. G18 先让裙板退后，添朱色压条和窄金线，在上沿留一道冷色。下段有厚度。中线不清、看不到转动点、上方色带单薄，先处理手能摸到的部分。
4. G19 在中扇安插闩、闩托与环，外沿分上中下安合页。两侧密度合适，背面可以判断从哪里开门。顶窗上过空，闩与暖底对比弱，合页小钉在远处会消失。保持五金尺度，先平衡上半部。
5. G20 加石青石绿底、低对比的金线云头和四个小门簪。上边收住，未压过格心，中线还看得见。采用这一版，保留远处钉头并入暗缝、闩杆在暗处不鲜亮的限制。细部适合单层拉近看。

[复开记录](../evidence/web/parts/G20/run.json)包括 48 个相机时点和四个新增对象。均随原第三层移动，原有八条轨道不变，构图最小余量 3.53%。保存前后隔扇背面解码 RGBA 一致。在原相机上用 496 × 720、相同采样复看，第 7、42 帧全幅每通道绝对差均值约 0.186、0.078 级，左侧板边稍加厚，屋面和分层次序保留。

| 原合拢 | 内外版合拢 | 原展开 | 内外版展开 |
| --- | --- | --- | --- |
| ![第七帧](../evidence/web/parts/G16/base/front-07.png) | ![复开后第七帧](../evidence/web/parts/G20/front-07.png) | ![原拆开](../evidence/web/parts/G16/base/front-42.png) | ![内外拆开](../evidence/web/parts/G20/front-42.png) |

~~~bash
scripts/cloud.sh scripts/inner_study.py 0 build/back-base --front
for n in 16 17 18 19; do scripts/cloud.sh scripts/inner_study.py "$n" "build/back-$n"; done
scripts/cloud.sh scripts/inner_study.py 20 build/back-20 --front --save
~~~

## G20 的两种显示路径

[内外版明间](snapshots/MingjianInner.json)已从独立对象库回读。固定[原有坐标](../evidence/web/parts/G01/bay-motion.json)防止凸起的门簪令相邻层的中心漂移。重新提取并核对[八层各 48 组位移](../evidence/web/parts/G20/bay-motion.json)，另七层的材质组与二进制顶点数据不变。重新按层[烘焙遮蔽](../evidence/web/parts/G20/bay-ambient.json)，重新压缩。篷船 GLB 的 SHA-256 仍与 G05 相同。明间由 1,337,404 增到 [1,844,820 字节](../evidence/web/parts/G20/bay.json)，未量化前有 1,916 个退化面。量化后仍有 16 个面坍缩，面积损失约 5.47 × 10⁻¹⁰ 平方米，无翻转，单轴误差上界仍为 0.0605 毫米。

| [原模型](../evidence/web/parts/G16/webgl/review.json) | [内外版](../evidence/web/parts/G20/webgl/review.json) |
| --- | --- |
| ![原背面](../evidence/web/parts/G16/webgl/bay-back.png) | ![内檐](../evidence/web/parts/G20/webgl/bay-back.png) |
| ![原正面](../evidence/web/parts/G16/webgl/bay-door.png) | ![改后正面](../evidence/web/parts/G20/webgl/bay-door.png) |

两次以 Chromium WebGL 2 相同的观察方向、同一正交比例和光源重画。单独显示第 3 层，背后可看见棂心、压条、合页和铜闩。正面变化局限在侧边厚度与间接遮蔽。灯光仍侧重外檐，背面较 Cycles 单独加灯的检查图暗，边缘斜线有取样锯齿。未强行把所有面提成一样亮。交互版把方盒键改成先看正面、再点看背面。可旋转到背光一侧对照。演示与文档保留原始明间的离线拆分镜头。

重新生成正式 GLB 时用下列步骤。[第一次复盘](#第一次五轮复盘--g01g05)里的命令保留复现旧的单面版。

~~~bash
scripts/setup-cloud.sh MingjianInner Skiff
scripts/cloud.sh web/tools/parts_mesh.py build/inner-source --inner
scripts/cloud.sh web/tools/parts_ao.py build/inner-source build/inner-light
node web/tools/parts_glb.mjs build/inner-source build/inner-glb build/inner-light
cmp build/inner-glb/bay.glb web/parts/assets/bay.glb
cmp build/inner-glb/boat.glb web/parts/assets/boat.glb
GZ_RAW=build/inner-source node web/tests/parts-look.mjs build/inner-glb build/inner-check bay
~~~

### 从展页到独立嵌入

| 试装 | 绕到背面 | 转动船篷 |
| --- | --- | --- |
| ![八层拆开](../evidence/web/parts/release/desk-open.png) | ![横闩与门环](../evidence/web/parts/release/door.png) | ![触屏入口](../evidence/web/parts/release/pocket-start.png) |

在云端用有脚本限制的同源页面嵌入。自动识别 SwiftShader 后走 [Wasm 路径](../evidence/web/parts/release/review.json)，五个视口各核对打开、展开、单层、灰模。再强制 [WebGL 2](../evidence/web/parts/release/webgl.json)，复测 1440 × 900 和 390 × 844。[拖动、键盘与正反播放](../evidence/web/parts/release/drive.json)验证中途暂停和收拢。[额外输入](../evidence/web/parts/release/input.json)覆盖双指缩放平移、单指旋转、迟到的请求和禁用 WebGL 2 时的强制图形路径。最后一项显示[静态拆解](../evidence/web/parts/release/skiff.png)，不请求 GLB。自动模式无 WebGL 2 时仍会先尝试软件绘制。设备均为云端 Chromium，尺寸和触控为模拟。多任务期间的页面记录不作首屏基准。

从现有 C 源重新编译软件绘制器，并用 Three.js 重新计算[六面棚光](../evidence/web/parts/release/light.json)，两份二进制均与项目文件逐字节一致。两次打包的 [ZIP 摘要](../evidence/web/parts/package.json)相同。展开后按 [接入说明](../web/parts/README.md)从子目录再次跑输入和拆装，不依赖开发目录。展页的两处文字链接都只在进入后才读取模型。

~~~bash
node web/tools/parts_site.mjs build/modules
node web/tests/parts.mjs build/modules build/cpu-check --full
node web/tests/parts.mjs build/modules build/webgl-check desk pocket --full --gl
python3 web/tools/parts_package.py build/modules showcase/web/guanzhi-parts.zip build/modules-zip --check
node web/tests/parts-input.mjs build/modules-zip build/test-gestures
node web/tests/parts-drive.mjs build/modules-zip/parts build/test-drive auto
~~~

第一次把两次完整 JSON 直接比较时，缩放比例和角度相同，但一次还在拖动分辨率，另一次已恢复高清。改成等待画布复原后，CSS 大小的截图仍出现过最大 1 级、平均 0.0172 级的颜色差，同时几个静态资源请求的先后顺序有变化。保留截图并增读画布原始 1080 × 1044 RGBA。本次[源目录](../evidence/web/parts/release/input.json)与[从成包解压后的目录](../evidence/web/parts/release/zip-input.json)原生像素 SHA-256 相同。两次触控姿态、缩放、错误、回退资源集合一致，本次三幅[合成截图](../evidence/web/parts/release/composite.json)也一致。复测以画布和姿态为准，截图记录浏览器当时的合成结果。

### 旋转与拆合的独立实测

[三轮数据](../evidence/web/parts/release/speed.json)来自 Chromium 156、四核配额，软件绘制，环回 HTTP，新浏览器上下文。先打开一件展品并读回画布。随后转动 24 次，再用滑杆逐次移到 24 个不同的分层时点。每次等待新帧并同步读像素。分别取三轮的中位数。字节数为初次请求的所有响应体总量，含脚本、字体、图标与当前模型等，不含 HTTP 头。

|视口与展品|请求体积 B|首幅 ms|旋转 fps|旋转 P95 ms|拆合 fps|拆合 P95 ms|
|---|---:|---:|---:|---:|---:|---:|
|1440 × 900 明间|2,727,139|570.5|15.84|86.1|12.86|98.5|
|390 × 844 篷船|2,123,943|364.5|58.55|19.1|45.27|24.1|

明间第一轮到达 1,635.1 毫秒，另外两次为 570.5 和 485.8 毫秒。桌面大幅操作时不够流畅，保留交互时降采样、停稳后复原。两行展品、视口和起始姿态都不同，像素比均为 1，不支持推断不同设备的相对性能。与六镜测试的触屏模拟条件也不同。见[完整范围和散列](../evidence/web/parts/release/speed-summary.json)。

~~~bash
node web/tests/parts-rate.mjs build/modules build/rate.json desk,pocket auto 24 3
python3 web/tools/parts_report.py build/rate.json evidence/web/parts/package.json build/rate-summary.json
~~~
