# 《千年敦煌 · 一梦飞天》三维展页

A7 于 2026-12-28 在 Codex Cloud 从分支起点 `e3d4134` 接手。展页、模型导出和验收脚本都在 [web/dunhuang](../../web/dunhuang/)。旧双景的入口、模型、锁文件和构建脚本保持原样。此处记录技术试验与亲见画面。作品是否通过独立验收、用户验收由总表另记。

## 画中与画外

08:37 UTC 按用户补充的方向，把壁画中的山水、楼阁、人物与乐舞置于体验中心。含有画中工程的包直接从满幅池台开卷，沿实景摄影机进入，见[画中使用说明](../../web/dunhuang/MURAL_USAGE.md)。旧页留作“画外”。此前的 W01 至 W12 都是转向前的试验，记录保留作技术对照。画中工程尚未入选时，构建脚本继续生成可运行的画外页。

### 画外操作

从下方缩略图选择镜头。加载时先显示同一场景的静帧，收到 GLB 后切换到实时画布。画面支持拖动环顾、滚轮或双指推拉。自动运镜需要手动开启。在键盘上用 Tab 进入画面，方向键环顾，加减键调整远近，Home 复位，空格启停运镜。

切到木构拆解，可绕到屋后、檐底和上方。拖动拆分滑杆或按“拆开”，格扇与额枋从两侧让开，石台和屋面沿高度分离。按层名可单独查看，再按一次看整体。这个开间展示部件相对位置。拆解路径为了让人看清各件，不能据此推断古建筑施工顺序。

画面是选定一帧的真实三维几何。浏览器重算投影、遮挡与部分受光，运镜范围为原机位附近。人物、商旅、风沙和地表都不在此处连续播放。离线布光、体积光、景深及间接反弹不能由即时照明完全复现。贴图或模型加载失败时保持静帧，可重试。未支持 WebGL 2 的浏览器只能看静帧。

## 云端复验

从仓库根目录运行。使用原 [npm 锁](../../web/package-lock.json)、Node.js 24.22.3 和系统 Chromium 156.0.8078.79。测试驱动为 Playwright 1.62.1，Chromium 无头模式，WebGL 2 经 ANGLE SwiftShader 在 CPU 上执行。云端配额约四核与 16 GiB 内存。窄屏来自浏览器模拟，没有在实体手机、Safari、Firefox 或硬件显卡上验证。

```sh
bash scripts/setup-web.sh
export PYTHON=/workspace/dh-env/bin/python
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
bash web/dunhuang/metres.sh build/dunhuang/web/metres-check
```

`metres.sh` 会生成两个小型 Blender 工程，保存、重开、输出原机位 PNG，导出和压缩 GLB，接着在临时回环端口核对画面。使用 Blender 4.5.17 LTS、三维米制、480 × 270、Cycles CPU 两线程、每像素两样、一次反弹。工作路径须选新目录。若已备有匹配的依赖和验证结果，可直接构建展页。

```sh
bash web/dunhuang/verify.sh build/dunhuang/web/readback-check web/dunhuang/assets
```

第二个参数指向一组带来源记录的展页资源。复验先跑独立的 TypeScript 检查，再用 esbuild 产生站点，打两份可复现 ZIP 并比较每一字节。解压后校验文件清单与 SHA-256，浏览器在 `/dunhuang/` 子路径测试。输出中的 `dunhuang.zip` 自带[使用指南](../../web/dunhuang/USAGE.md)。页面不访问外部服务。浏览器须通过 HTTP 在获准环境加载，不能依赖 `file://` 跨文件读取。

运行库为 Three.js 0.187.0 和 meshoptimizer 1.3.0，MIT 许可。系统 Noto Serif CJK SC Bold 2.003 用 fontTools 4.69.1 提取本卷标题字形，去 hint 后更名 Guanzhi Scroll，WOFF 随附 OFL 1.1 许可。印章和莲瓣线纹由本卷新绘。正文使用系统字体。资源清单记录海报、原字体与子集摘要。组件和字体许可全文随包提供。照片、窟内采集图和外部素材没有作为贴图打入展页。

### 旧六镜回归

```sh
bash scripts/setup-web.sh
npm --prefix web test -- ../build/dunhuang/web/regression
python3 web/tools/portable.py build/dunhuang/web/legacy.zip build/dunhuang/web/legacy-copy
node web/tests/portable.mjs build/dunhuang/web/legacy-copy
```

07:24 至 07:25 UTC 用原锁实测。原构建核对 51 份资产合计 12,618,794 字节。TypeScript 5.9.3 的 Bundler 与 NodeNext 检查通过。输入、切镜、回退、触屏、跨源、嵌入、示例、可见性和资源释放九项通过。原 ZIP 64 项，10,278,853 字节，解压后从原 `/guanzhi/` 子路径依次请求六个不同机位，没有站外请求。详见[旧浏览器测试](../../evidence/dunhuang/web/legacy-tests.json)及[旧包回读](../../evidence/dunhuang/web/legacy-package.json)。

