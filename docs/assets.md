# 素材与环境台账

<a name="window-v2"></a>

## V2.0 · 2026-12-15 · 云端复核

| 核查 | 现场结果 |
|---|---|
| 执行器 | Codex Cloud 状态接口给出 provider=cloud、running、connected、observations_current=true，实例标识与会话所选相符。公开记录省略账户和实例全名。目录 /workspace/-guanzhi-worlds |
| 计算与存储 | Intel Xeon Platinum 8573C，5 个可见逻辑 CPU，cpu.max 为 400000 / 100000，配额相当于 4 核。内存上限 32 GiB，开工时系统可用约 32 GiB。工作卷约 63 GiB，开工时可用约 60 GiB |
| GPU | 没有 nvidia-smi、NVIDIA 或 DRI 设备，4.3.2 与 4.5.17 枚举的 Cycles 设备均只有 CPU。无可用 GPU 或实测显存 |
| Blender | 预装 4.3.2。官方桌面包下载通道返回 403。使用 [PyPI 官方 bpy 4.5.17](https://pypi.org/project/bpy/4.5.17/) 对应 Linux x86-64 CPython 3.11 轮包，实测 Blender 4.5.17 LTS、构建 2f5ec98689b8。保持 HTTPS 和包校验，未替换系统程序 |
| 依赖 | 系统工作流 Python 3.12.14、NumPy 2.3.5、Pillow 13.0.0、Git 2.56.1、Node.js 24.22.3。隔离环境 CPython 3.11.18、NumPy 1.26.4、bpy 4.5.17。PDF 使用内置 Noto Serif / Sans CJK SC 字体子集，未向工程加入字体文件 |
| 验片 | FFmpeg / ffprobe 7.1.5。用 testsrc2 验证 libx264 编码与现有 check_motion.py 解码，320 × 180，24 fps，12 帧，11 组相邻差，完全重复帧 0。已查看全 12 格。仅为工具探针，宫城没有新动画 |
| 网络与授权 | GitHub Git HTTPS、PR 元数据、PyPI、npm 和 GitHub Releases 可用。五条 X 原帖及两张封面返回代理 403，使用[历史记录](references.md)。未用付费服务，未在个人电脑计算，未合并或部署 |

### 独立格窗试验 · Sculta

[Sculta v0.4.7](https://github.com/wrong-nebula/sculta/releases/tag/v0.4.7)，[标签提交 72f85d5](https://github.com/wrong-nebula/sculta/tree/72f85d57e766fcaab7cf7d23e638c77cd653566a)，项目 Cargo.toml 和 README 标注 GPL-3.0-or-later。使用官方静态 Linux x86-64 musl CLI。压缩包 sculta-linux-x86_64-musl.tar.gz 与发布页 SHA-256 `6372c368ff2fd2c5525d400ef1746ea8765617c0c0f701809933027d6d107f29` 匹配。未分发工具二进制、上游代码或第三方模型，不启用其服务和 MCP。

[本仓库对照源码](../experiments/window/) · [实测、两份 GLB 与预览](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/8df72d1def355945e7295cd3b6973f9251a9011c/evidence/remote/cloud-20261215/window)。取 1.44 × 0.12 × 2.16 米格窗，四组零件共 17 条木料，横竖棂沿厚度方向错层接触。首次尝试的双重推导语法报错，改为两层独立线性排列。该试件只验证几何，不是榫卯复原。Sculta lint 报告四对贴合，无相交警告。Blender 逐组回读两个 GLB，世界坐标按米取五位小数，共 136 个组内去重位置全部匹配，均为 204 三角面。Three.js r180 的 GLTFLoader 在 Node 中解析两份文件，均为 4 网格，Y 向上尺寸 1.44 × 2.16 × 0.12 米。未测浏览器渲染和帧率。

| 独立进程，三次测量 | 启动到 GLB 导出退出的中位数 | 最高子进程 RSS | GLB 字节 |
|---|---:|---:|---:|
| Sculta CLI | 4.046 ms | 15.98 MiB | 14336 |
| bpy + 原 meshkit | 737.978 ms | 330.30 MiB | 13700 |

计时包含启动和导出，不清系统缓存。Linux wait4 的 RSS 可能包含执行前的进程开销。Blender 已启动后，仅生成该网格的三次耗时为 1.385、1.138、1.224 毫秒。Sculta 适合单独检查简单阵列、部件接触和快速轮廓。GLB 传回的是三角网格，无法保留原生的参数关系、四边面建模和场景材质图。主工程在同一进程批量建造且已有链接复用，本例无法证明整体提速或节省 Token。保留 Blender 主流程，斗栱、柱础、栏杆及复杂彩画暂未实测。

在已核实的云端，使用[复开环境](handoff.md#cloud-v2)中的 py 和经校验的 sculta 可执行文件。Three.js 仅安装在临时构建目录。

```bash
set -eu
mkdir -p build
testdir=$(mktemp -d build/window.XXXXXX)
"$py" experiments/window/probe.py "$sculta" "$testdir/verify"
"$sculta" eval --strict --scene --render "$testdir/window.png" --size 460 --view iso experiments/window/window.sculta
npm install --prefix "$PWD/$testdir" --ignore-scripts --no-fund --no-audit --save-exact three@0.180.0
cp experiments/window/read-glb.mjs "$testdir/"
node "$testdir/read-glb.mjs" "$testdir/verify/meshkit.glb" "$testdir/verify/sculta.glb"
```

## S00 至 S02 旧版

以下为 2026-12-14 的环境和试验记录。新测量以上面的 V2.0 为准。

| 内容 | 来源、版本和条件 | 保存方式 |
|---|---|---|
| 宫门、四坡顶、瓦垄、石台、栏杆、门窗、灯笼、墙、树、飘雪 | 本项目通过 Blender Python 程序构建。具体源码提交见 [checkpoints.json](checkpoints.json)。未导入第三方网格 | 每组构件是可继续编辑的网格，按用途分集合。每颗门钉或每个瓦当未拆成单一对象 |
| 雪、石、木、朱漆、玻璃质瓦与绢面 | 项目节点材质，基于坐标、噪声、颜色渐变、法线扰动与发光。天空、雾也用节点 | 无外部纹理、HDRI、字体、插件或链接模型需要另下。重开后仍须复核 |
| 运镜与飘雪 | Main 相机的位置、旋转、焦距平面的距离及七组雪粒位移有关键帧。相机镜头焦距固定 | 1 至 144 帧，24 fps 是工程配置。雪粒未做真实碰撞堆积，尚无连续帧验证 |
| 第三方参考 | [首图和故宫说明](references.md)、[两条新视频](new-references.md) | 仅保留链接和分析，未导入或分发他人素材。无依据宣称历史复原 |
| Blender | [官方 4.5 发布目录](https://download.blender.org/release/Blender4.5/) 中 4.5.17 LTS，构建 2f5ec98689b8。软件依其自身许可使用 | Windows x64 便携 ZIP 已按[官方 SHA-256](https://download.blender.org/release/Blender4.5/blender-4.5.17.sha256) 校验，未将安装包推入 Git |
| Python 与视频 | 建模与渲染使用 Blender 内置 Python。恢复用 Python 3 标准库与 Git。验片脚本需 Python 3、NumPy、FFmpeg 和 ffprobe，编码需 libx264 | 本机检测到 Python 3.14、NumPy 2.4.1 和 FFmpeg 8.1.1，视频脚本尚未实际出片。云端需另行核验 |

## 旧版持久化

[独立快照提交 449909e](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints) 保留三版压缩工程与探针，不合并进代码分支。原始文件合计约 36 MB，每份均小于 13 MB。已逐项比对 GitHub 树的 blob ID 和字节数，另从 GitHub 读回 S02，SHA-256 与原件相同。此后已在获授权的 GitHub 运行器恢复 S02 并出图，详见[新评审](imperial-review.md)。代码、审查 PNG、参数和记录随功能分支维护。后续大尺寸帧序列和大型外部资产应另存于用户授权的持久介质，并记录版本、获取方式和校验值。当前没有此类外部资产或序列。

Windows x64 ZIP SHA-256 为 `282b9bfc14065d6341c0d70d83992f80bde09d99e0099bff260c94bbec93803d`。官方清单列出的 Linux x64 tar.xz 为 `b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d`，已在各次远程任务中校验通过。

## 万重宫阙增量 · V1.1 历史记录

- 新增[独立工程清单](imperial-checkpoints.json)，旧清单保持原样。版本、源提交、下载、大小、SHA-256 及复开结果按工程记录，作业内的 SHA256SUMS 另覆盖原图和参数。
- [殿身、屋面、广场、桥、台基、树与雪](../scenes/imperial/)由本项目的 Blender Python 程序生成。重复楼群和树使用链接网格。沿用旧版 meshkit 和 garden.tree，旧门没有拉伸到新城。没有下载或嵌入第三方模型、材质、视频、字体、商标或音乐。
- [两条最高优先级参考及建筑依据](imperial-references.md)仅作观察，未取得重用媒体授权。Sculta 未引入，Blender 自带 API 已能完成这批构件，未实测两种方法的速度和 Token 差异。
- Linux x64 使用 4.5.17 LTS，下载地址和镜像见[准备脚本](../remote/setup.sh)，安装包不进仓库。环境和每张图的参数见[审图与记录](imperial-review.md)。未购买算力或存储，未测试远程编码或 GPU。
- 旧版目录里包含历史 Windows 脚本，仅为留档。当前制作任务遵循[远端执行要求](../AGENTS.md)。

## V3.0 · 承霁殿

[S06–S10](production.md) 用 R07 的皇家重檐、柱网与台基关系及 R02 的门扇退让作构图依据。瓦件剖面、莲瓣、三层出挑、旋云、格心、兽面、匾额位置及尺寸为原创美术设计，未复测文物或依据营造则例校核。程序由 AI 按用户指定的创作方向编写。未引用外部模型、纹理或参考图作为素材。

[匾额](../scenes/v3/tablet.py) 用云端 Debian fonts-noto-cjk 提供的 [Noto Serif CJK Bold](https://github.com/notofonts/noto-cjk/tree/main/Serif)，SIL Open Font License 1.1（本机包版权文件 /usr/share/doc/fonts-noto-cjk/copyright）。系统字库 SHA-256 1505ee3b9c0890fae6302ee0e9c6fd74d690f4a55a6ace1d9944f3f6352d622d。渲染「承霽殿」三个繁体字形成从右至左的立体题字，字库本身不打包。S10 的 [Tablet](../evidence/v3/S10/Tablet.png) 中有可辨识的殿名。仅重新生成需系统安装字库。

### P3 扩展

临霄门、雁翼楼、栖云阁使用同一 Noto Serif CJK 系统字体的指定题字转网格，出处和许可同上；其余资产由 S05 和本轮程序生成。鱼龙吻、坐兽、角梁、海水与双龙丹陛为原创组合，不据此判断古代建筑等级或历史形制。S20 完整压缩工程 60,018,192 字节，GitHub 提示超出建议的 50 MiB，已普通推送并从独立对象库回读。未开通 LFS 或新存储。

### P4 · 冬榆与器物

冬榆使用仓库中 `scenes/snow/garden.py` 的分枝程序与 S25 按倾角停积的枝雪，增配新树皮节点。柿色灯绢的梅花、回纹、流苏、缠枝铜炉与莲瓣为本项目原创组合，用于建立宫灯与匾额之间的识别关系。按明间宽度和檐下净距确定比例，没有将其标记为馆藏复原。炉盖参考自身 S05 铜炉的大体尺度，细节由程序生成。S21–30 未导入新外部资产、HDRI、照片或第三方模型。材质均为编辑式节点，水面、薄冰和岸雪做法见 [ice.py](../scenes/v3/ice.py)，细节取舍有[实渲机位记录](production.md)。

### P5 与 P6 · 原创风雪与轨道

灯光和纹理在 Blender 内生成，山形、松枝、雪粒和山花沿用本项目构图与原创部件，无外部 HDRI、音乐或模型。程序分层雪没有求解碰撞和逐粒堆积。轨道、深度遮挡和影像分析方法见[运镜检查](motion.md)，[软件环境](handoff.md)中列出工具、发布文件的核验结果和版本局限。

### P6 · 近景检查

- [雁群](../scenes/v3/passage.py) 的比例和扑翼周期是镜头中的艺术近似。羽毛、关节、拍翼形态键、航迹均在工程内制作。未取用鸟类素材库、照片或动作捕捉。
- [檐下石路](../scenes/v3/landing.py)、[阶下砌体](../scenes/v3/abutment.py) 分别来自同一地坪高度和实有阶道的坡度。[明间拆解](structure.md) 直接复开 S10，压缩依赖同[远程恢复](handoff.md)。
- 主殿坐兽以[已有建筑资料 R07](imperial-references.md)作为皇城尺度的背景。2026-12-15 再次访问[故宫博物院太和殿说明](https://www.dpm.org.cn/explore/building/236465.html)，两次均在网络连接阶段返回 403，本轮没有读到原文或图片。沿用仓库先前的文字笔记，不新增馆藏史料判断。引凤和六兽是项目原创的剪影组合，件数、顺序和装饰没有按文物复原，也未下载、转用或再发布馆方图片。此项仅依据本项目的同机位实渲比较。

### P6 · 御桥与来客

[桥上背影、朱伞和石板](../scenes/v3/arrival_set.py)为本项目新建。身高和站位取自原比例检查与桥面模型。为让人在长焦皇城之外仍能作高度参照，仅在这个静帧里加入一位原创的执伞来客。外袍、披领、发饰、靴、竹骨与梅枝纹均为几何，绢面及石材为程序节点。未使用人像、外部服饰模型或贴图。服色与发式按雪地轮廓和色彩平衡设计，不据此标注朝代、身份或仪制。静态背影未制作角色绑定与布料模拟。

## P7 · 枕河茶寮

J27 的[茶铺](../scenes/jiangnan/tea.py)沿用上文同一套 Noto Serif CJK Bold 字体及 SIL OFL 1.1 许可。重新核对 SHA-256 与 S10 一致。店名为原创虚构题字，按右起排列。文字只转换指定字符，网格随工程保存，删除临时字形曲线和字库链接。桥、房、船、草蓑、箬笠、茶罐、橘筐和服饰均由本项目脚本直接生成，造型与尺度服务于水巷画面，不主张是某一处实物的测绘复原。舟子没有现实人物原型。水面的局部置换用公式生成线性浮点高度数据，打包在 Blender 工程中。

J34 的“听雨桥”沿用同一来源和许可。题额的正反两面按各自观看方向右起排列。题名、漏圈和两侧旋纹均为本作设计，墨色字面与石板分件，原理是字形实体压在石面，未进行凹刻布尔运算。

## P8 与 P9 · 网页组件与题字

浏览器代码使用 [Three.js 0.187.0](https://github.com/mrdoob/three.js) 读 GLB、处理镜头变换和 WebGL2 绘制，[meshoptimizer 1.3.0](https://github.com/zeux/meshoptimizer) 做网格简化、压缩与浏览器解码。版本锁定在 [package-lock](../web/package-lock.json)，安装时禁用生命周期脚本。两者 MIT 许可全文见[组件声明](../web/THIRD_PARTY.md)。[Web 实测](realtime.md)保留实际构建与图像对照。Wasm 光栅器由本项目的 [C 源码](../web/tools/span.c) 编译。浏览器不用远程 CDN，不引入第三方模型、贴图库、画作或配乐。

[展示站](exhibition.md)标题沿用题额字库的第 2 号字面（从 0 起，简体中文），用系统 fontTools 4.61.1 选取页面需要的字符，去 hint，重命名为 Guanzhi Title，保留版权和 SIL OFL 1.1 许可说明，转成 WOFF。原字体文件没有随站点分发。子集随附[完整许可](../web/THIRD_PARTY.md)，源摘要与导出摘要见[字形记录](../evidence/web/lettering.json)。正文和交互控件由设备字库排版。印形标记为本项目原创 SVG，用三条屋脊和水纹标识两个场景。

## P9 · 水边展板与声画

[舟子、竹笠、握姿与题额两侧的莲纹](../scenes/jiangnan/portrait.py)使用自定截面、曲线、材料和原场景骨架关系。没有扫描人像、第三方角色或现成纹样。桥名仍取原来的三个题字。画面上的章名和落款用[分镜题字](../scripts/film_titles.py)生成，字面同上，片内分发的是像素。展板和两本演示文稿使用 Noto Serif CJK SC 与 Noto Sans CJK SC，字库许可与子集方法见[声明](../web/THIRD_PARTY.md)。PDF 的字形嵌入按实测报告记录。配乐、风和水的声音在[声场脚本](../scripts/soundscape.py)中合成，[45 秒无损原声与采样检查](music.md)可回读。未从网络取用现成音乐与效果音。
