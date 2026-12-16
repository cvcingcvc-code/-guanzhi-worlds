# 两地入画 · 实时评审

真实 Cycles 图与实时 WebGL 画面分开。这里的对照使用项目在 Codex Cloud 内运行的 Chromium，ANGLE/Vulkan SwiftShader 软件 WebGL2。静态截图用受控页面路由载入，不能据此判断首访性能。两套离线工程留在各自快照，轻量 GLB 是特定镜头内的派生场景。

## W01 · 色块与视差

[东廊工程 J56](snapshots/J56.json)离线镜头有遮挡层次，网页必须能移动视点。原网格含大量背立面、密集水面和单片垂柳。将第 84 帧实际三角形、材质与相机变换带出 Blender，米制，右手系，坐标从 x y z 转为 x z −y。校验源文件，形变物体与水波取求值网格。大部分硬表面取倒角前网格，去除不可见物体与余雨。中轴及周边七个相机经 CPU 深度投影，按部件连通性保留足够覆盖的构件，分材质接缝和功能合批。最后对几何与颜色约束减面，逐组量化坐标，Meshoptimizer 压缩。

|左移|正位|右移|
|---|---|---|
|![左](../evidence/web/W01/left.png)|![中](../evidence/web/W01/mid.png)|![右](../evidence/web/W01/right.png)|

[首测空画面](../evidence/web/W01/invalid-camera.png)也返回了 12 次绘制。修正二维矩阵未展开就传入 Three.js 的问题，检查有限值后重测。现在可见近处柱和灯遮住的远屋发生变化，[原始几何深度](../evidence/web/W01/z.png)与实物轮廓对应。白墙、拱和船体过平，水面没有反射，远山过实。先加方向光和空气透视。左右移动是三维相机，未用图片平移。

[标准模型](../web/assets/river/stern.glb) 1,075,508 字节，[轻量对照](../web/assets/river/stern-light.glb) 388,612 字节。标准模型无网格压缩的量化版 3,229,868 字节。校验器检查的是展开版，另逐缓冲验证压缩回读，用 Three.js 实读成图。参见[标准几何](../evidence/web/W01/river.json)、[轻量几何](../evidence/web/W01/light.json)、[云端环境](../evidence/web/W01/browser.json)。单景加载还包括应用、贴图和界面，不能按 GLB 体积估计加载速度。

## 首版复现

```bash
python3 scripts/restore.py J56
npm --prefix web ci --ignore-scripts --no-audit --no-fund
g++ -std=c++17 -O3 -fPIC -shared -Wall -Wextra -o build/visibility.so web/tools/visibility.cpp
scripts/cloud.sh web/tools/extract.py J56 build/geo/J56
scripts/cloud.sh web/tools/sightlines.py build/geo/J56
scripts/cloud.sh web/tools/batches.py build/geo/J56 fine
node web/tools/glb.mjs build/geo/J56/fine build/W01/river.glb build/W01/river.json
node web/tests/study.mjs build/W01/river.glb build/W01 palette 1024
```