## 从 Blender 到浏览器

一次导出一个自给的工程和帧号，允许指定镜头名。工程采用 1 米单位、Z 向上，活动相机为居中透视，按 16∶9 取景，焦距与对焦距离写入 glTF。转到 Three.js 时场景坐标为 `(X,Z,-Y)`，相机局部向前均为负 Z，禁止再绕局部轴转一次。非均匀缩放下用逆转置求法线。反射矩阵下修正绕序。滤除无面积面，保留非退化三角形，若相邻塌缩端盖造成零法线则改用该面法线并记录数量。

普通表面优先取 Principled 常量，程序化底色取作者给出的材质色或 `dh_color` 线性 RGB。直接相连的 Image Texture 或 `dh_map` 指向已打包的 PNG 或 JPEG，需要活动 UV。岸线可读取连接到基础色的顶点色。按物件 `dh_skip` 排除离线辅助物。木构用从 0 连续编号的 `dh_layer` 分组。可选的环境遮蔽在各组内分别取样，拆开后不会在下层留下上层的烘焙阴影。

```sh
mkdir build/dunhuang/web/shot-check
export P=build/dunhuang/web/shot-check
"$PYTHON" web/dunhuang/export.py showcase/dunhuang/projects/dunes.blend "$P/a-raw.glb" --frame 108 --landscape
node web/dunhuang/pack.mjs "$P/a-raw.glb" "$P/a.glb"
```

先对未压缩 GLB 使用 Khronos glTF Validator 2.0.0-dev.3.10，再以 KHR_meshopt_compression 压缩几何。解码后一一比对所有属性字节，对三角形逐个核对有向顶点次序，允许不改变绕序的循环移位。图片保留在 GLB 内。每件同名 JSON 载有原工程、帧号、相机、网格统计、原文件与成品摘要。面数按存储几何和实际实例分开，可见面数也与阴影通道的提交量分开。

每镜在输入目录准备同名的 `.glb`、`.json`、`.png`。用 `"$PYTHON" web/dunhuang/prepare.py 目录表.json 输入目录 新资源目录` 从本卷素材构建 WebP 静帧、标题字库和来源清单。再把新资源目录传给 `verify.sh`。测试输出和非精选截图保存在云端 `build/dunhuang/web/`，该目录未归档。

## 试验记录

### 标尺和试件

07:26 至 07:29 UTC，工作树基于 `0000fc8`。三把尺从距底面 0.2 米处起，分别沿 X、Y、Z 轴伸出 1 米，其中横尺每 10 厘米一格。另建一个五层试件测拆分。43 毫米镜头，原相机在 (3.2, −4.7, 2.8)，浏览器为 (3.2, 2.8, 4.7)。核对四个解析投影点，最大误差 0.0000151 像素。尺长、丹砂、石青和铜的线性底色、粗糙度及金属度通过数值检查。此结果只说明几何投影与材料输入一致。

首轮浏览器底色发黑、物体缺少落影、金属高光过白。改用独立 Scene、半球补光和 AgX，并从 Blender 日光方向生成阴影图。同尺寸重看时底面轮廓恢复，构件有了接触关系。实时阴影仍比两样本离线画面的柔光硬。各图左列为 Cycles，右列为 Three.js。

| 初次换轴 | 调整后 |
|---|---|
| ![原始试件](../../evidence/dunhuang/web/axes-first.png) | ![标尺与五层试件](../../evidence/dunhuang/web/axes.png) |

[浏览器投影和材质](../../evidence/dunhuang/web/axes.json)　[标尺导出](../../evidence/dunhuang/web/rule.json)　[五层试件导出](../../evidence/dunhuang/web/study.json)

### W01 至 W05

工作树由 `a426479` 进入 `7054f24`。各轮均使用 `node web/dunhuang/build.mjs 输出目录 资源目录` 和 `node web/dunhuang/test.mjs 站点目录 新检查目录`。三套灰模取 D01 第 108 帧，崖前一镜 28 毫米，沙脊 43 毫米，洞顶 15.5 毫米。桌面视口 1440 × 900，窄屏 390 × 844 且像素比 2。下表为 UTC 工作区间，含同一云端其他任务并行用时。

