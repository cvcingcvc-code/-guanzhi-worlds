# 一间殿与一叶舟 · 三维拆装

双景六条网页镜头以[窄幅移动](realtime.md)保留离线光影。要从背后看斗栱，或把油篾掀起来看弯弓，可以转动这两套独立构件。这里直接重开[明间](snapshots/Mingjian.json)和[乌篷船](snapshots/Skiff.json)的两条分解动画，保留八层、七层各自的真实几何、法线与位移。两份 GLB 没有投影贴图。它们用于讲解原作的分组和外形，未绘制全套隐蔽榫卯，不能据此施工。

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
cmp build/parts-asset/bay.glb web/parts/assets/bay.glb
cmp build/parts-asset/boat.glb web/parts/assets/boat.glb
GZ_RAW=build/parts-source node web/tests/parts-look.mjs build/parts-asset build/parts-views
~~~