只在已授权云端使用新的工作目录。将 fine 换成 light 并改输出文件名得到轻量对照。第三方工具仅按锁定版本安装，不附 node_modules。glTF 格式依据 [Khronos glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)，[Three.js](https://github.com/mrdoob/three.js) 和 [Meshoptimizer](https://github.com/zeux/meshoptimizer) 均为 MIT。运行时代码实际依据 npm 包内实现与类型声明。Khronos 校验器、Playwright 和 TypeScript 用 Apache 2.0，esbuild 用 MIT。无外部模型或美术贴图。

### W02 · 河雾与斜光

三项先查水面平、塔楼跳出、桥下与桥面共用一个亮度。对原 GLB 在世界坐标中用面法线、主光与环境填光，远处按实米距离加入蓝灰色空气透视。选[正位](../evidence/web/W02/mid.png)、[左移](../evidence/web/W02/left.png)、[右移](../evidence/web/W02/right.png)。远楼和桥内的后景退开，亮窗清楚了。简化的水纹像平行条，船灯失光，拱石缺少渗水与明暗转折。保留空气透视做新露出表面用的底色，改为把 Cycles 的光色烘到可见表面，专查侧移遮挡。

### W03 · 让光色落在石头上

先解决桥拱的黑面、船灯漏掉与水面横纹。在参考镜头用同一份量化网格计算深度，逐个实际片元变换回参考镜头空间，落到相同深度才从 [J56 原图](../showcase/stills/river/J56/J-stern.png)取样。其余落回 W02 的面光色。模型有自己的世界坐标，视点相对模型移动时会产生新的可见表面。

|W02|正位|侧移|
|---|---|---|
|![W02](../evidence/web/W02/mid.png)|![W03](../evidence/web/W03/mid.png)|![露底](../evidence/web/W03/right.png)|

正中船上油灯、篷的润泽与近岸水中的红光都回来。[左移](../evidence/web/W03/left.png)露出平涂的水角，右移时船夫原来挡住的地方形成一块帽形亮斑，近柱外的踏步出现硬边。单点采光不足以补足侧面，下一步单独渲染一份能看过遮挡、覆盖镜头边缘的光色。

### W04 · 隔船看桥

沿第 84 帧镜头单独渲染[稍广的取光底图](../evidence/web/light/J56/radiance.png)。只让主射线看穿船、垂柳叶、灯笼与杂物。物体仍投影、参与反光，水中能看到船腹和暖色。记录[单独的图层与镜头](../evidence/web/light/J56/run.json)。移动到遮挡后的表面，按第二个镜头的深度再试一次。两个镜头都看不到才用实时光色。

|同一侧移 W03|W04|向另一侧查看|
|---|---|---|
|![W03](../evidence/web/W03/left.png)|![W04](../evidence/web/W04/left.png)|![偏右](../evidence/web/W04/right.png)|

[正位](../evidence/web/W04/mid.png)的水纹、船身和灯罩不应受影响。放大左移，船头后的浅灰色块和灯笼印在墙上的大部分痕迹消失。桥洞仍有不足一条桨宽的边线，桥栏杆后有细的轮廓，柱外露出深灰立面。再查深度不连续处。

第一次在雪景上用 W03 的单层方式也露出同类问题。对照[原图](../showcase/stills/snow/Aprint/A-rise.png)、[正位](../evidence/web/Ws85/mid.png)、[右移](../evidence/web/Ws85/right.png)，远处雁群散开，树枝和屋檐旁出现亮边，近处两侧建筑偏白。将这组测试留作雪景改善前的样本。

```bash
scripts/cloud.sh web/tools/light_pass.py J56 build/radiance/J56
node web/tests/study.mjs web/assets/river/stern.glb build/W04 layered 1024 showcase/stills/river/J56/J-stern.png build/radiance/J56/radiance.png
```

### W05 · 细边界

水里有船头虚线，墙上灯笼轮廓有几处漏红，桥洞残留斗笠的描边。灯笼和桥洞最容易识别。对第一层图外侧的四个深度邻点附加一次遮挡检查。第二个视角也通过深度核验，才收掉第一层的细边，不拿后景颜色覆盖前景的柳丝。

|前一次|左移复查|右移复查|
|---|---|---|
|![前](../evidence/web/W04/left.png)|![后](../evidence/web/W05/left.png)|![后](../evidence/web/W05/right.png)|

[正位](../evidence/web/W05/mid.png)能见到乌篷的弯弓、灯架和檐角，侧向桥洞里的帽形重线和外墙的大圈都减弱。最远端的斗笠旁仍有一条竖向细线。右边支柱后露出了没有高光的方块。柳梢靠天的部分变稀，测试框里有出入，继续检查运动时的变化。

## 实时第一次复盘 · W01–W05

从标准 GLB 的固有色、方向光、单镜头到双镜头，W05 目前对中近景最有效。消除遮挡痕迹还需对比帧率与动态下的小细线，先留 W05，处理雪景的亮边。两台镜头都遮挡的位置仍然需要低亮度基色。观察轨道应为有前景深度变化的小范围横移，可见范围之外既缺少几何也没有足够的光色信息。单帧拍摄、生成深度图、软件算力与首访耗时分别统计。

### W06 · 雪落京华的轮廓

上一版[侧向观察](../evidence/web/Ws85/right.png)树枝、雪檐和边角明显发白。冬日背阴面降低光强，阳光照射与风雪天光分别取值，按离线工程的雾起点、距离系数和过渡长度算淡出。首版雪景[辅助取光](../evidence/web/light/S85/radiance.png)镜头焦距缩为 85%，隐藏冬林与原来归到雁群的部件。

|正位|左移|右移|
|---|---|---|
|![中](../evidence/web/W06/mid.png)|![左](../evidence/web/W06/left.png)|![右](../evidence/web/W06/right.png)|

减弱雪檐两侧的亮条，御桥和临霄门仍有暗部细节。冬榆后露出的背面色偏暖，倾向保留。放大后远处雁群残影还在。看[取光镜头](../evidence/web/light/S85/run.json)隐藏了五具身体，另有十片风翼误入宫殿的减面组。可在 `c494538` 的导出脚本复现这个问题。[旧版导出记录](../evidence/web/Ws85/fine.json)按名字匹配，改为根据原工程的 36 号集合收齐雁身和翅膀。下一步以同一只雁的十二组翼形做实时实例。

### W07 · 找回翼形

W06 向左观察能看到两拨雁，雾里留下不动的深点，部分翼片简化后还呈白色。将身体和翼片按原集合一起保留，静态主档中全部 15 个部件参与一次合批。按相同镜头清掉[辅助采光时的双翼](../evidence/web/light/S85B/radiance.png)，保留完整投影。正位与左右界限用同一份模型重测。

|前|后|右移|
|---|---|---|
|![W06](../evidence/web/W06/left.png)|![W07](../evidence/web/W07/left.png)|![另一侧](../evidence/web/W07/right.png)|

多出来的雁群消失。右移时有雁飞出画框，空里没有多一组同位翅膀。[正位](../evidence/web/W07/mid.png)前门、宫墙与冬树仍可分辨。极端机位仍有侧面缺色，飞鸟太小，靠近树梢时容易混在一起。下一步在同一份场景中直接调用飞行动画，让翼尖有独立动作。保留[静态 GLB](../web/assets/snow/axis.glb)中的第 84 帧作为独立查看器的默认姿态。

### W08 · 雁行在动

静态模型转头时只有相机在动，原导出没有逐雁振翅，直接复制五套动画还会重复相同的局部网格。取回 S85 的一个身体、左右翼各 12 组翼位和 5 条飞行路径。先比较五只雁全部局部几何及翼形数据。只有完全相等才共用一份顶点数据。导出每只的频率、起相、尺度和 58 个位置与朝向关键点。网页用 Three.js InstancedMesh 与每个实例独立的形态键权重，在一次绘制里呈现五只雁。

|时钟 −1.291 秒，左移|参考时钟 0，正位|时钟 +1.291 秒，右移|
|---|---|---|
|![开始](../evidence/web/W08/left.png)|![中](../evidence/web/W08/mid.png)|![末](../evidence/web/W08/right.png)|

实测三次均为 12 次绘制，包含替换掉的静态一组。静态雁网格只在投影深度准备时保留。实时振翅与背景分开，可辨几只雁从左上檐口穿过。右移时雁群前部越出上沿，因此实际自动运镜要减小上下摆幅。Web 时钟每 29 秒安排一次飞越，进入与离开离线七秒范围后，位置按首尾速度延伸到画面以外，方向停在最近一帧。网页没有照搬离线的相机路径。

[动画数据](../web/assets/snow/flock.bin) 57,934 字节，包含一份翼形和 5 个实例的路径。第 84 帧用网页运行的实际姿态和 Blender 求值的 15 个网格逐点核对，6,030 个顶点的最大位置差约 0.039 毫米。168 × 5 个位置和翼形权重均独立，所有翼形权重求和接近 1。[源清单](../evidence/web/flock/flock.json) · [比对](../evidence/web/flock/flight-check.json) · [WebGL 记录](../evidence/web/W08/browser.json)。这里的实例化节约了重复的翼形与轨道绑定，也让各只可以分开飞。与 W07 的合批相比没有减少绘制次数，不能据此声称帧率上升。

```bash
scripts/cloud.sh web/tools/flock.py build/birds
node web/tests/flock.mjs build/geo/S85 build/birds/flock.bin build/flight-check.json
node web/tests/study.mjs web/assets/snow/axis.glb build/W08 flight 1024 showcase/stills/snow/Aprint/A-rise.png evidence/web/light/S85B/radiance.png web/assets/snow/flock.bin
```

### W09 · 水动而雨没有落下

上一轮水中灯影静止，风吹柳梢没有变化，船也缺少浮力。水面长短波在实际顶点上叠加两列扰动。船体随水线轻微起伏和横摇，柳叶加入两种不同速度的摆动。水上投影按局部波向和雨点环改变反射取样，不能跨到近船上。搭配世界空间体积中的雨线实例。测试用 J56 的 1080p 原图，里面仍有少量离线的雨丝。下图为同机位三次渲染，变化的是时钟和雨量，文件名沿用机位测试的命名。

|0 秒，雨量 0|0.65 秒，雨量 0.52|1.30 秒，雨量 0.98|
|---|---|---|
|![无](../evidence/web/W09/mid.png)|![小](../evidence/web/W09/left.png)|![大](../evidence/web/W09/right.png)|

先看水中间的灯影与船艏，图案随时间改变。再看旁边，水面出现大量黑圈，雨量接近最大也看不见下落的雨线。检查[绘制](../evidence/web/W09/browser.json)开雨后确实多了一次调用。把正面的矩形换到雨线坐标时切线方向写反，背面朝向镜头，正面测试直接剔除。下一轮修正几何朝向、压低波谷并让近水套环稀疏些。

### W10 · 雨落在河面之前

W09 同一张图里有三处不协调，雨线背面被剔除，亮灯旁的黑圈过密，远水的波纹抢过了船沿。先把雨线矩形在观察空间的横向基向量翻回正面。涟漪改用稀疏位置，内圈减弱，距相机八米后逐渐淡出。保留船影边的深度检查。

|W09，1.3 秒|W10，1.3 秒|W10，0.65 秒|
|---|---|---|
|![前](../evidence/web/W09/right.png)|![后](../evidence/web/W10/right.png)|![半](../evidence/web/W10/left.png)|

同一水巷里可以看见细长的斜雨，石拱前、船舷和近水是三个不同的深度。灯影不再被成串黑圈割裂。近岸之外的小圈几乎融入反射，倾向保留。下一步把原图烘焙的个别雨线单独关掉，检查实际关闭降水时的区别。[回读数据](../evidence/web/W10/browser.json) · [无实时降雨](../evidence/web/W10/mid.png)

### Web 第二次五轮复盘 · W06–W10

保留雪景背阴面、双层取光、按原集合合批、飞雁实例与 W10 的水面和雨。暂不扩大观察范围，机位两侧会暴露取光盲区。继续检查六个实机镜头的遮挡边缘、动态天气关闭、低档减面和清晰度变化。运行时只请求选中的机位和档位。导出分别保留原工程指纹、相机位姿、压缩前后的检查与两档三角形数，见[逐镜头数据](../evidence/web/geometry/)。

### W11 · 在组件里转过檐柱

原型仍用无压缩原图，加载原型时看不到进度，灯廊机位还没有在封装后的渲染器中核过。把中轴和灯廊的两张取光图各分两档转为 WebP，加入镜头选择和有界观察。跨越资源边界时核对着色与 GLB 参考姿态，启动时只取当前镜头的几何、光照和必要动画。实际测试从云端回环 HTTP 服务运行压缩后的发布模块。浏览器截取画布和控件，记录原始输入，截取完成后释放。

|中轴|灯廊|
|---|---|
|![中轴](../evidence/web/W11/component.png)|![宫灯](../evidence/web/W11C/component.png)|
|![偏移](../evidence/web/W11/right.png)|![偏移](../evidence/web/W11C/right.png)|
|[原机位 A](../showcase/stills/snow/Aprint/A-rise.png) · [记录](../evidence/web/W11/browser.json)|[原机位 C](../showcase/stills/snow/C/C-lantern.png) · [记录](../evidence/web/W11C/browser.json)|

灯笼和朱柱有不同的横向位移，透过流苏可以看到后面的窗格，背后没有留下第二盏灯。标准档的白石栏杆比静帧软，柱边和树梢有细亮点。中轴右移并大幅推进时，两只雁从画面上缘出去。中心视图用原来 16:9 画幅，画质可用。启动试验中滚动写盘、另四个离线任务和软件 WebGL 同用 CPU，需要独立测量帧完成时间。首次送给渲染器的时间不等于已显示帧的时间。

```bash
node web/tools/build.mjs --study
node web/tests/inspect.mjs build/view-a axis standard 1024
node web/tests/inspect.mjs build/view-c lantern standard 1024
```

该阶段 `--study` 仅采集资源齐全的机位。两份脚本均未向外提供服务。真实站点打包会检查完整清单。

### W12 · 软件 WebGL 的第一处瓶颈

W11 里中轴大场面用了一份近 26.4 万三角形的成品，光影分支多，移动时一次指针事件也会触发整帧。先单独测约 9.3 万三角形的轻量 GLB。参考组 `speed01` 沿用 W11 的 4 个相同源文件与贴图，顶点动画替换静态雁后，初帧 96,624 个三角形。只改轻量档首次创建 WebGL 2 上下文时请求的多重采样，画布 640 × 360，16:9，不同进程的 Chromium 156，无硬件 GPU。每次用同一浏览器上下文完成首访和一次刷新。

|轻量 GLB + 多重采样|轻量 GLB + 单样本|
|---|---|
|![多样本](../evidence/web/timings/speed01/cold.png)|![单样本](../evidence/web/timings/speed02/cold.png)|
|[原始记录](../evidence/web/timings/speed01/measure.json)|[原始记录](../evidence/web/timings/speed02/measure.json)|

冷启动强制读回第一像素 16.80 → 24.25 秒，随后 6 帧 0.151 → 0.270 FPS。刷新时相同资产命中缓存，6 帧 0.137 → 0.250 FPS。轮廓锯齿增加，最明显的是冬树和左上翅尖。保留轻量档单样本继续试，标准档保持原样。两轮首屏回读波动很大，不从这对数字单独推断下载速度。Chromium 通过 SwiftShader 在 CPU 执行光栅化，4 核配额与多项 Cycles 渲染共享。这里的硬件、资源时序与程序提交、绘制后 readPixels 完成时间、内存和每一帧的时间戳都在报告里。首次载入之外的帧率按播放期间实际完成的帧间隔计算，6 帧只能用于快速排查。

### W13 · 只在露出背面时读第二层

W12 在直对镜头、已有高质量主光图的墙面上也做边缘膨胀、整套光照计算与多次深度查找。起步慢、每帧完成慢、屋面偏糊，优先减少重复取样。轻量档上除了动态水面，按第一层的遮挡差值只在露出背面时才读第二层，收紧贴图模糊范围。保持标准档的阴影、羽化和边缘检查。

|W12|W13|
|---|---|
|![多次取样](../evidence/web/timings/speed02/cold.png)|![有条件取样](../evidence/web/timings/speed03/cold.png)|

[同条件测量](../evidence/web/timings/speed03/measure.json)，6 帧首访 0.440 FPS、刷新 0.834 FPS，首像素分别 24.91 和 10.95 秒。屋脊、台阶、门楼的横梁更容易分清，但雾里树杈几点深色过重。轻量 WebGL 先取 W13。这个云端环境下远未达到 30 FPS 的目标。继续试独立的 CPU 三维光栅化，以区分软件图形驱动开销和几何本身的成本。保留 WebGL 路线，不能把 CPU 结果当作显卡测试。

### W14 · CPU 逐三角形绘制

前几版软件 WebGL 的首帧仍慢，纹理缓存不能抵消每帧开销，自动运镜也会大步跳过。另写一个只针对这里不透明模型的 CPU 光栅器，借用同一套 Three.js 读 GLB、还原原位与实时相机、变形翼尖。C 程序编成 WebAssembly，无宿主函数导入，逐帧从真实几何计算深度。先变换每个三角形并裁近面，按重心坐标插值深度倒数，留下最近表面。在相机空间还原表面点，换回取光的两个机位，检查光色来源的深度。水面顶点和船体每帧在世界坐标中运动，雨雪与实体共用深度。最后由 Canvas 2D 写出 RGBA 缓冲。GLB 的静态相机、颜色和翼群没有因试验被覆盖。

|SwiftShader 标准档|CPU 标准档|
|---|---|
|![GL](../evidence/web/W11/mid.png)|![CPU](../evidence/web/W14/mid.png)|
|![GL左](../evidence/web/W11/left.png)|![CPU左](../evidence/web/W14/left.png)|

中轴宫门和展翅的雁位置对齐，原先发糊的阶石更清楚，换来的是细边跳点和远景暗斑。[标准档三姿态](../evidence/web/W14/browser.json)均走光栅器。另用 W13 的同一套轻量档、640 × 360、相同视点和时间驱动方式[测量](../evidence/web/timings/speed04/measure.json)。换成 CPU 后用 getImageData 回读中心像素。首访 13.86 秒，刷新 3.61 秒，6 帧分别 1.575 和 1.928 FPS。浏览器和 CPU 负载都影响这组短测，待停下离线渲染再测。光栅器报告的 calls 包含逐组合批与一次天气调用，不能当成 WebGL Draw Call；rasterBytes 是当前实例的 Wasm 线性内存。

编译用 [Zig 0.14.1](https://ziglang.org/download/0.14.1/release-notes.html) 内的 C 编译器。[Linux x86-64 编译器包](https://pypi.org/project/ziglang/0.14.1/)取自 PyPI，校验 SHA-256，包内 Zig 许可 MIT（Expat）。只用于构建，浏览器包中只嵌入本项目编写的 C 编译结果。可选择复编校对，常规网页构建不需安装编译器。

```bash
UV_CACHE_DIR="$PWD/build/cache/uv" uv pip install --target build/compiler/pypi --no-deps --require-hashes -r web/tools/zig.txt
web/tools/compile-span.sh
node web/tools/build.mjs --study
node web/tests/perf.mjs build/check-speed axis light 640 6 2 desktop cpu
node web/tests/inspect.mjs build/check-camera axis standard 1024 dolly cpu
```

### W15 · 雾里几笔细枝

W14 中细枝与屋脊上有浓黑点，移动后没有取光的侧面过亮，远景和后山出现硬边。先修第一和第二项。深度投影刚好错过细长构件时，在相邻四格里找与当前表面相符的深度证据。取色仍在原位置。无法匹配两张图时，从实际距离和各镜头雾起点估算空气透视。

|W14|W15|
|---|---|
|![原](../evidence/web/W14/mid.png)|![修](../evidence/web/W15/mid.png)|
|![左](../evidence/web/W14/left.png)|![左修](../evidence/web/W15/left.png)|

正位 5,781 个采样点通过相邻深度找回了主图，136 个表面点依靠基础色和雾，天空与动态雁群另算。向左移动后两张光色图都没有覆盖的表面增至 8,566 点，主要是遮挡后露出的新面。几条细树枝从黑点变成了有前后深浅的轮廓，远处两道红线消失。[全机位记录](../evidence/web/W15/browser.json)

|风雪关闭|雪量最大|灯廊侧移|
|---|---|---|
|![关](../evidence/web/W15B/mid.png)|![开](../evidence/web/W15B/right.png)|![灯](../evidence/web/W15C/left.png)|

[风雪长廊](../evidence/web/W15B/browser.json)固定机位时间 0，雪量 0、0.48、1 对应通过深度测试的落雪片元写入 0、777、2,065 次，主要看正殿和门下的雪。关闭时台阶和山体仍能读出。满雪的点偏小，天空比山巅暗，接缝明显。[檐下灯](../evidence/web/W15C/browser.json)近处的檐柱和后面格扇分离，旁侧檐灯小穗仍有闪亮点。三镜都用真实 GLB 和 1024 × 576 画布。

### Web 第三次五轮复盘 · W11–W15

标准 WebGL 保持 W11 的遮挡检查，轻量档考虑采用 W13 加邻域修正。软件渲染环境单独保留 W15。体积预算可守住，首屏时间和帧率还应在离线渲染不争用 CPU 时单独测量。继续补远山顶和天空，控制前景雪点尺度。江南等关雨取光完成后核对水面、壶嘴、石券。实际接入页面还要测多实例、离屏与错误处理。

### W16 · 远山顶的天空

山脊外灰蓝底色像剪纸，边缘细碎，落雪偏小。先把天光接上。W15、W16 均为同一雪量 0 的标准档 1024 宽 CPU 画面。根据旋转后的视线取无穷远天空，测试原机位与补光机位的深度，只在光线穿过空处时采用，避免把屋檐贴在天上。

|W15|W16|
|---|---|
|![色带](../evidence/web/W15B/mid.png)|![云天](../evidence/web/W16B/mid.png)|

山顶上方能看到云色变化，屋脊仍有遮挡；另测 WebGL 轻量档左右移动，在远山看到成排深点，下一轮针对该版本。

### W17 · WebGL 轻量档

山头深点比雪还显眼，坡屋面出暗线，树枝上散落亮点。先把软件版的四邻深度取样搬到 WebGL 轻量档，两版均取 S55 的 704 宽三维画布和相同横移量。主图不匹配时向上下左右各看一个深度像素，仍未命中的远处模型按镜头距离混合雾色。只在补图范围内找第二层。

|W16 原|W17 新|
|---|---|
|![原左](../evidence/web/W16GL/left.png)|![新左](../evidence/web/W17GL/left.png)|
|![原右](../evidence/web/W16GL/right.png)|![新右](../evidence/web/W17GL/right.png)|

远山和宫殿上方的黑点消下去。最左极限仍有一线山脊较暗，廊前树枝细小。保留，去试第一张江南近景。

### W18–20 · 茶席横移，辨别前后两层

|W17 提梁有两道弧|W18 剔除前景漏色|
|---|---|
|![两道弧](../evidence/web/W17Tea/right.png)|![提梁](../evidence/web/W18Tea/right.png)|
|W19 修树边|W20 修杯沿|
|![树边](../evidence/web/W19Tea/right.png)|![杯沿](../evidence/web/W20Tea/right.png)|

使用 J80 的 1024 宽标准档 CPU 画布、时间 0、视差范围 (1, −0.81, −0.86)，同一份 GLB 和两张取光。以下的命中数只用于找原因。

- W18 最明显的是提梁双影，其次是树干外圈白边、杯子右方短线。投影到墙上的像素是正确深度，但贴图线性插值跨过了近处的藤环。若周围两像素内有更近物体，就在第二机位确认一次深度。右移时改由补图取光的采样从 16,735 到 31,994。第二道藤环消失，远树轮廓仍发白，柳叶后的船灯略锐。
- W19 优先处理树和画面左沿的亮缝，两张图都没有同深度信息时，在半径 2、3、5、8、12、17 的八个方向找局部连续且与目标深度接近的样点。留下的基础色像素从 6,259 到 1,208。树右侧灰白线消去，木盘左上角恢复。杯沿重线依旧，盘边尚有窄缝，远处柳叶和浅景深的衔接偏硬。另看[灯廊](../evidence/web/W19C/right.png)，檐柱暗部还在，屋檐细边有零星跳点。
- W20 近处杯口和杯托的距离差小，辅助机位又同时隐藏了二者。仅当视距小于约 3.23 米时降低对交界的检测阈值，发觉不同平面就优先找足够接近的参考深度。沿着杯口右缘的第二条弧在同位截图中消失。保留 CPU 修订。[WebGL 轻量](../evidence/web/W20GL/right.png)上的提梁和杯沿仍有重复边，需分别处理。

### Web 第四次五轮复盘 · W16–W20

天光、细枝和近物遮挡是三种问题。前两种在两条渲染路径都已改善，近物还要在 WebGL 复测。在极限角度拍照比只看自动运镜更能发现重复轮廓。下组处理两档 WebGL 的近景、雨线与水纹，测试自动选择渲染方式、独立接入和实际加载。

### W21–22 · 杯边与提梁

|W20 轻量|W21 处理跨深度混色|W22 把参考点移到连续表面|
|---|---|---|
|![原](../evidence/web/W20GL/right.png)|![边界](../evidence/web/W21GL/right.png)|![新](../evidence/web/W22GL/right.png)|

- W21 的三个重点为双提梁、树梢外圈和杯右沿。用 WebGL2 轻量 704 宽重拍茶席右移极限。让近距离主图采样先检验邻域深度，再找另一方向的有效样点。窗前多余的提梁弧消去，杯沿仍有第二条短白线，树后细节显锐。[标准档](../evidence/web/W21F/right.png)也出现邻接混色。
- W22 保留距离阈值，优先抑制杯沿重线，另看藤环交界和屋面。横、竖两个方向的相对深度变化都低于 0.028 才接受这个替代样点。右侧重线减到零星亮点，壶嘴的轮廓也更单一。[同一标准档](../evidence/web/W22F/right.png)保留。仍需把 J83 原有浅景深带回补图，避免柳枝和屋面过清。

### W23 · 揭开东廊

|缩到岸边，近柱遮住的廊道露出一大块平色|补拍后能看见下一间和柱础|
|---|---|
|![旧](../evidence/web/W22DC/right.png)|![新](../evidence/web/W23DC/right.png)|
|![原轻量](../evidence/web/W22D/right.png)|![新轻量](../evidence/web/W23D/right.png)|

J56 横移时右侧漏色、天空矩形接缝、桨后细线都很明显。先解决缺口。把东岸第二、三间的梁柱、撑木与栏杆单独编组，只在[第二次取光](../evidence/web/light/J56B/run.json)对相机射线隐藏，阴影与镜面反射保留。补图宽 1024 → 1088，其余机位、焦距、采样与浏览器相机参数不变。模型多一组绘制，标准 GLB 增加 19,280 字节，轻量增加 15,568。CPU 标准 1024 和 WebGL 轻量 704 都恢复了廊柱暗部和门前台阶。对照[另一端](../evidence/web/W23DC/left.png)，柱脚仍然成立，檐影略软，岸下部分位置的侧壁和灯笼后面仍见少许底色。先保留。

### W24 · 两张取光之间的天色

|W23 轻量，左上矩形清楚可见|W24 轻量，外圈柔和过渡|
|---|---|
|![原](../evidence/web/W23D/right.png)|![新](../evidence/web/W24D/right.png)|
|![原标准](../evidence/web/W23DC/right.png)|![新标准](../evidence/web/W24DC/right.png)|

左上天色割裂，墙外沿有细白边，雨丝被远山吃掉。先处理天色。两张烘焙的天光在边缘亮度不同，只有两张深度都确认是天空时，才在主图最外 7.5% 之间作平滑插值。檐口仍做正常的深度比较。固定原极限位观察，左上角亮度硬切不见了。以截图左上为原点，CPU 取 x=58，y∈[28,44)，WebGL 取 x=40，y∈[21,30)，左右各取 5 像素。在条带里逐列算相邻两列 RGB 差的绝对值均值，最大值分别由 12.58 降到 1.02、13.30 降到 0.41（8 位色阶）。[中轴向左](../evidence/web/W24A/left.png)与[向右](../evidence/web/W24A/right.png)的群殿没有跟着天色变化。墙边的虚线仍在，先留新版。

### W25 · 雨量

|关闭|48%|100%|
|---|---|---|
|![关](../evidence/web/W25Water/mid.png)|![中](../evidence/web/W25Water/left.png)|![满](../evidence/web/W25Water/right.png)|

原来的满雨量接近小雨，画面前部几道长线太显眼，水花难以看出。优先补足不同距离的雨丝，在相同种子序列上继续增加空间采样。保留每滴透明度和原速度，保持近中远遮挡，不把雨丝加白。以下在时间零、原点比较。三种设置关雨时，新旧 PNG 字节一致。

|固定机位，雨量开到最大|W24|W25|
|---|---|---|
|CPU 轻量 704|![原](../evidence/web/W24Water/right.png)|![新](../evidence/web/W25Water/right.png)|
|CPU 标准 1024|![原](../evidence/web/W24Boat/right.png)|![新](../evidence/web/W25Boat/right.png)|
|WebGL 轻量 704|![原](../evidence/web/W24WaterG/right.png)|![新](../evidence/web/W25WaterG/right.png)|

新图中船头左侧和桥洞内出现较细的远雨，水面上的明暗竖线和前景雨丝不再孤立。暖灯和船夫剪影仍分得清。保留，接下来核对水面与雨圈的运动。满档 CPU 轻量通过深度与圆形边界检查的雨丝像素从 2,081 到 4,907（含重叠），只能说明作用范围。

### Web 第五次五轮复盘 · W21–W25

最显著的是东廊由一片底色变成下一进柱廊。继续保留按构件取光和补图，避免一概放宽深度阈值。两种绘制路径的天空过渡、杯口和提梁够稳定，抬头和转角极限仍能见到墙边碎点。下组核对水纹、浅景深、灯孔与运动极限。补做两指操作、新版构建、加载时间和帧率。

### W26 · 水面上的落点

|倒影保留，旧雨圈时常只剩针尖|根据远近调整亮边宽度|
|---|---|
|![原 CPU](../evidence/web/W25Wave/waves.png)|![新 CPU](../evidence/web/W26Wave/waves.png)|
|![原 WebGL](../evidence/web/W25Pool/waves.png)|![新 WebGL](../evidence/web/W26Pool/waves.png)|

东廊正位，满雨。原来雨圈少而细，横向倒影漂动与落点关系弱，前部雨线偏长。优先处理水面。用世界坐标随机分布雨圈，按距离放宽浅角上的反光带，改变其角向明暗，让局部波峰稍微扭动灯影。保留船水交界的深度检查。水面能看见断续扩张与消散的椭圆，船前水影还在。有些在平静区域显得整齐，保留在强雨档，日常仍用 36%。雨线和涟漪都由雨量驱动，各自独立采样，不逐滴计算碰撞。

[CPU 960 宽标准画布](../evidence/web/W26Wave/sequence.json)共取 13 个时刻，上排对照是第 0、1、3、6、9、12 个样本（从 0 起，每格时间单位 1/16 秒），每块左上角 60,394，640 × 146。[WebGL 704 宽轻量](../evidence/web/W26Pool/sequence.json)取 0、0.25、0.5、0.75、1 秒，前四块来自 42,296 的 480 × 100 像素。两条渲染路径的每组时刻画面均不同，跳回零秒时都能重现各自第一帧的 PNG 摘要。这里用公开方法 seek，检验受控时间点的真实绘制，不据此算帧率。此处试渲所用的旧补光任务在最后一张检查完成后报过脚本结尾错误，运行期间更新了脚本。已对每张输入另跑图像摘要和尺寸检查，现有脚本通过 Bash 语法检查，构建另查工程、焦距、相机和成品散列。

### W27 · 隔水问茶的远窗

![茶席三种机位，标准档 CPU，上方 J80，下方 J83](../evidence/web/W27Tea/window.png)

![同组检查，轻量档 WebGL](../evidence/web/W27TeaG/window.png)

移动到最左与最右，J80 远窗上部仍有白角，移开柳梢时后面的桥拱突然变清楚，篷顶亮带显得生硬。按[同条件静帧](jiangnan.md)复核，优先移除补光伪影。切到 J83 的同一组投影，主图沿用 R02。补图保留景深，镜头焦距和光圈值均乘以 0.8，保持入瞳直径。最左、正中、最右都看不见白角了，窗框和篷顶的暗面衔接更安静。少量柳叶轮廓仍有碎边。保留 [J83](../evidence/web/W27Tea/component.png)。

- 标准档 1024 像素宽，裁片左上角 576,0，238 × 240。[旧](../evidence/web/W26Tea/browser.json)与[新](../evidence/web/W27Tea/browser.json)均在同一软件光栅器执行。
- 轻量档 704 像素宽，左上角 394,0，171 × 165。[旧](../evidence/web/W26TeaG/browser.json)与[新](../evidence/web/W27TeaG/browser.json)均使用云端 Chromium WebGL2 软件驱动。
- 裁切前用相同的三维相机，时间停在 0。左端姿态为 (−1,0.62,0.45)，右端 (1,−0.81,−0.86)。三维首选资产压缩文件合计，标准档从 669790 到 633904 字节，轻量档从 306130 到 298928 字节。记录中的用时与其他渲染任务共享算力，不能用来比较硬件。

### W28 · 网页桥石

|CPU 标准档|WebGL 轻量档|
|---|---|
|![右拱标准档](../evidence/web/W28Arch/stone.png)|![右拱轻量档](../evidence/web/W28ArchG/stone.png)|

依次取左、中、右，上排 J70，下排 J82。姿态同 W27。旧版主画面中船篷上有一条浅亮痕，左右转角都能看到拱边的平面色块，灯架尖有碎点。先把 [J82 的船灯位置](motion-river.md)同步到高低两档模型、[前层取光](../evidence/web/light/J82front/)、[后层](../evidence/web/light/J82/)和海报。第 84 帧的石缝、船灯与暗篷仍连在一起，亮痕消失但差异较小。保留修灯，接着解决露出的河岸。标准档每块 202 × 190，左上角 525,166。轻量档每块 160 × 145，左上角 356,108。[画面左端](../evidence/web/W28Arch/left.png)和[右端](../evidence/web/W28Arch/right.png)保留可见问题。

组件与展示站开始共用 [scenes.ts](../web/src/scenes.ts) 清单。每次构建核对各自的资产来源、焦距比例、可见性分组与散列。初次检查发现中轴主层和补层使用不同的雁群规则。按 W07 的制作记录核对，第一层保留静态雁用于深度测试，补层中才移除雁与树。按实际分层核对后整套构建通过。

### W29 · 让桥后的河岸露出来

|标准档，最右与正中|轻量档，最右与最左|
|---|---|
|![补出左拱外](../evidence/web/W29Arch/quay.png)|![轻量档同组检查](../evidence/web/W29ArchG/quay.png)|

沿用 W28 的位置、天气与时刻，图上为原版，下为新补图。问题是右移左拱边有棕色断块，左移右拱有细白线，近灯附近能看到几粒色点。先补拱后远景。保留桥投影和反射，仅在次级取光相机隐藏石桥。对照[原补图](../evidence/web/light/J82/radiance.png)与[新补图](../evidence/web/light/J82quay/radiance.png)，最明显的是左侧河岸的立柱与窗户连回来了。CPU 标准档极右端退回色块的像素从 6985 降至 2801，左端从 4624 降至 3353。裁片位置分别为 148,160 的 334 × 225 与 95,126 的 240 × 148。

代价在[灯的左侧](../evidence/web/W29Arch/left.png)。当船、船灯和桥一起从次级相机里隐去，重新露出的桥面也失去了取光来源，留下几小块明亮碎片。保留河岸补图和 [W28 灯后桥石的参数](../evidence/web/W28Arch/lighting/back.json)，分开用。

```bash
scripts/cloud.sh web/tools/light_pass.py J82 build/radiance/J82quay --scale .8 --width 1024 --samples 12 --open-arch
scripts/cloud.sh web/tools/texture.py J82 build/radiance/J82quay build/quay-light back --profile R04
```

### W30 · 船灯后的一块青石

|标准档桥面|轻量档桥面|
|---|---|
|![左、右端的灯](../evidence/web/W30Arch/lamp.png)|![左、右端的灯](../evidence/web/W30ArchG/lamp.png)|

从上到下是 W28、W29、W30，左列向左看，右列向右看。灯右边多半圈纸，缆绳后有黑碎点，拱上石栏边还有极细的影。先处理最亮的灯。把 W28 的补图复用于桥石，W29 的补图留给桥后。桥石做深度测试时重新放回这座桥，其他建筑仍隔桥取光。每一处细节只在主层和自己的补层之间选择。石拱的灰面回来了，灯只剩一道纸边，缆绳与暗面能分开。[左拱后的窗柱](../evidence/web/W30Arch/quay.png)没有退回棕色断块，同一右端依次 W28、29、30。保留这个版本。

标准档裁片从 617,251 取 227 × 195，轻量档从 420,162 取 170 × 148。窗柱从 144,148 取 272 × 217。三轮使用同一时间和 W27 姿态。仅过桥镜头增加[一对 WebP](../evidence/web/geometry/J82/detail.json)。[标准档](../evidence/web/W30Arch/browser.json)当次多下载 75630 字节，Wasm 线性内存从 30670848 增至 35389440 字节。[轻量档](../evidence/web/W30ArchG/browser.json)多下载 27718 字节。未计入海报与公共代码。收集 J82 时给 collect.py 加 `--detail` 并指向 W28 的补图目录，其 back 报告仍保留原始生成名，构建按用途映射。

### 第六次五轮复盘 · W26–W30

雨圈保留不规则亮边。茶席和桥洞均跟随最终离线工程，侧移能看见墙后的远岸。连续两轮检视同一个开口，发现靠多藏一组物体不能同时解决前后遮挡，改用分材质选择的两组补图。左右转到边界时，天空仍会露出石栏的虚轮廓。下组先查天空采样。中轴自动运镜另取了[定时序列](../evidence/web/W26Auto/sequence.json)，[雁阵检查图](../evidence/web/W26Auto/see-geese.jpg)可逐格查看队形和檐脊的相对运动。定时取样只用于复现与审图，性能以连续运行测试为准。

### W31 · 望柱的第二条轮廓

![标准档，向两端看](../evidence/web/W31Arch/sky.png)

![轻量档，同组](../evidence/web/W31ArchG/sky.png)

上 W30，下 W31。原来向左看，望柱靠天空的一侧有一圈虚线，屋檐上方有斜线，右移时柳树下有蓝色条纹。先处理天空与石栏。取一小圈相邻深度判断天空采样是否接近前景。深色的细线消退，但底色与旁边的天光有色差，放大看望柱的浅轮廓还在。标准档来自 365,0 的 368 × 102，轻量档来自 234,0 的 285 × 72。保留试验，回到原始三维场景验证单独的天光。

### W32 · 真正移开望柱

|CPU 标准|WebGL 轻量|
|---|---|
|![从上到下 W30、W31、W32](../evidence/web/W32Arch/sky.png)|![相同时刻，最左与最右](../evidence/web/W32ArchG/sky.png)|

W31 的浅色望柱和墙边、柳后偏蓝的竖痕、远山和天空的交界仍一起挤在一张补图里。继续扩大检测范围只会让色斑变大。回到第 84 帧的 [J82 原场](snapshots/J82.json)，隐藏建筑、树、远山和水面，保留世界材质的云与相机合成。以 0.8 倍焦距、416 × 234、4 样[单独渲染](../evidence/web/light/J82sky/radiance.png)。浏览时天空仅随相机旋转。只有当前三维视线不落在物体上时才取这一层，远山仍由网格遮挡。

上两行是之前的两个版本，最下一行的石栏与屋檐已能干净地移开，左端的斜线也消失了。桥边墙上的细杆和石栏镂空还存在锯齿。标准档从 358,0 取 417 × 116，轻量档从 236,0 取 284 × 84。保留，两档共用 [4698 字节](../evidence/web/geometry/J82/sky.json)的 WebP。接下来复核柳梢更多的东廊。

```bash
scripts/cloud.sh web/tools/light_pass.py J82 build/radiance/J82sky --layer sky --width 416 --scale .8 --samples 4
scripts/cloud.sh web/tools/texture.py J82 evidence/web/light/J82sky build/maps/J82sky sky --profile R04
# 另存目标可避免覆盖已验资产。J82quay 目录里使用新远岸，J82 的 back 恢复桥石。
scripts/cloud.sh web/tools/collect.py J82 build/geo/J82 build/maps/J82quay --detail build/maps/J82 --sky build/maps/J82sky --assets build/check/assets --evidence build/check/logs
```

### W33 · 柳丝与山尖

![标准档，W32 上与 W33 下](../evidence/web/W33Stern/sky.png)

![轻量档，W32 上与 W33 下](../evidence/web/W33SternG/sky.png)

东廊的右移上方有四五条蓝色柳枝残影，左移时山体分叉、塔尖旁的天光有方块。按 W32 方法从 [J56 单独渲染天空](../evidence/web/light/J56sky/)，沿用 R02 调色，用 4874 字节的同一张图覆盖两个档位。山脊变回一条，塔角与屋檐都清楚了。远塔细杆仍可能在轻量档丢失一两像素，硬件端的抗锯齿另测。保留。左、右两端的时间均为零。标准档从 301,0 裁 459 × 116，轻量档从 170,0 裁 352 × 88。

```bash
scripts/cloud.sh web/tools/light_pass.py J56 build/radiance/J56sky --layer sky --width 416 --scale .8 --samples 4
scripts/cloud.sh web/tools/texture.py J56 evidence/web/light/J56sky build/maps/J56sky sky --profile R02
scripts/cloud.sh web/tools/collect.py J56 build/geo/J56B build/maps/J56B --sky build/maps/J56sky --assets build/check/assets --evidence build/check/logs
```

### W34–W35 · 楼檐和灯笼边缘的舍入

![灯廊最右，原版、直接跳过空区、保持原累加次序](../evidence/web/kernel/lantern.png)

轻量档在软件驱动上转得慢，灯廊铜炉旁有亮点，朱柱间有浅竖缝。先在**同一批实景数据、视点与分辨率**下减少无用计算，观察铜炉与柱边有无损失。[首次记录](../evidence/web/kernel/first.json)显示过桥机位在画三角形和表面取光上都要花时间。细长斜面包围盒会扫到大量空像素。

- W34。先按三角形三条边和像素行的相交区间，略放宽左右边界。只处理宽度超过 36 的包围盒，保留原本的逐像素深度测试。右移画面从 583,194 取 107 × 66，按最近邻放大三倍。小图难以察觉，但[铜炉灯廊](../evidence/web/kernel/W34/Lantern/kernel.json)右移时有 18 个像素至少一个颜色分量差了 12 以上，峰值 96。过桥没有这样的差异，中轴一处。不同的浮点累加次序在近共面处会改变取光结果。退回此版。
- W35。左边界之前保留原来的单精度加法次序，仍跳过越界的逐像素测试和右侧空区。灯廊铜炉边恢复原状。6 镜 × 3 个姿态，核内输出 RGB 全部逐像素相等，覆盖与空洞也没有变化。结论仅覆盖这些姿态。竖缝本来就有，另查来源。

|轻量档 704 × 396|原版毫秒|W35 毫秒|原始测量|
|---|---:|---:|---|
|中轴|49.49|40.67|[Axis](../evidence/web/kernel/W35/Axis/kernel.json)|
|风雪|59.96|51.00|[Gallery](../evidence/web/kernel/W35/Gallery/kernel.json)|
|灯廊|72.19|68.04|[Lantern](../evidence/web/kernel/W35/Lantern/kernel.json)|
|东廊|61.84|56.02|[Stern](../evidence/web/kernel/W35/Stern/kernel.json)|
|过桥|66.16|52.69|[Arch](../evidence/web/kernel/W35/Arch/kernel.json)|
|茶席|69.73|62.35|[Tea](../evidence/web/kernel/W35/Tea/kernel.json)|

[测试代码](../web/tests/kernel.mjs)在云端 Chromium 156 内记录实际组件的一组 WebAssembly 绘制调用，把同一个几何、纹理、雁群和相机状态复制到另一份内存，分别重放中、左、右，比较 RGBA 中三个颜色通道和深度是否为零。计时在最右端。两个版本各预热 10 次，然后原包与候选各 4 批，每批 6 次，交换先后。表内为 CDP Performance.ThreadTime 的单次均值，含测试指令开销。中轴、灯廊和过桥用旧包配新核，风雪、东廊和茶席用新包配旧核。多项离线工作并发，测试时间有波动。这里只比较内核，尚未包含相机动画、合成上屏和用户输入，不能换算为网页帧率。

```bash
# 在当前 W35 的发行包中装入 W33 对照，输出 first 为当前、second 为旧核
git show 28c3299:web/src/span.wasm >build/before-clip.wasm
node web/tests/kernel.mjs build/check-arch build/before-clip.wasm arch light 704 6
```

### Web 第七次五轮复盘 · W31–W35

取光和运算误差是不同问题。天空从扩大遮挡检查改成原工程独立取光，保住轮廓。光栅化试跳过空行时，灯廊放大看似一样，逐像素检查抓到小块色差。选 W35，保留原先的数值顺序。下一组回到竖缝、运行中切镜、完整加载与播放检查。

## W36 · 铜炉和柱间的亮缝

![轻量在上、标准在下。每排先是原来的左、中、右三处，其次是分开铜炉后](../evidence/web/censer/cen36.png)

W35 侧移时远柱间有一条亮缝，炉侧卷耳消失，台座和地面交界有白点。先还原这一小片的空间关系。回到 [S82 第 84 帧](../showcase/stills/snow/C/C-lantern.png)与完整模型。朱柱之间确实能看到天空和远屋。保留这道亮缝。离得更近的铜炉被归到石面和栏板里，轻量档里双耳的外缘缩到了炉肚以内。取第 25 组缠枝熏炉的原件单独简化。以下都使用 S82、同一帧和相机，强制轻量或标准档，相同软件渲染器，704 × 396，天气置零。上图裁片的左上角为 356,197、387,198、391,198，每片 156 × 154。

|版本|灯廊 GLB 字节|中位|左移|右移|彩色与深度|
|---|---:|---:|---:|---:|---|
|轻量原版|263696|997|959|1060|[并排](../evidence/web/censer/C36light/depth.png)|
|轻量分组|276752|591|553|658|[并排](../evidence/web/censer/M36light/depth.png)|
|标准原版|659708|300|258|310|[并排](../evidence/web/censer/C36std/depth.png)|
|标准分组|692284|204|194|237|[并排](../evidence/web/censer/M36standard/depth.png)|

[浏览器读取](../web/tests/measure.mjs)实测绘制时的镜头、裁面和反深度，[重放](../web/tools/gaps.py)同一姿态的所有原始三角形。两档与两次修改分别回放，三处原始深度摘要逐一相同。并排图从左到右为成像、原始深度与简化深度，蓝色表示没有命中。表格列出左上角 399,106 起 305 × 220 内原始深度约 21 米以内、简化后远了三成以上或落空的像素数，包含炉旁的栏杆和地面。只能诊断几何差异，不能当成颜色正确的证据。

轻量档恢复了右移时铜炉右侧的弧度，炉盖不再被削成平直折线，标准档保住耳部缺口。这次只增加两档模型的体积，保留。向左右移时炉身仍有一圈断续的暗边，透雕上还能看见地面的浅色斑点。下一轮重新渲染被遮挡的石面。

```bash
# 在 build/geo/S82 为同一工程的未简化导出，且已编译 build/visibility.so 后运行
node web/tests/measure.mjs build/lamp-dolly lantern light 704
scripts/cloud.sh web/tools/gaps.py build/geo/S82 build/lamp-dolly build/lamp-depth
# 也可在宽度后给出同一机位、同档位的候选 GLB 路径，只在该次测试中替换模型
```

## W37 · 穿过铜炉找铺地

[取光原片](../evidence/web/light/S82stone/radiance.png) · [相机和隐藏对象](../evidence/web/light/S82stone/run.json) · [实测记录](../evidence/web/censer/W37/)

侧移时暗线像另一只炉子，炉盖边暗白交替，栏杆望柱上也有漏色。先隔离铜炉。保持 W36 的模型、主取光、光照、天气和视点不变，只给灯廊的辅助镜头另拍石面。关闭第 25 组对相机的可见性，光线仍会打到铜炉，投影保留。辅助深度也按对应关系移除这一组。中位看炉耳，左右看炉底。各行的三格从左到右为左移、中位、右移。

|浏览器 WebGL，轻量先旧后新，标准先旧后新|软件路径，同一顺序|
|---|---|
|![侧移亮边](../evidence/web/censer/W37/gpu37.png)|![软件路径](../evidence/web/censer/W37/cen37.png)|

WebGL 用 704 × 396、912 × 513 两种规格，默认 0.13 雪量，停在同一时刻。软件路径固定为 704 × 396、天气关。逐对核验两套软件绘制的 6 个场景深度缓冲，摘要相同。右移炉肚旁边的第二道边和左移柱脚上一圈深色弧线消失。铜炉近边与石板分开，受光面仍有铆钉的小亮点。标准档右移在雪盖上方还有几点亮斑，台阶与望柱仍有碎色。取 W37，继续单独处理栏板。辅助 WebP 轻量从 30814 降至 30088 字节，标准从 83700 降至 81604 字节。

```bash
scripts/cloud.sh web/tools/light_pass.py S82 build/bare-stone --scale .8 --width 1024 --samples 12 --open-censer
scripts/cloud.sh web/tools/texture.py S82 build/bare-stone build/verified-bake back
node web/tests/inspect.mjs build/porch-gl lantern light 704 dolly webgl
node web/tests/inspect.mjs build/porch-large lantern standard 912 dolly webgl
```

## W38–W40 · 望柱前后

|W37 → W38 独立简化|W38 → W39 让开栏杆|W39 → W40 补看栏板|
|---|---|---|
|![比形](../evidence/web/censer/W38/rail38.png)|![取地](../evidence/web/censer/W39/rail39.png)|![补细节](../evidence/web/censer/W40/rail40.png)|

三组软件路径的实测截图均取自 704 × 396，左上角 518,200 起 186 × 166。每组第一行轻量修改前，第二行修改后，第三与第四行用相同顺序展示标准档。左移、中位、右移的相机与 W36 相同。

- **W38**。轻量档望柱积雪被削掉一边，柱间远石变成亮点，台阶栏板的灰色压进地面。先拆出原来三层台基的九个望柱、积雪和栏板网格，把石头的几何预算多分给前景。中位的圆头完整了些，轻量档左移时近处漏深由 553 处降到 396 处，仍能看见一圈黑白点。两档 GLB 分别增加 10836、14908 字节，保留。分档记录见[轻量](../evidence/web/censer/W38/light.json)与[标准](../evidence/web/censer/W38/standard.json)。
- **W39**。望柱左侧碎点、远栏下沿串色、台阶侧面留影。以 W38 为对照，辅助相机再隐去栏板与望柱，重新出[取光原片](../evidence/web/light/S82rail/radiance.png)。近景望柱的雪不再带黑边。退步出现在画面最右，远处立柱的侧面露出底色，浮雕失去明暗，向左拖动时尤其明显。
- **W40**。保留 W39 新露出的踏步和阴影，栏杆自己另读 W37 的无炉石面，给栏杆专用的深度只恢复这一组构件。复用 W37 的两张 WebP，根据画质只传一张。两档三处姿态的主绘制反深度与 W38、W39 完全相同，差异集中在受遮挡位置的取色。远处格纹恢复，近处雪顶保留。轻量档最右上端很细的栏板还有散点。保留两层。

![WebGL 复核，轻量与标准均为上 W39，下 W40](../evidence/web/censer/W40/webgl.png)

WebGL 保留默认雪量 0.13，轻量取左上 518,200，标准的 912 × 513 取 726,238，各 186 × 166。实测灯廊请求中的模型与取光图合计从 402352 增到 432440 字节，[标准](../evidence/web/censer/W40/full.json)从 1082508 增到 1164112 字节，均未计脚本、海报和 HTTP 首部。只有灯廊镜头加载这张附加图。可从 [W39](../evidence/web/censer/W39/) 和 [W40](../evidence/web/censer/W40/) 对照实测。

```bash
scripts/cloud.sh web/tools/light_pass.py S82 build/bare-steps --scale .8 --width 1024 --samples 12 --open-censer --open-rail
scripts/cloud.sh web/tools/texture.py S82 evidence/web/light/S82rail build/steps back
scripts/cloud.sh web/tools/texture.py S82 evidence/web/light/S82stone build/rails back
# 另在 build/steps 按原流程制作 front 与 poster，两者来自 showcase/stills/snow/C
scripts/cloud.sh web/tools/collect.py S82 build/geo38 build/steps --detail build/rails --assets build/matching/assets --evidence build/matching/geometry
```

### Web 第八次五轮复盘 · W36–W40

远柱亮缝与原景相同，不封堵。把预算留给炉盖、卷耳和望柱雪顶。相同模型侧移后的深度对照能区分轮廓和色彩，辅助投影必须同时保留被遮挡的石面和遮挡物本身。已保留 W40。下一步核实固定机位下是否可以只更新飞雪，切换、自动运镜与动态物件仍需重画。

## W41 · 相机停下，雪继续下

停在风雪长廊和灯廊时，CPU 路径仍在重复求整幅遮挡和取光。直接复用屏幕会把上一帧的雪留在画面里。沿用原深度，着色后把未叠雪的 RGBA 暂存到用过的顶点色缓冲。每次恢复干净底色，再用正在前进的时间和深度绘制粒子。只在手动固定且全部主体都静止的雪景镜头启用。尺寸变化、镜头矩阵变化、自动运镜、换景时整幅重算。中轴有雁群，江南有水波和船，都保持完整绘制。

[固定机位测试](../web/tests/static.mjs)调用构建后的组件，以相同时间开雪、改天气、恢复、换姿态、变更画布宽度。[原版与改版的读回对比](../web/tests/static-compare.mjs)对两个机位各取 25 组 RGBA 摘要，包括四组不同视点的五个状态、两次计时结束的画面、尺寸变化的三个状态。逐对比时间、矩阵输入、画布大小、像素摘要、天气触及像素数、Wasm 内存，全部一致。复用时主体三角形实绘为 0，飞雪仍然在变。另查[雁行](../evidence/web/hold/W41axis.json)与[过桥](../evidence/web/hold/W41arch.json)，没有误用缓存。

|CPU 路径|画布|固定机位更新次数|W40 毫秒|W41 毫秒|Wasm 字节，两版相同|
|---|---|---:|---:|---:|---:|
|灯廊轻量|704 × 396|10|[50.49](../evidence/web/hold/W40lamp.json)|[0.80](../evidence/web/hold/W41lamp.json)|15073280|
|风雪长廊标准|848 × 477|12|[99.03](../evidence/web/hold/W40gallery.json)|[0.89](../evidence/web/hold/W41gallery.json)|28901376|

云端 Chromium，桌面视口，软件路径。取 `Performance.getMetrics` 的渲染主线程 ThreadTime，除以固定次数的 `seek`。同期有离线渲染。只记录调用成本，不含显示器刷新与合成等待，不能用倒数替代实际帧率。自动移动的核对和计时另保留在 JSON 中。这个优化对实时相机移动的开销帮助很小。

```bash
node web/tests/static.mjs build/fixed-window lantern light 704 10
node web/tests/static.mjs build/fixed-hall gallery standard 848 12
node web/tests/static-compare.mjs
# 在最后传入旧版 index.js 路径用同一套资产复测。W40 发布输入见提交 7206bc2。
```

### W41 回归 · 在同一份包中连续运行九组测试

[入口、浏览器版本和构建摘要](../evidence/web/contract/browser08/viewer.json)中 selection 为空，表示未按用例筛选。实际使用 Chromium 156.0.8078.79，服务只监听云容器环回地址。以下测试在同一次命令中均通过。触控采用浏览器设备模拟，跨站使用本机不同源，不能据此推断真机帧率或公网下载时间。

- [手动取景、天气、全屏与调整大小](../evidence/web/contract/browser08/input.json)，[切换与销毁](../evidence/web/contract/browser08/switch.json)，[无 GPU 或缺资源时退回展示图](../evidence/web/contract/browser08/fallback.json)，[双指捏合与放大](../evidence/web/contract/browser08/touch.json)。
- [跨域加载与资源复用](../evidence/web/contract/browser08/foreign.json)，[不同源 iframe 的握手和拒绝无效指令](../evidence/web/contract/browser08/embed.json)，[JS 和 iframe 并排运行及重建](../evidence/web/contract/browser08/example.json)。
- [离开屏幕后停止推进](../evidence/web/contract/browser08/visibility.json)，[反复换镜后的内存与释放](../evidence/web/contract/browser08/release.json)。最后清空挂载节点。浏览器自身保留的缓存和进程内存不能等同于尚存的实例。

### 六镜播放中的切换 · W41

云端和三条雪片、一条茶席、两张高清与复开检查共同占用 4 核。Chromium 156 新上下文，环回 HTTP。按中轴、风雪、灯廊、茶席、听雨桥、东廊、中轴、东廊依次实播。首次从脚本加载开始计时，后续从调用换镜开始，等到中心像素可以读回。每镜 12 个连续帧间隔，验证帧号、时间和相机位置确实前进。采样包含读回耗时。两组自动选择均落到 CPU 与轻量资源。

|环境|绘图区|第一幅三维画面|另五镜首次进入|八段实测帧率范围|再访两镜的新增资源传输|
|---|---|---:|---:|---:|---:|
|[桌面 1120 × 860](../evidence/web/switch/W41/desktop.json)|896 × 504|8.84 s|1.07–2.19 s|1.58–2.02|0 B|
|[模拟触屏 390 × 844](../evidence/web/switch/W41/touch.json)|560 × 315|11.22 s|1.37–2.03 s|2.02–2.73|0 B|

第一次总传输 1,773,925 字节，其中镜头资产 1,056,854 字节。两次回访都需要重建三维对象与重画，桌面回访东廊仍用 1.29 秒。并发时连续运动很不流畅，不能拿静止视角只重画雪的耗时外推。这里保留高负荷结果，与停渲后测量分列。模拟触控沿用云 CPU，不能视作真实手机的电量、散热或性能。

```bash
node web/tests/switch.mjs build/switch-desktop desktop auto auto 12
node web/tests/switch.mjs build/switch-touch touch auto auto 12
```

### W42 · 预判同面像素的成本

移动灯廊仍慢，匾额暗字和石雕边缘不能糊成一块，定点飞雪容易使差分误判。尝试在贴图未用的第四通道记下深度邻域是否平稳，在内部跳过八邻域判断。[实验源码](../evidence/web/kernel/W42/edge-study.c)和[首次测试](../evidence/web/kernel/W42/test.json)可复查。中间机位出现 148 个不同像素。用原版对自身跑[空白对照](../evidence/web/kernel/W42/control.json)重现同样偏差。回放时漏掉了 JS 恢复雪前底图的步骤，在同一底图上累加了两次雪。改成同一组静态指令只留最后的降雪。

复验 704 × 396 轻量灯廊，三机位飞雪、柱脚和檐下暗部与 W41 [逐像素相同](../evidence/web/kernel/W42/images.json)。交错的整幅绘制命令回放每次线程耗时从 50.02 增至 51.26 毫秒，[增幅 2.48%](../evidence/web/kernel/W42/fixed.json)未显示收益。只保留校正后的检测脚本。分支和预处理的成本值得关注，继续测其他环节。

## W43 · 飞过中轴的雁

原中轴镜头在五只雁变化时依然重算整个皇城。复用整幅会把雁印在天空，去除深度又可能让鸟盖住屋脊或让雪穿过翅膀。保留无鸟、无雪的建筑底色和它的逆深度。在这两张干净缓冲上，单独更新雁的五套骨架变换和翼面插值，再用同一深度比较绘制雪。雁群原有的平涂色直接进入输出，建筑光照统计现在只计建筑层。手动机位复用，其余运镜照常重绘。

|同一相机连续定位 16 次|原版每次线程耗时|W43 每次线程耗时|两版自动运镜耗时|新增 Wasm 字节|
|---|---:|---:|---:|---:|
|轻量 704 × 396|[32.294 ms](../evidence/web/hold/W41-light-axis.json)|[1.330 ms](../evidence/web/hold/W43-light-axis.json)|32.088 / 36.674 ms|1,114,112|
|标准 960 × 540|[73.783 ms](../evidence/web/hold/W41-standard-axis.json)|[1.516 ms](../evidence/web/hold/W43-standard-axis.json)|70.815 / 68.975 ms|2,097,152|

云端 Chromium 软件渲染，与离线片共用 CPU。各 25 组等价画面，包括两侧移动后的定点、飞雪、关闭、再开、缩放、自动。像素 SHA-256 和天气覆盖数逐一相符。[另取 24 个时刻](../evidence/web/hold/W43-profile.json)，只在有鸟的 19 个时刻绘制这一组模型，未调用建筑的清空、着色。保留固定机位收益。轻量档自动运镜这次偏慢约 4.6 ms，后续整段实测单列。新增深度缓存只在中轴分配。

```bash
# W41 的 index.js 来自 3e5587e 对应构建。两次使用同一组资产。
node web/tests/static.mjs build/before-axis axis light 704 16 build/W41.js
node web/tests/static.mjs build/after-axis axis light 704 16
node web/tests/static-compare.mjs build/before-axis/test.json build/after-axis/test.json
node web/tests/profile.mjs build/held-sequence axis light 704 24 manual
node web/tests/flight-back.mjs build/back-again build/W41.js
```

另抽[两档降雪下的 42 幅画面](../evidence/web/hold/W43-loop.json)，逐点比对旧版，覆盖第 8 秒离开、第 21 秒回到可绘范围和第 29、58 秒两次回环。图像和天气覆盖均无差异。回看无雪 0、8、26 秒的宫门和屋脊，雁群离开后没有残影。

## W44 · 逆光柳梢进入浏览器

东廊柳枝边缘有青点，靠近远山的枝叶断开，移动相机后天空和叶片的接缝可能加重。把离线相机已验证的[逐样雾量](air.md)带回投影贴图，先只替换正面光照。用 J91 取 1664 × 936、20 样、3 次反弹的[固定光照](../evidence/web/light/J91front/)。组件用原 W43 构建和同一组 GLB。雨量、时刻、视域、相机位移、渲染方式和三角形数相同。先用旧资源正常加载，第二次只拦截清单上的指定 WebP 请求，用新贴图应答。

|左、中、右，同一机位上旧下新|实际浏览器局部，无缩放|
|---|---|
|[CPU 轻量 896 × 504](../evidence/web/W44a/relight.json)|![轻量柳树](../evidence/web/W44a/crops.png)|
|[WebGL 标准 960 × 540](../evidence/web/W44b/relight.json)|![标准柳树](../evidence/web/W44b/crops.png)|

标准档中间的柳丝靠向天光处从浅青回到灰绿，尖端仍有点状缺口，远山、屋脊与近树的距离更容易分辨。轻量档枝梢短碎，主干、桥栏和船灯保留下来。轻量贴图增加 1,218 字节，标准档减少 1,626 字节。选择新的前层。两档均为云端 Chromium 156.0.8078.79，强制 WebGL 使用软件实现。

```bash
scripts/cloud.sh web/tools/texture.py J91 evidence/web/light/J91front build/airmaps/J91 front --profile R02
node web/tests/relight.mjs build/W44a stern build/airmaps/J91 cpu light 896 front
node web/tests/relight.mjs build/W44b stern build/airmaps/J91 webgl standard 960 front
python3 web/tools/layer_review.py build/W44a build/crops44a 133 0 306 185
python3 web/tools/layer_review.py build/W44b build/crops44b 144 0 327 196
```

对比时 `web/dist` 对应 3f70062 的旧资产和组件。[测量脚本](../web/tools/layer_review.py)的差值按 RGB8 显示数据计算，仅用来定位改动，不能说明哪一版更好。

## W45 · 听雨桥上沿的透空处

过桥的柳叶和天空之间有青色白边，栏板圆洞与后面的天空反差大，手动推拉有可能放大边缘。只把正面投光改成 [J92](../evidence/web/light/J92front/)，条件与 W44 相同，用 R04 调色。两档保持 28% 降水量。

|左、中、右，上旧下新|实际浏览器局部，无缩放|
|---|---|
|[CPU 轻量 896 × 504](../evidence/web/W45a/relight.json)|![轻量拱顶](../evidence/web/W45a/crops.png)|
|[WebGL 标准 960 × 540](../evidence/web/W45b/relight.json)|![标准拱顶](../evidence/web/W45b/crops.png)|

三组标准档中，密枝交叠处的青白小点减少，右上叶梢与望柱仍可分开。两档左移时栏板圆洞旁的暗尖仍在。没有为了削去这块尖角去糊整段桥栏。最终仍要核对带遮挡层的站点输出。轻量减少 902 字节，标准减少 7,098 字节。保留 J92 正面光照。单独对 [J91 天光](../evidence/web/light/J91sky/)和 [J92 天光](../evidence/web/light/J92sky/)从新工程取样，分别与当前两张 416 × 234 的天光 WebP 核对，文件逐字节相同。

```bash
scripts/cloud.sh web/tools/texture.py J92 evidence/web/light/J92front build/airmaps/J92 front --profile R04
node web/tests/relight.mjs build/W45a arch build/airmaps/J92 cpu light 896 front
node web/tests/relight.mjs build/W45b arch build/airmaps/J92 webgl standard 960 front
python3 web/tools/layer_review.py build/W45a build/crops45a 70 0 377 151
python3 web/tools/layer_review.py build/W45b build/crops45b 75 0 404 162
```

### Web 第九次五轮复盘 · W41–W45

顶着负载跑固定机位时，先保留没有变化的雪景部分最有效。W42 邻域标志方案没省时间，撤回。W43 增加深度备份换来飞雁正确的遮挡。W44、W45 将离线校正用于同一份几何和同一套相机，保留两幅新的正面光照。天空独立成层的好处是能单独核验。下一步让江南定点也能保留两岸，船、柳和雨水仍得重算。复核新背景，不混用不同版本的取光文件。

## W46 · 镜头停下，船和柳继续动

东廊固定画面在重投每扇窗，水面会改变船下的遮挡，柳条会盖住不同的桥石。先减少没有动过的模型投影。手动机位停住时，只存固定组的深度与材质。每一步从这些深度开始，重画船、水和柳三组，再按新的遮挡逐像素投光。换大小、换相机或自动移动时重新计算。

用 W45 同一份旧资产把三个江南镜头各走一遍。CPU 软件绘制，Chrome 引擎的线程时间，单位为毫秒。每档每镜先热身，再走 16 次定位。没有折算为整站帧率。轻量画布宽 704，标准宽 960。测量时后台有并发 Cycles 和浏览器任务。新增内存为手动机位 WebAssembly 的实际增长量，含页对齐。纯自动路径没有分配这两块缓冲。

|机位|档位|复用前定点|本轮定点|复用前自动|本轮自动|新增内存字节|
|---|---|---:|---:|---:|---:|---:|
|东廊|轻量|[44.96](../evidence/web/hold/W45-light-stern.json)|[21.72](../evidence/web/hold/W46-light-stern.json)|43.06|38.66|2228224|
|过桥|轻量|[42.49](../evidence/web/hold/W45-light-arch.json)|[25.03](../evidence/web/hold/W46-light-arch.json)|43.78|47.19|2228224|
|茶席|轻量|[45.24](../evidence/web/hold/W45-light-tea.json)|[18.11](../evidence/web/hold/W46-light-tea.json)|48.40|33.07|2228224|
|东廊|标准|[82.27](../evidence/web/hold/W45-standard-stern.json)|[60.64](../evidence/web/hold/W46-standard-stern.json)|80.36|85.66|4128768|
|过桥|标准|[75.91](../evidence/web/hold/W45-standard-arch.json)|[46.68](../evidence/web/hold/W46-standard-arch.json)|75.46|85.73|4194304|
|茶席|标准|[73.24](../evidence/web/hold/W45-standard-tea.json)|[46.89](../evidence/web/hold/W46-standard-tea.json)|65.33|88.55|4128768|

每一对都测了 25 个相同时刻或姿态，包括两端、降水变化、改变尺寸、手动与自动的切换。共 150 组记录，RGBA 画布摘要、天气覆盖、主光、邻域、补光和无匹配计数均相同。六组手动都缩短了刷新时间。自动数据有快有慢，茶席标准档这次尤其慢。下一轮把耗时占比仍大的固定表面投光也放进来一起验证。W45 组件取自 2c57d46，W46、W47 与它使用同一份资产清单。

## W47 · 岸墙的颜色能保留多久

上轮仍在对静止的石材逐像素投光，重复查询两个深度图，还要正确处理柳条移开后的墙面。先在已存材质的空余位上做标记。当前像素确实是固定物体时，才写下它的着色结果和各次命中的分类。若船、柳或水到了前面，深度测试后整个字都会被动态像素取代。若叶片移开，原先从未看见的地方还没有这个标记，就在这一帧按真实空间位置取色。没有保存前一时刻的船、雨点和水。自动运镜不使用这个标记。

同一份 W45 对照，每个数仍为 16 次定位的平均主线程毫秒数，单位和画布见 W46。

|机位|档位|复用前定点|本轮定点|复用前自动|本轮自动|新增内存字节|
|---|---|---:|---:|---:|---:|---:|
|东廊|轻量|[44.96](../evidence/web/hold/W45-light-stern.json)|[14.21](../evidence/web/hold/W47-light-stern.json)|43.06|39.50|2228224|
|过桥|轻量|[42.49](../evidence/web/hold/W45-light-arch.json)|[16.44](../evidence/web/hold/W47-light-arch.json)|43.78|36.96|2228224|
|茶席|轻量|[45.24](../evidence/web/hold/W45-light-tea.json)|[17.12](../evidence/web/hold/W47-light-tea.json)|48.40|36.53|2228224|
|东廊|标准|[82.27](../evidence/web/hold/W45-standard-stern.json)|[36.19](../evidence/web/hold/W47-standard-stern.json)|80.36|77.53|4128768|
|过桥|标准|[75.91](../evidence/web/hold/W45-standard-arch.json)|[34.53](../evidence/web/hold/W47-standard-arch.json)|75.46|76.94|4194304|
|茶席|标准|[73.24](../evidence/web/hold/W45-standard-tea.json)|[23.34](../evidence/web/hold/W47-standard-tea.json)|65.33|73.68|4128768|

再做 150 组核对，所有画面和分项计数都相符。按降幅占上轮耗时的比例，标准茶席在定点时改善最多。未在 W46 的缓冲之外再增内存。另取[东廊 16 帧记录](../evidence/web/hold/W47-profile.json)，每次确有船、水和柳三次几何绘制和一次着色，另有降水绘制，没有重画房屋。保留。

自动定位中标准过桥和茶席偏慢。用同一进程内、同一个机位的完整绘制命令交错重放，剥离组件加载与页面开销。原版在前，改版在后。[茶席](../evidence/web/hold/W47-kernel-tea.json)从 76.29 变为 69.42 毫秒，[过桥](../evidence/web/hold/W47-kernel-arch.json)从 88.59 变为 94.86 毫秒。每幅左右端点和中位的色差像素、深度缺失都为零。两种结果不能推出自动镜头加速。接片结束后仍要在较空闲的机器上做全程实测。

```bash
# 检验相同几何、全幅像素和计数。每轮的 index.js 均由对应版本构建。
node web/tests/static.mjs build/check45 stern light 704 16 build/W45.js
node web/tests/static.mjs build/check47 stern light 704 16 build/W47.js candidate
node web/tests/static-compare.mjs build/check45/test.json build/check47/test.json
node web/tests/profile.mjs build/check47-profile stern light 704 16 manual
# 以下命令在未应用 W46 的原版组件中运行，W47.wasm 为本轮内核。
node web/tests/kernel.mjs build/compare47-arch build/W47.wasm arch standard 960 8
node web/tests/kernel.mjs build/compare47-tea build/W47.wasm tea standard 960 8
```

## W48 · 东廊的斗笠与桥后窗

前层的软边已经在 W44 复核，仍有三个接缝需要核对。柳枝换到新雾以后后层是否透出亮边，拱下能否看见另一条石边，橹杆靠水部分是否拖线。先统一空气。新旧前、后、天空全部换用同机位从 Cycles 回读的三张光照，保留相同 GLB、雨量、时间和三组位姿。原版在上，候选在下，左、中、右依次是左端、中位和右端。

|[标准档软件绘制](../evidence/web/W48a/compare.json)|[轻档 WebGL](../evidence/web/W48b/compare.json)|
|---|---|
|![东廊标准](../evidence/web/W48a/crops.png)|![东廊轻档](../evidence/web/W48b/crops.png)|

斗笠的竹边和透窗保留，新版后景蓝色更连贯，桥底斜线还有细碎暗点。向右移动，蓬后橹尖旁还有断线。保留新空气，另查桥与水。

## W49 · 分开听雨桥的四层光

三个问题是拱砖边是否错位，篷口与斗笠之间能否见到窗格，远墙上是否重复映出船夫。把 J92 的宽幅去桥、宽幅带桥、原焦段全景及天光成套接回过桥视角，构图、时间、模型与天气控制固定。

|[标准档软件绘制](../evidence/web/W49a/compare.json)|[轻档 WebGL](../evidence/web/W49b/compare.json)|
|---|---|
|![过桥标准](../evidence/web/W49a/crops.png)|![过桥轻档](../evidence/web/W49b/crops.png)|

新图在拱下保住青灰色空气，暖窗没有随明度变化淹没。没有出现第二个船身。轻档端点在帽沿左侧可见短线，换空气不能消去几何边附近的残迹。取新版。J91 和 J92 重新从存档提取，分别对照 J56 和 J82，顶点、面、中心视域、移动视域、连通块五份原始数组逐字节一致，重打包保留工程来源。W49 构建核对 49 项资源，12,492,864 字节。这个数含六镜双档和静态图，首屏只加载一镜一档。

```bash
web/tools/relight.sh build/new-river J91front J92front J91sky J92sky J91 J92 J92quay
# 用换版前的 dist 做基准。每一组 relight.json 内记录 JS、GLB、候选层和六张实拍的摘要。
node web/tests/relight.mjs build/W48a stern build/airmaps/J91 cpu standard 960 front back sky
node web/tests/relight.mjs build/W49b arch build/airmaps/J92 webgl light 704 front back detail sky
```

## W50 · 悬空的第二道桥拱

W48 显示三个问题。向左右移动，拱下的黑点连成弧线。石栏上方的房子粘着一段轮廓，右边的船桨旁也有细线。先试最大的双拱。用 J91 第 84 帧再渲染[一张不含桥的后景](../evidence/web/light/J91quay/)，1088 × 612，12 样，焦距比 0.8。其余光照和几何原样保留，原有带桥的宽幅只供桥石着色。对照时沿用 W49 全部相机和运动条件，在同一页面的两次载入中只换可见组设置和对应两层。

|[960 像素标准档软件](../evidence/web/W50a/relight.json)|[704 像素轻档 WebGL](../evidence/web/W50b/relight.json)|
|---|---|
|![软件分桥](../evidence/web/W50a/crops.png)|![WebGL 分桥](../evidence/web/W50b/crops.png)|

对照图的下排在左端与右端都只留一道拱，右上方虚浮的石栏边也消失。桥洞略有提亮，题字和砖缝仍在。船夫身边的短线在两档中都看得到，下一轮要分开检查水、墙与天空的来源。增加 81,782 字节或 28,294 字节的后景和一张离屏深度图，只在东廊载入。双档构建共 51 项，12,602,940 字节。SDK 构建与试验版的 JS 摘要相同。

```bash
web/tools/relight.sh build/behind-east J91quay
# W49 作为 dist，候选脚本为 W50，保留同一网格和前层。
GZ_COMPARE_BUNDLE=build/W50.js node web/tests/relight.mjs build/W50a stern build/glow91 cpu standard 960 back detail
GZ_COMPARE_BUNDLE=build/W50.js node web/tests/relight.mjs build/W50b stern build/glow91 webgl light 704 back detail
python3 web/tools/layer_review.py build/W50a evidence/web/W50a 415 159 343 255
python3 web/tools/layer_review.py build/W50b evidence/web/W50b 308 114 248 194
```

### Web 第十次五轮复盘 · W46–W50

保留固定机位复用的岸墙遮挡与着色。自动运动的速度未见一致改善。两镜新光照减少了柳梢亮边，不能消除投影溢出。回到原工程拍出桥后真实背景才解决了两侧的第二道拱。接下来先追踪橹杆外侧取样的深度，避免用模糊覆盖细节。

## W51 · 真实的橹与另一支虚影

W50 消去了桥拱，仍有船旁的斜线、远水的水平纹和斗笠后面少数暗点。优先看具有明确轮廓的斜线。临时把软件绘制的材料编号、深度吻合和取光路径写进不同颜色通道。右端 960 × 540 视口左上为零，点 (602,327)、(605,329)、(611,337) 都是水，主层和后层都能取样，实际使用了主层。船已经离开，贴近橹杆边的水却在双线性过滤时混入了颜色。软件绘制把水纳入已有的近物遮挡检查，后层与实际距离吻合才切换。在轻量 WebGL 另试补查上下左右各一个深度点。

|[东廊标准档软件](../evidence/web/W51a/compare.json)|[东廊轻档 WebGL](../evidence/web/W51b/compare.json)|
|---|---|
|![原图和候选，左中右三处](../evidence/web/W51a/crops.png)|![轻档](../evidence/web/W51b/crops.png)|

上排原版，下排修改。右移时软件图中橹杆外的斜线消失，杆与水接触处保留。复核[轻档过桥](../evidence/web/W51c/crops.png)和[标准茶席](../evidence/web/W51d/crops.png)，水的亮部仍连着，过桥远处还有几条横线。保留软件修改。WebGL 同一测试几乎没有变化，三个局部都没有单通道差达到 20 的像素，仍能看见远水横纹，放弃该修改，改查水面本身的采样位置。

```bash
# 用 W50 的 dist 对照。在已经编译工具链的云端重建 CPU 版本。
bash web/tools/compile-span.sh
GZ_COMPARE_BUNDLE=build/W51.js node web/tests/relight.mjs build/W51a stern . cpu standard 960
GZ_COMPARE_BUNDLE=build/W51.js node web/tests/relight.mjs build/W51c arch . cpu light 704
GZ_COMPARE_BUNDLE=build/W51.js node web/tests/relight.mjs build/W51d tea . cpu standard 960
```

W51 的实测构建还包含未保留的 WebGL 尝试。这一处对软件绘制没有作用。测试的实际脚本摘要和输入资源分别保存在每组 relight.json。

## W52 · 用一条水波检查半个像素

东廊轻档右移时，船夫背后出现几条水平深痕，斗笠左边还有投影斑点，水中的亮窗容易被压暗。优先解决水平纹。观察到船不动时纹就存在，随看水的角度增加，在远处更明显。遮挡测试拿当前连续坐标的预期深度去比离它最近的底图像素。在接近水平的视线里，半个像素就可以从近水走到远水，原有的 1.9% 阈值不够区分这种差距和前景。

在 WebGL 着色器里利用同一三角形的两条屏幕方向导数，解出投影深度在底图里的斜率。用这个斜率把期望值换算到采样像素的中心，主镜头与宽镜头各按自己的尺寸计算。仅影响水，遮挡判断阈值不变。旧版在上，当前版在下。

|[704 东廊轻档](../evidence/web/W52b/compare.json)|[960 过桥标准档](../evidence/web/W52cr/compare.json)|
|---|---|
|![东廊，横线变化](../evidence/web/W52b/crops.png)|![过桥，保留倒影](../evidence/web/W52cr/crops.png)|

前者的三条横线退去，船舷和末端的入水反光没被抹掉。后者的近水仍有暖窗倒影，远岸下方的细纹淡了。过桥第一轮和远端出片、六路本机渲染与网格提取同时运行，等待浏览器元素稳定超过 100 秒，未取到对照图。第二轮取消测试进程的降优先级，单次等待限额增至 180 秒，用同一版本、分辨率、时间和天气重试通过。以上为实图检验，未计作加载测试。

## W53 · 软件绘制看向同一处水

软件版过桥距船两侧还留三段短线，远水有黑点，近水亮窗细波已有层次。先试消短线。软件缓冲保存的是距离倒数。把主镜头和辅助镜头各自最近的像素中心反投到该水点所在的水平面，按对应深度做比较。近水真实波面并非严格水平，此处是半个像素内的近似。

|[轻档过桥](../evidence/web/W53c/compare.json)|[标准档东廊](../evidence/web/W53a/compare.json)|[标准档茶席](../evidence/web/W53d/compare.json)|
|---|---|---|
|![远水](../evidence/web/W53c/crops.png)|![船尾](../evidence/web/W53a/crops.png)|![窗影](../evidence/web/W53d/crops.png)|

过桥左端的机位最明显。贴着水面、水平伸出的黑线退去。岸边桩头和近处的柳梢反光仍在。东廊和茶席近水看不出明显改变。保留 W52 和 W53，下一项看船夫上方和竖直窗边。复用 W51 的三组软件绘制实图作为原版。测试先检查对应浏览器、GLB、视角、JS 文件、资源清单和三张源图，再取三张改版截图，记录上轮回执的摘要。

```bash
# 构建前后保留对应的 index.js 与 manifest.json，在项目根复核
GZ_COMPARE_BUNDLE=build/W52.js node web/tests/relight.mjs build/W52cr arch . webgl standard 960
GZ_PRIOR_RUN=build/W51c GZ_PRIOR_BUNDLE=build/W51.js GZ_PRIOR_ASSETS=build/W50.json \
  GZ_COMPARE_BUNDLE=build/W53.js node web/tests/relight.mjs build/W53c arch . cpu light 704
python3 web/tools/layer_review.py build/W53c evidence/web/W53c 175 206 202 119
```

### W54–W55 · 斜看廊柱和远窗

W53 分辨出了船与倒影。向右移后，近处木柱后还有一块竖直灰斑。其次是斗笠右侧一列黑点、柳枝边缘的亮点。先检查三张照片里都有的窗柱。下列每组左、中、右依次为三个位姿，上行是原输出，下行是改后。固定相机、时间、天气、模型与图像资源，改动仅在组件取光。

**W54**　原来软件渲染在主图与宽幅光照都没有投中这一点时，只去主图附近搜相近深度。恰好主图里这一片景物被遮住了。对有补层、离相机超过约 3.23 米的非水面，先去宽幅找上下和左右深度连续的同面样本。只在找到这样的样本时使用。在东廊 960 宽的[右窗](../evidence/web/W54e/crops.png)能看到柱后浅墙的灰块消退，靠下方柱根仍有零碎轮廓。[斗笠外](../evidence/web/W54a/crops.png)仍能找到几粒暗点。过桥用轻量档 704 宽，原本[斗笠下方的暗阶](../evidence/web/W54c/crops.png)略短了些。茶席标准档 960 宽，[壶柄后墙](../evidence/web/W54d/crops.png)几乎相同。

**W55**　WebGL 同样有窗后的灰面，轻量档尤其明显。要兼顾斗笠旁杂点和拱下柳丝。把同面搜索写成共用的 GLSL 函数，用各自的深度图、贴图尺寸和缩放级。东廊 704 宽[廊柱后的色差](../evidence/web/W55e/crops.png)收窄。[船夫右边](../evidence/web/W55b/crops.png)仍有一点黑色。过桥 960 宽[柳枝旁](../evidence/web/W55c/crops.png)少了几条伸到对岸的黑线，[拱左上](../evidence/web/W55f/crops.png)露出树后木窗的暗纹。相机位姿、档位与三角面数在每对读取中相同。两种渲染路径分别使用 W53 和 W52 的读回结果作基线，清单摘要与脚本、浏览器必须匹配。

|软件 · 东廊|WebGL · 东廊|WebGL · 过桥|
|---|---|---|
|![柱后](../evidence/web/W54e/crops.png)|![窗格](../evidence/web/W55e/crops.png)|![左上拱口](../evidence/web/W55f/crops.png)|

### 第十一次五轮复盘 · W51–W55

依次解决水面虚桨、远水横线和斜看窗边的灰斑。第一项靠分开遮挡关系，第二项用真实水面所在平面推算纹素中心深度，第三项从另一个视角取样。保留 W55。仍可见斜看时的少数窗边黑点和植物断线。仅检索同一深度不足以判断相邻细线的前后，接下来检查前层覆盖范围、对比整帧成本。六个镜头的光照与几何文件没有因这两次改动增加。

```bash
bash web/tools/compile-span.sh
npm --prefix web run build
# 从保存的上一版程序，与新构建分别打开同一组姿态。
GZ_COMPARE_BUNDLE=web/dist/index.js node web/tests/relight.mjs build/window-check stern . cpu standard 960
python3 web/tools/layer_review.py build/window-check build/window-check-review 798 143 160 209
```

如用当前版本作基线，上面的命令是同版一致性检查。复现前后差别时，先从 W53 的 `e4942fe` 构建旧版 dist，再以当前版本的 JS 作为 GZ_COMPARE_BUNDLE。原始对照有各次脚本的 SHA-256。

**W55 回归**　重新编译零外部导入的 WebAssembly，组件入口 714,853 字节，TypeScript 5.9.3 Bundler 与 NodeNext 两种接入均通过。测试构建与画面对照中引用的 W55 脚本摘要一致。Chromium 156 在本机环回完成[九组浏览器回归](../evidence/web/contract/browser09/viewer.json)，包括[模拟触摸](../evidence/web/contract/browser09/touch.json)、[跨源](../evidence/web/contract/browser09/foreign.json)、[切换](../evidence/web/contract/browser09/switch.json)与[销毁](../evidence/web/contract/browser09/release.json)。此处验证交互与状态，不作帧率结论。

## 舟子背后的黑线 · W56–W60

W55 的轻量档往画面右边移，斗笠下方会露出短黑线，跟着镜头在水巷深处滑动。另有廊柱旁细竖线、柳叶边缘不连贯。先查最影响空间判断的黑线。对照时使用 W50 的同一份资产清单。固定相机和时刻，在 Chromium 的实际画布取像。

**W56**　软件渲染的远墙也靠近船体形成的深度边。主层视线被挡时，从去船后的图上查找同深度的邻点。标准档[船夫与远墙](../evidence/web/W56a/crops.png)少了几粒残影，轻量档仍有。在下一版加入独立天光图存在的限制，避免影响雪景。两次[主图](../evidence/web/W56a/relight.json)与[限制范围后](../evidence/web/W56a/guard.json)三张候选图完全相同。

**W57**　WebGL 在已有的对角线上加测中心与横竖深度。轻量档黑线还在，柳梢附近的天空有额外的缺口，左边木柱上的窄线变淡。[放弃这版](../evidence/web/W57b/crops.png)，保留[试验差异](../evidence/web/W57b/quick.patch)。加大搜索范围连续两次收益有限，改查色值本身。

**W58**　深度图上是雾中远墙，彩色图里却有船与人物的暗边。两张图的分辨率和滤波方式不同。依据水巷原有雾参数，过暗的岸墙改取无船、无桥的留底。只在标有桥独立层的江南镜头启用。[右移极限](../evidence/web/W58b/crops.png)的黑线明显缩短，但边缘的切换有点突兀。

**W59**　改为按距离和线性亮度双重渐变。两套 WebGL 着色器都复核，[双层混合](../evidence/web/W59b/crops.png)在斗笠右侧保留较弱的檐边。检查[桥洞标准档](../evidence/web/W59c/crops.png)与[软件轻量档](../evidence/web/W59d/crops.png)，未见整段远廊或柳丝被替换。左边悬在灰墙上的细柱仍有锯齿。

**W60**　单看三个位置会漏掉行进时重复的点。固定第 0 秒和 704 × 396 画布，横向参数从 0.70 走到 1.00，每次加 0.025，纵向 −0.81，推拉 −0.86。每次读 168 × 154 像素的桥下原图，另退回首点比对完整片区 SHA-256。WebGL 与软件的旧图分别重绘。下表按左上角 (436, 213) 的 16 × 18 雾中区域统计亮度低于 107 的像素累计数。这个窗口覆盖了本次行程里残影出现的位置，旁边 (454, 213) 同尺寸作参照。统计只定位差异。仍要看图确认有无误擦真实构件。

|程序|原版 → 测试版|出现暗点的姿态|整段原像素|
|---|---|---|---|
|[WebGL W55 → W59](../evidence/web/bank/W60glass/edge.json)|86 → 9|13 → 6|[双行并排](../evidence/web/bank/W60glass/bank.png)|
|[软件 W55 → W59](../evidence/web/bank/W60canvas/edge.json)|85 → 68|13 → 13|[双行并排](../evidence/web/bank/W60canvas/bank.png)|
|[软件 W55 → W60](../evidence/web/bank/W60cloth/edge.json)|85 → 2|13 → 2|[双行并排](../evidence/web/bank/W60cloth/bank.png)|

这次把透雾下限也移到软件路径。用显示色域近似计算，只有在另一层有对应深度时才混合它的颜色。上下两排依次是原图与候选。[东廊 960 宽三位置](../evidence/web/W60a/compare.json)与 W57 相同，[过桥 704 宽](../evidence/web/W60d/crops.png)左边的水阁轮廓仍然保留。

### 第十二次五轮复盘 · W56–W60

沿用 W59 的 WebGL 与 W60 的软件着色。水平移动时船后那条竖线已大幅减轻。个别姿态仍有黑点，最暗处仍能到亮度 26，不能宣称消除。下一步查前层漏光进入邻点搜索的路径，复核亮窗与柳条，按同一资产作软件与 WebGL 的比较。试验用的 W55 程序可从 289d20a 的 web 源码构建。

```bash
# 先保留前一版 web/dist 作为基线，候选脚本由当前源码输出
node web/tests/bank.mjs build/right-arc build/candidate.js cpu
scripts/cloud.sh web/tools/bank_review.py build/right-arc build/right-arc-review
```

**W60 回归**　TypeScript 5.9.3 的两套解析方式通过。新入口 717,016 字节，构建与桥下回放程序的 SHA-256 一致，资产清单保持 W55 的摘要。[Chromium 156 的九组回归](../evidence/web/contract/browser10/viewer.json)全部通过。复查[十次进入场景后的释放](../evidence/web/contract/browser10/release.json)。接下来将 [J133、J134 的肩袖修正](motion-river.md#衣袖与原声同步)带入几何、无船底图和主图，旧项目分组保留，分开输出候选以便比较。

## 小于两个采样点的远岸 · W61–W63

沿用 W60 的钟、焦段、两种采样档位。东廊以 704 × 396 的轻量档向右平移 13 次，第 14 次回到首帧。各自回到起点的画面逐字节相同。下方原片上排为 W60，下排为此轮结果。

**W61**　仍有远处零星黑点，栏杆背后可能取错色，过桥前的垂柳有误擦风险。先查第一处。遇到近处遮挡且底图看不到目标时，仍有一次机会回到原图。把雾中物体可见的亮度范围也用于这条路径。[WebGL 小窗 13 帧](../evidence/web/bank/W61/bank.png)可见船后几粒黑点消失。[同一个 16 × 18 方框](../evidence/web/bank/W61/edge.json)低于 107 的像素合计 9 → 0。[过桥的三个标准档机位](../evidence/web/W61c/compare.json)整帧相同，保留。

**W62**　软件路径同一段还剩两粒暗点，沿柳梢有细黑线，石桥上小孔在斜角也容易粘住。试着把雾色判断扩大到主图之外的取样。[对照](../evidence/web/bank/W62/bank.png)未见改善。两个位置仍为 (437,224)、(439,224)，都是 RGB (82,62,46)。退回 W60 的软件路径。调试时另编译一次，临时用 RGB 三路分别读出材质类、整米深度、有效取样位。上述两处都读出 0、62、8，表明主图、底图和底图邻近搜索都未直接取到颜色，进入了对近处颜色敏感的主图搜索。此调试输出不参与上面的画面比较。

**W63**　远墙的细竖线处不足两个纹素宽，常规底图邻近搜索要求纹素两侧都支持同一深度，落空后会拉到廊柱的棕色。还需保护亮窗与屋顶剪影。遇到常规搜索落空的远处静态建筑，在底图 5 × 5 内按逆深度 1.5% 的偏差寻找至少两个样本，才可使用平均色。选样时没有按画面坐标写特例。[同窗复查](../evidence/web/bank/W63/edge.json)暗点合计 2 → 0。原先近黑的位置变成浅青，左边仍能看见雾里微暗的细线，不扩大清除范围。[过桥](../evidence/web/W63d/crops.png)远阁有零星像素变化，窗条还在。[东廊](../evidence/web/W63a/crops.png)看桥顶栏杆后方，细暗边变短，栏洞依然通透。仅对这 13 个姿态的指定小窗报告暗点数量。

![软件路径合片](../evidence/web/bank/W63/bank.png)

**W63 回归**　[Chromium 156.0.8078.79](../evidence/web/contract/browser11/viewer.json) 的九组检查均通过。构建入口 718,102 字节，与 W63 对照测试使用的入口逐字节相同。51 项资产共 12,602,940 字节，清单仍为 W50 的摘要。两套 TypeScript 导入及[十次初始化和释放](../evidence/web/contract/browser11/release.json)通过。此轮用原两条江南 GLB，在改换蓑衣之后另测。

## 衣袖与岸石 · W64–W65

**W64**　原片中青色袖口露在草披外，篷布压住肩头，斜看时桥后还有碎边。先对照[船夫修正](motion-river.md#衣袖与原声同步)。换 J133 的主光图和同镜头 GLB，保持其余光图、环境和手动机位不变。网格经过重新挑选，实际绘制的三角形数单独记录，校验时对照两个 GLB 中的相机矩阵、焦距和帧号，同时检查两边画布、档位、天气、动画时间和浏览器错误。

| 软件 1216 × 684，标准 | WebGL 704 × 396，轻量 |
|---|---|
| ![草披贴住手臂](../evidence/web/W64a/crops.png) | ![同一处轻量版](../evidence/web/W64b/crops.png) |

每格从左到右是左、中、右三种机位。上面 J91，下面 J133。船夫肩头原先的一块青色消失，抬桨处还能看清手臂和木柄。侧面运动时，右下角台阶旁一片灰色忽然变化。折回去看[原比例截取](../evidence/web/W64quay/crops.png)，左机位右上沿露出灰斑，右机位挡在柱根和石岸之间的一道灰边仍会出现。保留服装修正，继续查岸边。

**W65**　左边的台阶边缘似乎被削斜，灰斑突然变大，水线附近有棕绿碎点。先排除简化影响。在 W64 的 J133 轻量版上，仅将 quay 组的目标改为 10,000，保留全部 9,044 个候选三角形。GLB 从 404,440 增到 426,036 字节。原机位、第一层光图、播放器和视图都没换，[前后两轮共用的基准图也逐字节相同](../evidence/web/W65/compare.json)。左右两面的灰色有缩小，却没有消失。增加 21,596 字节的试验版不进入展示包。

![上排 W64，下排 W65。柱根旁的灰斑没有消失](../evidence/web/W65/crops.png)

### 第十三次五轮复盘 · W61–W65

远处原先的暗线与近处失色有不同成因。留 W61、W63 的远景处理和 W64 的服装，撤回 W62、W65。用 [J133 的几何射线复查](../evidence/web/W64quay/rays.json)近处灰斑。先找每个观察点沿斜视方向碰到的 GLB 表面。再从主相机向该处发射射线，逐一检查未简化岸线上的原始三角形。取每个物件最先撞到的位置，距离为视点到目标点的倍数。这里仅检查 01 岸线组。右视图五条光路在走完 43%–57% 时穿到系舟桩与墩，左视图两条约 71% 处碰到青石条和望砖，另有两条直看上沿的对照。接下来给遮挡物独立分组，宽角图中只改变相机可见性，保留这些构件的影子。

复查原始分组可使用 ed59161 的导出代码，取 W64 在两个受控机位的像素中心。运行[双层检查](../web/tools/coping_test.py)时传入原导出的目录和新报告路径。原轻量模型的 SHA-256 与 [W64b](../evidence/web/W64b/relight.json) 的候选模型相同。引入新分组后会另出记录。

## 柱根、蓑衣和桥后远瓦 · W66 起

**W66 · 分出岸石上沿**　W65 右侧还有灰带，左边柱脚漏出水色，几何开销变大。先按原始射线区分挡在前面的青石条、桩和墩。在 J133 的 01 岸石组，把东三号的这两组网格分到 coping。它们保留在前景投影，在宽镜头的深度与照明中都一并移开。[新网格对照](../evidence/web/W66g/compare.json)先沿用旧的背景照明，单看组别和对应深度改变对画面的影响。轻量版从 404,440 到 411,624 字节。

![上排 W64，下排分组后。第二排是过渡测试，尚未更换宽角光图](../evidence/web/W66g/crops.png)

原来挡住青砖的灰块缩回台阶下面，右边能辨别石台边缘了。上沿仍然漏出亮灰，部分堤脚发绿。这里的旧宽角照明仍含桩与墩，用于隔离变量，不能作为最终选图。

**W67 · 从桥洞里回看衣袖**　桥前的青色袖口、斗笠和篷顶相接处的暗线、桥后屋脊附近的亮点。先换 J134 的主光图和几何，依旧保留原来的宽镜头。下排披肩连续，深色衣领还在，木篷反光和斗笠边线未被提亮。轻量版左栏的远处屋面仍有几个白点。

| 1216 宽，软件绘制 | 704 宽，WebGL |
|---|---|
| ![过拱衣袖](../evidence/web/W67a/crops.png) | ![过拱轻量版](../evidence/web/W67b/crops.png) |

**W68 · 保住被瓦片遮住的屋面**　左视图桥后有亮点，中间也露出白粒，右视图的上沿跟着视角变化。先追查左机位五个亮点和附近五个正常点。用同一个解码后的 GLB 从屏幕发出射线，再与未简化的 03 水阁三角面比较。[旧轻量版](../evidence/web/W68roof/rowgeo.json)的五个亮点直接命中远山。原始三维中，射线在全程 35–37% 处已经先碰到东十号房的青瓦。旁边的五条对照没有穿屋。

如果只按原模型像素覆盖量选择构件，瓦片已经盖住望板，被盖住的结构会在简化瓦面前被剔除。把东十号的屋面实体和山墙单独保留为一组，保留原三角面，宽角光图沿用房屋的方式。[同屏幕位置重算](../evidence/web/W68roof/shoregeo.json)，五个亮点和中间另两个位置都命中新保留的表面。再从这七个实物坐标反投影，在两端和中间共 13 个位置各走一次。对[两份模型](../evidence/web/W68roof/track.json)的 91 次射线，原先 72 次越过屋面 5 厘米以上直达远山，新版都打到水阁。只检查这几个已发现问题的位置，不能外推成全部视角的合格率。

| WebGL 轻量，W67 和 W68 | 软件标准，W67 和 W68 |
|---|---|
| ![瓦面左侧几粒透亮点消失](../evidence/web/W68b/crops.png) | ![标准版同一处](../evidence/web/W68a/crops.png) |

两排保持相同光图。按原尺寸回看，上排可见的白粒在下排消失，窗格和屋脊的明暗还在。轻量 GLB 从 345,900 变成 348,056 字节，标准版从 941,488 到 943,916。标准版几乎看不出变化，保留同一份遮挡关系。可用下列入口核查新旧 GLB。旧版按 ed59161 的导出策略生成，新版保留屋面，两个目录都来自 J134。

```bash
scripts/cloud.sh web/tools/coping_test.py build/rowgeo/J134 build/old-rays.json
scripts/cloud.sh web/tools/coping_test.py build/shoregeo/J134 build/new-rays.json
node web/tests/coping.mjs build/shoregeo/J134/light.glb build/rowgeo/J134/light.glb >build/track-recheck.json
```

**W69 · 岸阶后面有什么**　右侧斜视时青石下有灰带，栈道下有一块水绿，柱脚左侧仍有割裂。重烘宽角照明和桥层，在这两层都移开东三号的桩墩和岸石上沿。保持光路里的反射与阴影。同机位回看，右侧长缝有了暗绿色水草和石壁，台面上沿却仍有灰三角。左侧几道灰线更显眼。轻量图只换了照明，标准图对比包括 W66 的分组调整。

| 软件标准，W64 至 W69 | WebGL 轻量，W66 至 W69 |
|---|---|
| ![上排的灰带和水色换回了石壁](../evidence/web/W69a/crops.png) | ![右列缝内显出草丛](../evidence/web/W69b/crops.png) |

**W70 · 把青石放回桥所在的光照层**　上沿灰三角、左侧灰线和被灯染黄的柱边仍可见。先解上沿。[回查](../evidence/web/W69b/obstructions.json)横坐标 638、纵坐标 268。点在青石上，从正镜回望的光路被悬廊挡住。把桥和青石共同写入已有的附加深度层，烘焙时相应只让这两组重现。水岸背景仍能看穿它们。在软件和 WebGL 两条绘图路径复用原有深度缓冲，未增加贴图张数。与 W69 同一组网格和机位，附加光图标准版增加 1,032 字节，轻量版增加 324 字节。

| 软件标准，W69 至 W70 | WebGL 轻量，W69 至 W70 |
|---|---|
| ![右列青石上沿的灰三角缩小](../evidence/web/W70a/crops.png) | ![最右列上沿的石板连贯起来](../evidence/web/W70b/crops.png) |

### 第十四次五轮复盘 · W66–W70

保留岸石分组、蓑衣、桥后屋面和 W69 的背景，附加光照用 W70。[左侧没有被解决的地方](../evidence/web/W70b/obstructions.json)包括四条先遇到别的石墩再遇到选中石墩的射线。这是同组构件之间的遮挡。主光图与宽角图共用一个光心，继续在同机位渲染无法看到背面。下一轮改用网页实际偏移量渲染两个侧向参照。楼梯旁的漏色另查，不把桥与东岸以外的画面判作已解决。

## 光心以外的东廊 · W71–W75

取网页东廊左、右两个边界。将 GLB 镜头的本地偏移量逆转回 Blender 坐标，保持焦距，以第 84 帧的对焦点为视线终点。用原始 J133 工程在 1216×684 各渲两块直出，上部 256×304，下部 256×380。12 样、3 次反弹，关掉独立的雨粒、运动模糊和景深，方便辨别实物。两块分开去噪，交界处的纹理不能用于判断相邻帧跳变。按完整画幅位置做 R02，再与网页软件版的相同区域比。网页保留程序雨、缩减后的模型和动态水面。参考切片不是绝对逐像素答案。

| 左端 | 右端 |
|---|---|
| ![左端的灯、木梁、石墩与水线](../evidence/web/W75limit/left.png) | ![右端的椽下、槛窗和柱边](../evidence/web/W75limit/right.png) |

每张从左至右是 Cycles 参考、W70 和 W75。[两端图像、相机及差异记录](../evidence/web/W75limit/check.json)。全程固定同一份 W63 浏览器基准，比较的两轮必须先有逐字节相同的原基准画面。下面局部对照上排为上版、下排为当轮，三列从左到右依次是左端、中位和右端。

**W71 · 陷在水里的石墩**　W70 再左移，水线附近出现灰条，铜箍有斜向亮线，右侧后排柱子也偏灰。先把最明显的几根灰条与离线图案对照。低处石墩躲在另一座墩后。两次投影全都够不到的地方原本直接显示材质底色。只给驳岸石的两个材质保留湿暗的间接光，压顶、边棱和廊柱不改。左侧连续灰条消失，最暗的地方仍有锯齿。右侧画面没有变化。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![石墩侧面](../evidence/web/W71a/crops.png) | ![低档石墩](../evidence/web/W71b/crops.png) |

**W72 · 区分铜、黑漆和杉木**　铜箍的亮点呈扇形，白麻压顶侧面发灰，下方门槛也混在一起。先找颜色来源。在原始模型上用相同的光线求第一个三角面，去掉材质交界的一圈像素。[分材质实测](../evidence/web/W72lookup/materials.json)与[简化模型的取样位置](../evidence/web/W72lookup/rays.json)。左侧黑漆的显示中位值为 7、7、7，铜为 58、30、4。将暗部的参考色值近似转为顶点颜色，保留主要投影。门槛灰色略减，亮点几乎没动。可见这一处不适合继续调底色。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![仍有斜线](../evidence/web/W72a/crops.png) | ![铜箍两侧的亮点](../evidence/web/W72b/crops.png) |

**W73 · 斜线来自邻域采样**　柱上出现向斜上和斜下重复的铜线，窄脚柱变亮，画面上端的檐木细节也不稳。优先验证铜线。用同一份网格，在悬廊组没有正视光照时禁止借用附近等深像素。斜向亮点消失，真正的铜箍仍然连贯。但失去样本的上部木梁变成整片平色。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![保留真正的铜箍](../evidence/web/W73a/crops.png) | ![柱脚的铜色变干净](../evidence/web/W73b/crops.png) |

**W74 · 把靠近铜箍的部分隔开**　头顶的椽子变成大片平色，灯后杉木变暗，远柱边缘仍有棱。先验证能否恢复上部的木梁。保留离地 1.85 米以下的局部保护，以上恢复原来的相邻表面取色。中轴投影里细梁重新有明暗，左侧梁端仍有白色断点。另渲染上部左右两个相同机位，[左上](../evidence/web/light/J133-upper-left/radiance.png)灯架上方那段白色也在原构件上，不能全当成错误抹掉。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![远端梁下恢复暗部层次](../evidence/web/W74a/crops.png) | ![斜看的灯与梁](../evidence/web/W74b/crops.png) |

**W75 · 取每根梁自己的间接光**　上部梁端残留破碎，靠近灯笼和深处的梁使用同样的棕色，近柱中段有条水平的接线。先用离线切片判断梁与梁之间的差异。用原始工程三角面的连通性给构件编号，同时保留原材质。分别把左右两幅上部和下部裁切投回模型。去掉边界和少于 18 个内部像素的组合。在[45 组材料与构件](../evidence/web/W75lookup/indirect.json)中，各自取显示色的分量中位数。用于投影未能照到的地方，写入已有的 GLB 顶点颜色。两档模型和播放器都不用另取一张图。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![灯后和深处的杉木分开](../evidence/web/W75a/crops.png) | ![避免右侧檐下出现一块浅棕](../evidence/web/W75b/crops.png) |

### 第十五次五轮复盘 · W71–W75

选择湿暗的柱墩、铜箍附近限制取色、按构件的间接光。看上面的等大三联图，右边的椽下平片变暗，左边灰条与铜箍的放射状亮线消失，近柱中段却能看见一条横线，远灯有浅灰碎点。W74 到 W75 左下区域和参考的 RGB 平均绝对差从 4.39 到 4.50，左上从 9.60 到 8.87，右上从 5.68 到 5.09。四块图用于选色，数值是对参照的拟合，不能当作独立验收。下一轮先修掉限制取色造成的横线，再核实远灯。对比图的终点与下一轮的起点相同，不重算已验收的静态光照。

可按以下顺序重建两幅离线参照与颜色索引。若已有原图，跳过两个渲染调用，直接使用仓库中的四块原图。下例的网格目录来自 J133 的完整导出，先编译带三角面编号的可见性模块。

```bash
g++ -std=c++17 -O3 -fPIC -shared -Wall -Wextra -o build/visibility.so web/tools/visibility.cpp
for side in left right; do
  scripts/cloud.sh web/tools/light_pass.py J133 build/side/J133-$side --layer full --width 1216 --scale 1 --samples 12 --gallery-edge "$side"
  scripts/cloud.sh web/tools/light_pass.py J133 build/side/J133-upper-$side --layer full --width 1216 --scale 1 --samples 12 --gallery-edge "$side" --lintel
done
scripts/cloud.sh web/tools/pier_lookup.py build/meshes/J133 build/indirect.json
cmp evidence/web/W75lookup/indirect.json build/indirect.json
```

默认从 `evidence/web/light` 读取。若复算四幅图，在取样命令后加 `--plates build/side`。若运行平台改变渲染的像素，独立保留该次试算。等大比对由 [oblique_review.py](../web/tools/oblique_review.py)读取按先后排列的真实浏览器试验目录，每一份按 `relight.json` 回查截图 SHA-256，再和同姿态 Cycles 裁切对齐。

## 东廊窗下的一盏远灯 · W76–W80

**W76 · 柱身中段的明暗接缝**　W75 木柱上有水平接缝，后面的一盏远灯呈灰片，竹丝轮廓还有断点。先消除 W74 的硬分界。原先相邻取色在 1.85 米处直接切换。现在离地 1.61 至 2.32 米之间按三次曲线过渡。两种渲染器都只对受遮挡的东廊构件处理。主光图中可见的木纹保留，柱根不再借用铜箍高光，左视图的直线松开。柱身仍没有离线反光的丰富层次。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![左侧柱中段](../evidence/web/W76a/crops.png) | ![轻量版同处](../evidence/web/W76b/crops.png) |

**W77 · 褶纸在逆光下的颜色**　两端各露出半盏灰灯，压暗了的竹丝断续可见，左边柱后还漏几粒白。优先追灯。[十条射线](../evidence/web/W77lamp/rays.json)都命中灯组，从主镜回看都会先碰到廊柱。在原模型里，东四号挑灯的灯衣分蜜黄和浅杏两种，自动提取发光强度时两者的底色都溢到白。取左右 Cycles 参照里灯心处的颜色，将两种灯衣按线性值分别写入该灯的顶点，读取时保留自发光。两个侧面重现杏色。亮面上仍有稀疏的暗点。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![远灯灰色转暖](../evidence/web/W77a/crops.png) | ![灯笼在两端各露一半](../evidence/web/W77b/crops.png) |

**W78 · 远处竹圈的取舍**　轻量版灯上有深色点，标准版可见断线，抬亮纸面后它们的反差反而加重。横圈截面厚约 2.2 毫米，距离约 15 米，1216 宽时投影不到 0.2 像素。将东四号竹圈和篾条的效果保留在对照中采得的纸色里，远灯支架、灯座、穗、独立纸面不动。先在减面前分离。亮面更顺，但共享简化预算使近处红灯原有顶点的取舍也跟着变。1216 宽右端近灯区域有 33 个像素任一通道变化超过 12，704 宽有 25 个。这些变化很小，仍值得避免。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![暗线消失](../evidence/web/W78a/crops.png) | ![轻量版右端的小灯](../evidence/web/W78b/crops.png) |

**W79 · 先保留既有简化结果**　其他灯受牵连，轻量档甚至变大，中间机位仍有无关差异。改成先给原顶点打标，在网格简化完成后单独处理东四号挑灯。若一个三角形里有混合标记，导出会中断。标准版从已简化的结果中省掉 1,149 面，轻量版省 85 面。纸面保持完整，转角处仍可看到暖灯。压缩后 1,098,704 与 411,324 字节。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![对照近处红灯](../evidence/web/W79a/crops.png) | ![轻量版的近灯](../evidence/web/W79b/crops.png) |

再将 W79 与改灯前的 W76 每个像素直接比。在[软件标准版](../evidence/web/W79a/lamp.json)，左、中、右分别改变 200、0、245 个像素。[WebGL 轻量版](../evidence/web/W79b/lamp.json)分别改变 67、0、76 个。变化全部在远灯小框内。包括近灯、船、柳、水面在内的框外图像逐字节一致。可用 [lamp_review.py](../web/tools/lamp_review.py) 加两个试验目录和一个新回执路径复查。

**W80 · 过桥视角的两层光照**　W68 已保住屋面，但背景和桥层仍沿用 J92，柳后透出的天色不易判断，左端栏柱投影也需要复查。按 J134 重烘同一机位的桥和背景，天空与原件相同。保留 W68 的网格和新蓑衣的前景，加入这两层，再用当前组件绘制。下面按枝叶覆盖的边界对照。软件标准版三个机位单通道最大差值分别为 10、10、8，原尺寸看几乎没有明显优劣。采用来源、相机和遮挡组都可直接核对的 J134 版本。远处柳叶仍有细小锯齿。

| 软件标准 | WebGL 轻量 |
|---|---|
| ![枝梢后的望柱和天际](../evidence/web/W80a/crops.png) | ![低档同位置](../evidence/web/W80b/crops.png) |

### 第十六次五轮复盘 · W76–W80

保留过渡、东四号灯的纸色和减面后处理，撤回 W78 的提前裁减。过桥选用 W80。两侧极限位置仍能看见间接光比 Cycles 简单，远景的细枝与栏杆偶有锯齿。限制机位范围，保留独立离线版。后续先核对六机位整套输出、接入包和实测，把资源留给运动中的穿插与明暗稳定性。

### 六机位独立接入包

本版东廊、过桥的模型和投影分别取自 J133、J134。[浏览器检查](../evidence/web/contract/browser12/)覆盖九组测试，包含触摸操作、跨源宿主页、丢失资源后的回退、反复挂载与释放。把[组件包](../showcase/web/)解到全新目录，以子路径提供服务，Chromium 156 在 JavaScript 与 iframe 两个入口中合计切遍六镜头。请求均来自解压目录。[回读](../evidence/web/portable/readback.json)中没有外链请求和页面异常。重复打包所得 ZIP 相同。完整的 51 项三维资源共 12,618,794 字节，接入包还含程序、文档和示例。整包大小不能用作首屏加载量。

## 正式双景六镜的连续读回

[桌面三次](../evidence/web/switch/release/desktop-summary.json)和[触屏模拟三次](../evidence/web/switch/release/touch-summary.json)，分别用独立的 Chromium 156 上下文。HTTP 环回，云机给进程的 CPU 配额等效四核。没有同时进行本机离线渲染、剪辑或其他浏览器测试。两档都由组件自动选中轻量资产及 CPU WebAssembly 光栅器。桌面视口 1120 × 860，画布 896 × 504。触屏模拟视口 390 × 844，像素比 2，画布 560 × 315。每行分别取三次中位数，最后两行是回访。每次从每一帧读回中心像素，检查相机、时间、帧号都在走。下表列出 24 个连续呈现间隔的平均速度及第 95 百分位间隔。

|镜头|场景传输 B|桌面首帧 ms|桌面 fps|桌面 P95 ms|触屏首帧 ms|触屏 fps|触屏 P95 ms|
|---|---:|---:|---:|---:|---:|---:|---:|
|万重宫阙|1,056,854|723.4|20.25|64.7|775.2|44.07|23.4|
|风雪长廊|855,052|193.0|18.92|61.3|161.7|40.62|25.8|
|檐下灯|630,810|242.3|13.61|88.0|201.3|32.41|37.8|
|隔水问茶|391,644|198.7|18.39|74.5|120.3|41.94|24.8|
|桨声过拱|691,750|182.6|16.98|63.3|146.0|38.21|27.4|
|东廊听雨|770,590|218.6|17.66|58.2|152.6|36.76|27.9|
|回访中轴|0|184.3|20.55|53.1|149.3|43.03|24.5|
|回访东廊|0|180.6|17.34|70.1|138.0|36.92|30.1|

起始计时点在宿主页面已打开、导入组件前，后七次从调用切镜开始，到读回第一幅有效三维画面。首镜模型、贴图与动画数据为 731,724 字节，含海报为 1,055,354 字节。浏览器报出的场景传输计入 HTTP 开销。首访含脚本的总传输 1,782,109 字节。回访两镜的新增场景传输均为 0，模型解码、绘制和切镜仍有成本。帧率是短时连续结果，P95 与取样方法一同给出，未测试长期发热、真实手机、独立显卡或公网下载。

檐下灯在两档都是最慢的视角，朱柱、窗格和檐下阴影近而密，单纯看传输量无法判断绘制负担。触屏模拟使用较小画布，结果不能用来推断手机快于桌面。演示时建议先播放成片，需要解释相机视差、天气或构件时再交互。

### 强制图形路径

关闭自动选择，再用同样的桌面视口单跑一次 WebGL 2 轻量档，底层驱动为 SwiftShader。 [完整记录](../evidence/web/switch/release/webgl-summary.json)中，首镜 2,656.3 毫秒，首次六镜 0.216 至 0.757 帧每秒。最慢的檐下灯首次显示 5,371.1 毫秒。这里受限于图形 API 的软件实现，保留为可用性反例。自动模式会为该环境选用专门的光栅器。独立 GPU 的性能不能由这组数值推知。

~~~bash
web/tools/measure_release.sh build/measure-new
python3 web/tools/visit_report.py desktop build/read-desktop.json evidence/web/switch/release/desktop{,2,3}.json
cmp build/read-desktop.json evidence/web/switch/release/desktop-summary.json
~~~

[测试入口](../web/tests/switch.mjs)从构建目录加载。每次先核对代码、样式、资产清单，测完六次首访、两次回访，最后销毁并检查没有遗留元素。复算[桌面](../evidence/web/switch/release/desktop.json)和[模拟触屏](../evidence/web/switch/release/touch.json)时用当前构建摘要与三份不同时间的日志，详见[统计脚本](../web/tools/visit_report.py)。独立可转动构件采用[另一组测量](parts.md)。