| 轮次与路径 | 亲见问题与处置 |
|---|---|
| W01，07:34 至 07:35，`w01-check/` | 崖前层次可辨，沙脊近坡随拖动产生视差。洞顶整片发褐、井心没有受光、檐下试件拆开后太细长。先恢复室内灯位。 |
| W02，07:36 至 07:37，`w02-check/` | 保留原两盏面灯的位置和颜色，改成衰减点光，洞顶加 1.7 米内的 40 向顶点遮蔽。井心显出叠瓣，井壁边缘仍偏平。复位哈希受焦点框影响，移动端拖动后一次点按也未触发。 |
| W03，07:38 至 07:40，`w03-qa/` | 两次用相同键盘方式复位后逐像素一致。三镜与五层试件 ZIP 两次产出均为 1,620,449 字节。桌面切换、前后视角和全屏通过。移动端手势后按键收到 pointerup 却没有 click，单用 touch-action 改样式无效。 |
| W04，07:43 至 07:45，`w04-tap/` | 仅在三维画面内接管已处理的触摸，捏合、平移后即刻切入木构成功。D06b 第 1 帧的八层试件换成横竖分离，窄屏取 5∶4。右侧格扇可见，近灯在拆开后留有亮斑，全屏按钮离格扇过近。404 重试、主动丢失 WebGL 上下文、两轮切换和释放通过。 |
| W05，07:45 至 07:47，`prototype5/` | 导入 S06 原风脊及驼队。检查发现透明飞沙会变成不透明的片，近脊点数过密，且第二盏补光覆盖主光。跳过 37,632 个飞沙三角形，按原网格裁减地形，保留主光和反照。此轮只核几何与原图，实时观感留到下一轮。 |

前五轮复盘后保留独立镜头、真实标尺、木构分拆与触屏修复。卧式试件画面不足以检验竖长木构，开始用实际开间审看。沙漠改按世界方向读取原天幕，地形按材质和距离混雾。回退图只在加载或故障时出现。

### W06 至 W08

这一组从灰模转入原工程的定格画面。W06 的真实天幕在 GLB 内，Chromium 用 `blob:` 读取它。07:52 UTC 核到浏览器策略拒绝 `fetch`，仅允许本地图片仍无法读取天幕。展页和验收服务改为 `connect-src 'self' blob:`，站外地址仍被禁止。保留这次失败用来说明为什么需要这条策略。

07:58 至 08:01 UTC，W07 在 1120 × 768 重看 S06 第 108 帧、N04 第 216 帧和 O07 第 1 帧。晨光下的驼蹄落到原来的脊线，远峰也显出了距离。低角度日光把前景照出几道过硬的长影。月牙与薄云同时可见，夜沙偏灰。月牙泉的青瓦、倒影和岸线可辨。绿洲转入植被实例，避免传输每一株的重复顶点。木构检查在画面中心读到透明像素而中止。格扇有开口，因此修订为计时结束后另取三条水平扫描线，仍要求像素有覆盖，且 `getError()` 返回零。这一轮与正式渲染争用 CPU，仅作审图，不计入独占测速。

08:08 UTC 起，W08 取消全部灰模入口。沙面地形从原网格取样，驼蹄下方保留原格点，20 处垂直净距重算的最大变化为零。主光的半角取 0.026 弧度，从前景沙顶点各向光盘取至多 24 条射线，保存遮挡因子。浏览器只对该灯的直射分量应用这组因子，补光和近处沙纹独立。夜景在 AgX 后、转 sRGB 前对亮度作微调。W08 同时测试 O09、F17 和 D08 八层木作。

W08 于 08:12 UTC 完成[四镜与木构连续回读](../../evidence/dunhuang/web/w08/measure.json)。检查每镜提交后的像素、三角形数、请求路径和销毁后资源。每次只装入选中的模型。检查所用的页面宽 1120，高 768。以下是同一版展页的实拍。晨光早期对照为 W07。近脸图由同一模型向前移动相机所得。

| W07 硬影 | W08 半影 | W08 月色 |
|---|---|---|
| ![硬影](../../evidence/dunhuang/web/w08/a-before.png) | ![半影](../../evidence/dunhuang/web/w08/a-1120.png) | ![月上](../../evidence/dunhuang/web/w08/n-1120.png) |

| O09 岸线 | F17 全身 | F17 推近 |
|---|---|---|
| ![泉湾](../../evidence/dunhuang/web/w08/o-1120.png) | ![持莲姿态](../../evidence/dunhuang/web/w08/f-1120.png) | ![眼唇与冠饰](../../evidence/dunhuang/web/w08/f-close-1120.png) |

主光半影保留了 59,202 个沙面源顶点的取样，其中 24,496 点只见到部分光盘。晨沙的原有硬影收敛了，沙脊背光面仍偏亮。近处可见一串足迹，月色下的薄云仍在。O09 有 1,764 株植物，以 13 种原型绘制。泉湾右侧深色区是楼影。前段手和远袖在画面内重叠，已交回飞天组调姿。画壁偏亮，金线缩小时变暗。下一轮分别修正光源溢色与透明纹样的采样。

### W09 木作底视

08:09 至 08:12 UTC，先看 [D08 完整开间](../../evidence/dunhuang/web/w08/study-1120.png)，再复开 D09 一帧。后者增加五处托檩座，八层共 164,980 面。已核到从柱头一路挑到檐下的构件。单独看第七层时，底部出现格子般的色差，侧缘太薄。双面材质会从背后绘制三角形，无法替代真实厚度。审图后将这三张回报给建模组，请其补足瓦底。此版仅作对照，见[导出记录](../../evidence/dunhuang/web/w09-wood/study.json)和[相机与分层状态](../../evidence/dunhuang/web/w09-wood/measure.json)。

| 承檩与柱头 | 斗栱层 |
|---|---|
| ![D09 侧视](../../evidence/dunhuang/web/w09-wood/support.png) | ![斗栱单层](../../evidence/dunhuang/web/w09-wood/bracket.png) |

| 板瓦底面 | 板瓦侧缘 | 屋檐正面 |
|---|---|---|
| ![D09 底面](../../evidence/dunhuang/web/w09-wood/tiles-below.png) | ![D09 侧缘](../../evidence/dunhuang/web/w09-wood/tiles-edge.png) | ![D09 瓦当](../../evidence/dunhuang/web/w09-wood/tiles-front.png) |

### W10 飞天、重新校尺与无图形设备显示

来源路径索引见 [rebuild.py](../../web/dunhuang/rebuild.py)。导出时只读自给的 Blender 源文件，禁用自动执行脚本。所有图和可交互物件均来自本卷。选择时刻以该源工程的帧号计。`rebuild.py` 不带输出参数时只校验来源和模型摘要，指定空路径才重建二进制文件。以下命令分别校验证据、只重建夜岭、重建全部。全量重建会生成新的临时目录，须与正式渲染调度错峰。

```sh
export PYTHON=/workspace/dh-env/bin/python
"$PYTHON" web/dunhuang/rebuild.py
"$PYTHON" web/dunhuang/rebuild.py build/dunhuang/web/night-rebuilt --only n
"$PYTHON" web/dunhuang/rebuild.py build/dunhuang/web/all-rebuilt
```

08:14 至 08:16 UTC，取初次保存的标尺与五层试件复开并导出。显式转换顶点首次出现的顺序后，标尺从 114,112 缩至 84,876 字节，试件从 322,948 缩至 238,768 字节。两次浏览器对照图的 SHA-256 一致。最大投影误差仍为 0.0000151 像素以内。[复验回读](../../evidence/dunhuang/web/metres-2/axes.json)　[标尺模型](../../evidence/dunhuang/web/metres-2/rule.json)　[试件模型](../../evidence/dunhuang/web/metres-2/study.json)

飞天在第 85 帧求值。先核 F17 的手和躯干，F18 只检查导出与压缩，F19 才是下移手腕后的入选姿态。25 个可见网格保留脸、双环髻、眉眼与唇、花钿与耳坠等分组。脸部没有减面。仅双臂与双足使用 `meshoptimizer` 的属性约束简化，固定边界，保留法线与着色，保留点不移位。原姿态共 739,708 面，处理后 396,086 面。容差 0.00038 与 0.00064 是带法线和顶点色权重的简化误差限，不能当作逐点距离的实测上界。

裙与双帛沿原 UV 缝保留两张带透明度的纹样，按透明度把彩线覆盖到 `Dye` 顶点色。透明部分原像素为黑色，缩小后会把细线染暗。展页在采样时补偿这一损失，细纹使用四倍各向异性采样。金属度仍随绣线覆盖率最多增加到 0.43。两幅墙面源图合成一张 3072 × 2048 的 JPEG，按源工程的投射坐标贴到泥壁。近灯在浏览器按点光计算，正背面都会受光，另减弱它在墙上的溢色。向前推时相机逐渐转向脸部。F19 下移的手已与远袖分开，花钿、耳坠和青裙上的团窠同时可读。

在 Chromium 启动前屏蔽 WebGL 2，四处静帧及八层样件的回退图均可切换。W10 的重试按钮遮住格扇中段，故将进度和重试按钮移到图下的工具栏位置，失效的图层键收起。三维可用时静止镜头按需绘制，拖动和自动运镜时下调绘制宽度，松手或暂停后恢复。软件绘制上限为静止 992、运动 560 像素，其他设备分别为 2048 和 1440。画面显示尺寸保持不变。

| F19 原机位 | F19 向前推 | W10 故障时遮挡 |
|---|---|---|
| ![左腕降下](../../evidence/dunhuang/web/w10/f-1120.png) | ![花钿与帛纹](../../evidence/dunhuang/web/w10/f-close-1120.png) | ![重试按钮尚在中央](../../evidence/dunhuang/web/w10/no-webgl.png) |

[W10 测读](../../evidence/dunhuang/web/w10/measure.json)　[无 WebGL 2 的回退试验](../../evidence/dunhuang/web/w10/fallback.json)

### W11 源工程核验

08:21 UTC，按共享目录逐一核原工程、原 PNG 和压缩 GLB 的 SHA-256。W11 有四镜一件。这里的试验清单不替代最终全卷目录。

| 镜头与来源 | 原帧 | GLB 字节 | 静帧字节 | 存储面数 | 实例展开面数 |
|---|---:|---:|---:|---:|---:|
| [S06 大漠孤烟](../../web/dunhuang/assets/a.json) | 108 | 3,174,328 | 34,438 | 220,918 | 220,918 |
| [O09 月牙流光](../../web/dunhuang/assets/o.json) | 1 | 5,572,952 | 20,208 | 405,890 | 538,624 |
| [F19 一梦飞天](../../web/dunhuang/assets/f.json) | 85 | 6,037,216 | 36,698 | 396,086 | 396,086 |
| [N04 梦回敦煌](../../web/dunhuang/assets/n.json) | 216 | 1,944,396 | 12,004 | 134,900 | 134,900 |
| [J10 一间木作](../../web/dunhuang/assets/study.json) | 1 | 5,073,660 | 24,182 | 185,264 | 185,264 |

各件未压缩版通过 glTF Validator，错误和警告均为零。仍有信息性提示。天幕和壁画原图尺寸不是二次幂，WebGL 2 支持这些尺寸。O09 的 39 个实例属性读取器由扩展引用，验证器不识别 `EXT_mesh_gpu_instancing`，还列出相应的未用对象。另行核了每组的实例数、平移、单位四元数和正缩放，按原变换矩阵重组，排除剪切。水岸植物共 1,764 株，原型共 4,080 面，按实际株数展开为 136,814 面。冠丛与苇叶仅保留适合当前距离的折面和着色，不能作为逐叶复刻查看。沙岸下方的小水洼沿用源工程。

J10 从最底层向上逐组统计，对应 23,364、2,192、39,448、29,284、26,824、12,908、41,112 和 10,132 面。原工程读到 286 件筒瓦与 275 件板瓦，瓦片没有非流形边，详见[建模组的几何记录](../../evidence/dunhuang/J10/contacts.json)。本次 Web 复验沿用 W09 的三个角度。板瓦边缘已显出叠压和厚度，底部仍有弧形列间阴影，原先跳色的方格消失了。侧面能看到从柱头到挑梁的接合。逐层可见性和各角度见[相机实测](../../evidence/dunhuang/web/w11-wood/measure.json)。

| J10 底视 | J10 侧缘 | J10 前檐 |
|---|---|---|
| ![瓦底](../../evidence/dunhuang/web/w11-wood/tiles-below.png) | ![瓦边](../../evidence/dunhuang/web/w11-wood/tiles-edge.png) | ![瓦当](../../evidence/dunhuang/web/w11-wood/tiles-front.png) |

| 侧视开间 | 斗栱层 |
|---|---|
| ![托檩座](../../evidence/dunhuang/web/w11-wood/support.png) | ![斗栱](../../evidence/dunhuang/web/w11-wood/bracket.png) |

W11 暂存包两次封装后字节相同，19 个文件，14,884,014 字节。参见[包回读](../../evidence/dunhuang/web/w11/package.json)和[站点摘要](../../evidence/dunhuang/web/w11/manifest.json)。这是加入崖前工程以前的云端内部检查件。后续图像、文字、界面、镜头限位或脚本有变更时不可用此摘要核验新版。下图是该包在 1440 × 900 的浏览器中显示的首镜。

![W11 入口](../../evidence/dunhuang/web/w11/desktop.png)

08:22 至 08:56 UTC，解压后在临时回环端口检查桌面操作、分层、触屏、关闭 WebGL 2、故障重试和资源释放，六项均通过。桌面为 1440 × 900。缩放和环顾后按 Home，画布与同一焦点下的初始画面逐像素一致。触屏仿真在 390 × 844 下以双倍像素比测试双指捏合、单指横拖及紧接其后的点按。另测 320、375、768、834、1024 和 1280 像素宽度，均未见页面溢出。移动端拆开后右侧格扇完整。

本轮检查初载仅请求一个 GLB，浏览器记录传输 3,987,691 字节。各用例只访问本地。一次有意制造的 404 与一次 WebGL 上下文丢失均可重试恢复。两轮逐项切换后，回到起始镜头时几何、纹理、绘制调用和顶点面数与原读数相同。快速连续选择后停在最后指定的镜头。连续调用两次销毁后，几何、纹理、三角形、模型字节与画布计数均为零。该轮与云端主渲染并发，时间读数只用来追查功能问题。详见[六项记录](../../evidence/dunhuang/web/w11/test.json)和[四镜 32 个边界机位](../../evidence/dunhuang/web/w11/edges.json)。

| 八层拆开 | 斗栱单层 |
|---|---|
| ![桌面拆解](../../evidence/dunhuang/web/w11/split.png) | ![斗栱](../../evidence/dunhuang/web/w11/brackets.png) |

[窄屏首页](../../evidence/dunhuang/web/w11/mobile.png)　[窄屏拆件](../../evidence/dunhuang/web/w11/mobile-split.png)　[模型中断](../../evidence/dunhuang/web/w11/fallback.png)　[无 WebGL 2](../../evidence/dunhuang/web/w11/no-webgl.png)

### W12 极限视角与崖前工程

W11 将左、右和上、下限分别与推近、拉远两端组合。飞天在左移并推到尽头时，[左缘裁到莲瓣](../../evidence/dunhuang/web/w11/lotus-crop.png)。拉得最远时又看到原场景顶部的近灯热点。按压缩前网格的原始顶点与实际机位重新投影后，推近路径保留仰角，横向更靠近面部。后退量从对焦距离的 55% 减至 36%，在最远处保留三条飘带。另将全屏按钮移到画面下方，避免遮住左右下角的细部。

08:23 至 08:24 UTC 用 [budget.py](../../web/dunhuang/budget.py) 只读打开 D13 第 108 帧，数得 1,372,818 个展开三角形，去掉重复实例后 1,135,776 个。其中原崖面与洞口为 534,930 面，九重木构 447,548 面，12 株庭树 316,720 面。详见 [D13 预算快照](../../evidence/dunhuang/web/d13-budget.json)。同法核得 [O09 原景](../../evidence/dunhuang/web/o09-budget.json) 共 5,396,062 个展开面，供比对轻量版的取舍。预算检查只看求值后的几何，不渲染，也不保存工程。

采用共享的 [D15 网页工程](../../showcase/dunhuang/projects/cliff-web.blend) 第 108 帧。实测镜头 28 毫米，对焦 78.887 米。原模型的右侧边界在运镜中容易露出，建模组已将远崖延伸到 416 米。网页工程保留 100 个窟门，九层楼按距离减少细部。三组白杨原型共 79,678 面，按原位置、方向与尺度分别生成 6、2、4 株，枝条和叶面全部保留。崖、木、瓦、院地读取工程的色阶、纹向和频率，天幕取世界色带和云层阈值。浏览器以分层噪声近似原工程的噪声场。D15 读入 648,106 个存储面，885,148 个展开面，压缩后 9,177,152 字节。过渡检查图取 [D14 第 108 帧](../../evidence/dunhuang/D14/cliff-0108.png)。

以 `1ca9c3c` 附近的工作树做 W12b 复验，保留 W11 以便回读。崖楼版首页在 1120 × 768 测试。栈道、两名行人和不同距离的树干均能辨认，走到任意极限时九层楼顶与底部仍在画内。地面的明暗层次和檐下漫反射相比 D14 的原帧更弱。改变机位时，近树与远处的崖壁显出视差，右边未见截断。全屏按钮现在落在控制条内，格扇或人物都不会受其遮盖。

| 原机位 | 左前上方 | 右后上方 |
|---|---|---|
| ![崖楼](../../evidence/dunhuang/web/w12/b-1120.png) | ![近看](../../evidence/dunhuang/web/w12/cliff-near.png) | ![远崖](../../evidence/dunhuang/web/w12/cliff-far.png) |

夜沙下探时近处出现几颗浅色菱形。核对[原工程](../../scenes/dunhuang/landscape/wind.py)，来自`风粒 · 云母`中的实体微尘，原正视角下几乎看不见。按宽 684 像素的画布估算，下探量为焦距面距离的 2.4% 时最近一颗可宽达 16.5 像素。降至 0.8% 后，所测 25 组水平与远近组合中最宽约 3.4 像素。上行范围不变。左下角的近尘消退，月牙和薄云都保留下来。

| W11 近处微尘 | W12 调整后 | W12 莲瓣边界 | W12 三条披帛 |
|---|---|---|---|
| ![微尘](../../evidence/dunhuang/web/w11/grit.png) | ![夜沙](../../evidence/dunhuang/web/w12/night-drop.png) | ![莲华](../../evidence/dunhuang/web/w12/lotus-edge.png) | ![披帛](../../evidence/dunhuang/web/w12/ribbons.png) |

在 [W12b 站点](../../evidence/dunhuang/web/w12/manifest.json) 逐一检查崖前、飞天、夜沙的[24 组端点](../../evidence/dunhuang/web/w12/edges.json)。下表给出三维摄影机相对原机位的范围。右、上、后为正，单位为米。最后两栏的单位为度。F19 的飞天只作为转向画中之前的机位试验保留。

| 机位 | 水平 | 垂直 | 进退 | 偏航 | 俯仰 |
|---|---:|---:|---:|---:|---:|
| D15 崖前 | ±4.34 | ±1.97 | ±5.92 | ±3.40 | ±1.55 |
| F19 飞天 | −0.58 至 0.28 | −0.17 至 0.42 | −2.02 至 1.32 | −12.85 至 4.84 | −3.56 至 7.11 |
| N04 夜沙 | ±1.22 | −0.24 至 0.73 | ±1.07 | ±2.37 | −1.42 至 0.47 |

另从画外页源码生成脱机包两次。两份各 21 项，20,914,232 字节，逐字节一致，SHA-256 为 `1b714bda26bb4e351b30d9ffe187edf8e9a33266c31d830d355ea81156b783a7`。这份包只用于转向之前的技术回读。

## 走进画中

### 从原始轨迹核对空间

08:39 UTC 起从展陈式切镜转向画内连续行进。第一组技术输入为 M01 空台、M02 池台和 R02 山水。场景物件与摄影机均用原单位导出。勾线由原模型的细管和收尖网格组成。材质`dh_color`和`Dye`保留线性 RGB 颜色，量化为每通道 16 位的顶点属性。壁画使用 Standard 色彩管理、0 EV、不做 AgX 映射。Three.js 使用不受外界灯光影响的材质，按原表面方向叠加罩染，再转为 sRGB。色阶和纹理频率来自工程，浏览器中的噪声场为近似。纸底颜色随世界方向生成，运镜时无须平移任何成片图像。

画中摄影机每次都从 Blender 的投影矩阵读取垂直视角，包括变焦。画布按设备的实际长宽比截取镜头视窗，在窄屏横拖时可以向画幅左右边缘观察。另沿相机局部水平轴平移，最大为原焦距面距离的 1.6%，不超过 28 厘米。视线回转指向焦点平面。推近上限为原画幅的 1.8 倍。真实可见范围还随场景、帧号和屏幕比例变化。自动行进仅在用户开启后运行。默认播放画内动作，系统选择减弱动态时先停住。风形按钮可控制画内动画，手动拖动会让摄影机停止自动前进。

### 动作和投影回读

`mural.py`在逐帧求值后的工程中按`dh_motion`选择运动网格，支持从父级继承。位移、四元数和尺度写入 glTF 动画。水波和皴线直接读取相对形态键与各帧权重。涌波最远移动约 2.49 米，最长云行约 2.85 米。山水版曾按离散位姿分别保留 30、35、43 个变形目标。改从原相对形态读取后，每层涌波只需一个目标，三层共有 8,096 点。压缩体积从 2,265,184 降为 1,584,056 字节。随后增加逐帧机位，山水为 1,610,448 字节。

用 `sample_mural.py` 从同一份 Blender 源文件单独取相机前方四个世界坐标点及每件运动物体九个实际网格点。再在 Node.js 中用 Three.js GLTFLoader、AnimationMixer 和展页相同的 [Trail](../../web/dunhuang/trail.ts) 对压缩 GLB 解码、播放和投影。按 1920 × 1080 的画幅实测。取样分 74 个动作采样帧及另 11 个插值帧。下表只验证相机与实测运动点，渲染效果单独看图。

| 版本 | 镜头帧数 | 运动件 | 采样帧投影误差上限（像素） | 插值帧投影误差上限（像素） | 动作样点最大误差（毫米） | 插值点最大误差（毫米） |
|---|---:|---:|---:|---:|---:|---:|
| [M02 初试](../../evidence/dunhuang/web/ink/pond-03.json) | 74 | 16 | 0.000471 | 9.805165 | 0.00301 | 4.397 |
| [M02 逐帧](../../evidence/dunhuang/web/ink/pond-04.json) | 216 | 16 | 0.000471 | 0.000491 | 0.00301 | 4.397 |
| [R02 初试](../../evidence/dunhuang/web/ink/river-03.json) | 74 | 9 | 0.000573 | 9.314930 | 0.00192 | 0.366 |
| [R02 逐帧](../../evidence/dunhuang/web/ink/river-04.json) | 216 | 9 | 0.000573 | 0.000291 | 0.00192 | 0.366 |

M02 的 16 个运动件包括池面、水纹、九朵莲华与五片荷盖，含 570,572 个三角形，逐帧版 7,984,684 字节。池面和皴线各有两个相对形态键。浏览器从倒转的视点再次绘制场景，水面自身不参加反射通道。倒影从这一帧的投影矩阵读取，以水波网格的坡度扰动。贴图边缘淡出，采样限制在纹理内，防止一边的景物绕到另一边。镜头一旦变化即更新倒影，静止时允许短时间复用。

### 人物挂入舞台

A4 的 R03 试验人物有 20 根骨、23 个蒙皮网格。Blender 使用保体积变形，关节弯曲时的结果与普通 glTF 权重矩阵相加有出入。[mural_rig.py](../../web/dunhuang/mural_rig.py) 按实际出现的 38 组权重在骨架空间混合双四元数，再把各组顶点分别绑定到对应的刚性关节。剩余变化中包括眼睛和手指的形态，导出时对所有原顶点逐帧复核。每轮保留残差最大的姿态，直到少量位移和每帧相应的权重足以重现全部姿态。

[首轮](../../evidence/dunhuang/web/ink/rig-04.json) 每 24 帧采样，采样帧动作点误差不超过 0.707 毫米，两个中间帧却偏了至多 172.29 毫米。改为每帧采样。为检查与水台整合时可能出现的偏位，先用 [offset_mural.py](../../web/dunhuang/offset_mural.py) 给全部顶层对象加同一父物体，移动至 `(1.37, 2.29, 1.25)` 米，绕 Z 轴旋转 0.24 弧度并放大至 105.5%。源文件保留原样。原试验工程摘要为 `4e7d3fe23b031b76e26d6af73dc2f09447a77e7943f7aab79105f0c66ad58074`。

[逐帧检查](../../evidence/dunhuang/web/ink/rig-05.json) 涵盖 288 帧。眼睛保留 6 个变形目标，左右手各保留 2 个和 4 个。导出器对所有顶点的重建残差最高 0.172 毫米。压缩为 2,924,696 字节后经 Three.js 回读，59,616 个动作样点的误差最高 0.06834 毫米，1,152 个投影点的误差最高 0.000131 像素。该试验只检验了骨架、动作与机位。姿态、线条与色彩仍要在画中看实图。

### 第一张实时池台

[浏览器记录](../../evidence/dunhuang/web/ink/browser-05.json) 来自 09:02 UTC 起的并行负载环境。640 × 360 的池台以减弱动态偏好启动。下载 8,776,888 字节内容，其中一个 GLB，解码后 16 个几何体、4 张纹理。连同倒影共提交 1,026,760 个三角形，显存回读没有报告 WebGL 错误，离开后几何体和纹理计数归零。渲染与其他作业抢占同一台 CPU，此轮首帧读回耗时 36.79 秒，不能用作独占运行时的加载成绩。

| 真实 WebGL 画面 | 无 WebGL 时的同景静帧 |
|---|---|
| ![池台](../../evidence/dunhuang/web/ink/pool-web.png) | ![回退](../../evidence/dunhuang/web/ink/landscape-05.png) |

初看可辨廊桥、台阶、清晰的檐口重线和水中殿影。左、右边缘的倒影略早衰减，下一轮将倒影投影视野扩出原画框。近处莲花仍偏小。首轮[窄屏](../../evidence/dunhuang/web/ink/fallback-320.png)里浅色题字叠在浅金天幕上，不易辨认。第二轮[窄屏](../../evidence/dunhuang/web/ink/narrow-05.png)将顶、底渐暗层独立放在画布之上，调低手势提示的占用。无 WebGL 时逐一检查 320、390、640、768、844、1120、1440 像素宽的页面，静帧可切换，控制项未越界，没有请求 GLB。320 像素时等比裁切会放大源静帧，细部清晰度有限。

### 单景导出与回读

在已经安装依赖的云端，从根目录运行下列命令。每次选新目录。`sample_mural.py` 独立读取同一份 Blender 工程，`check-mural.mjs` 对照压缩 GLB，检出源工程或资产摘要改变时停止。

```sh
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
py=/workspace/dh-env/bin/python
d=build/dunhuang/web/river-check
src=showcase/dunhuang/projects/river.blend
mkdir "$d"
"$py" web/dunhuang/mural.py "$src" "$d/river-raw.glb" --stride 1
node web/dunhuang/pack.mjs "$d/river-raw.glb" "$d/river.glb"
"$py" web/dunhuang/sample_mural.py "$src" "$d/river.glb" "$d/river-truth.json"
node web/dunhuang/check-mural.mjs "$d/river.glb" "$d/river-truth.json" "$d/river-proof.json"
```

综合页的 `verify.sh` 在画外测试后自动识别画中资源，解压并测试两种入口。也可仅对生成好的站点补做下列测试。第一条只取一张实际三维画面，并模拟无法显示三维的窄屏。第二条对桌面、触屏和故障恢复做完整操作，耗时较长。

```sh
node web/dunhuang/test-mural.mjs build/dunhuang/web/readback-check/readback/dunhuang build/dunhuang/web/pond-small sample fallback
node web/dunhuang/test-mural.mjs build/dunhuang/web/readback-check/readback/dunhuang build/dunhuang/web/pond-full desktop touch recovery
```
