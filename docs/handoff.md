# 远程接续 · V3.0

[作品导览](../showcase/README.md)和[源码导读](../scenes/README.md)可以直接在线查看。

1. 恢复已有工程时，使用 `main` 的完整检出。制作前核实 Codex Cloud 对应实例为 running、connected 且观察有效，使用现有检出，先检查分支与改动，保留本地提交和未提交内容。

```bash
git status -sb
git log -1 --oneline
git ls-remote origin refs/heads/main refs/heads/codex/snow-courtyard
```

[新快照归档](../scripts/snapshot.py)、[帧序列归档](../scripts/cloud_clip.py)和[托管渲染](../.github/workflows/palace-study.yml)仍限定在 `codex/snow-courtyard`。只为查看成片、构建网页或取回镜头时，无需切换制作分支。

2. 读根目录 PROJECT_STATE.md。云端 Python 3、uv、Git、Noto Serif CJK Bold 字库与 4 核 CPU。安装脚本仅在项目虚拟环境中安装 bpy、Pillow、NumPy 与无界面 OpenCV，恢复 S05 日景和所选快照。底层是 Blender 4.5.17，勿用系统 4.3.2 改写。以 S10 为例，三个输出目录应未使用过。

```bash
scripts/setup-cloud.sh S10
scripts/cloud.sh scripts/studio.py build/from-original Full
scripts/cloud.sh scripts/studio.py build/from-snapshot Full --blend checkpoints/S10.blend
scripts/cloud.sh scripts/studio.py build/from-source Full A --revision 10 --save
```

3. 复现某轮源代码以对应提交为准，--revision 是当时的制作入口，后续公共模块会演进。日常接续直接复开快照或按最新入口从已核验 S05 增量制作。scripts/snapshot.py 只在已获授权、提交并推送过对应源码、渲染且重开验证后使用，可将选定的压缩工程追加至 codex/s03-evidence，并用独立对象库回读验证，随后提交生成的 docs/snapshots/*.json。不要向 Git 上传帧序列。

### 全库图像核验

截至 [f58734f](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/f58734f)，用下列命令核过 96 个带原图与日志的目录，332 项 PNG 对应记录均通过。包括试拍、复拍和同一张图的留档，不能解读为 332 个独立镜头。查文件数量、格式、像素尺寸、字节和 SHA-256。路径检查覆盖根目录、docs、showcase 的 Markdown 相对文件引用。成片目录另按[解码与轨道](motion.md)核验，不能把保留影片而未保留原始帧的目录当成静帧集。

```bash
find evidence/v3 evidence/studies showcase/stills showcase/breakdown -name frames.jsonl -printf '%h\0' | sort -z | xargs -0 scripts/cloud.sh scripts/audit_frames.py
```

### 大型检查点的增量保存

为免多次存放同一批高模，S25 起部分快照只对**单个完整工程**做 zstd 29 位窗口增量。要使用带 delta 字段的存档，云端需有 zstd 命令。运行 `python3 scripts/restore.py S25` 自动校验底本、读出补丁、校验哈希、重组并核验原始 BLENDER 字节，在 checkpoints/S25.blend 得到可直接打开的**未压缩**工程。不用手动拼接，不能把 .zst 直接交给 Blender。原始压缩工程的哈希见 delta.compressed_sha256 和 run.json。独立快照沿用先前方式，无需额外参考文件。

在已获授权的云端保存新版本，用 `--save` 生成并复开工程，核查真实输出、清单与源码，正常提交推送后，以 `python3 scripts/snapshot.py --relative S20 build/S25/S25.blend` 为例，新编号只执行一次。工具拒绝二跳增量，先本地还原、再从远端独立仓库回读检验，记录 docs/snapshots。将清单提交至功能分支。最终交付优先留独立工程。

## V3.0 · P5 天光

已恢复 S30 后，以真实渲染清单中的参数重放。例如下列命令，改输出目录即可。底本为 S30 的原始 BLENDER 数据。S31 首轮底本为同数据的压缩文件。运行时使用本仓库 Python 入口，复原旧版时优先按各自提交，检查 run.json 的 sky、cut、样本和 seed。相机命名见 scenes/v3/direction.py。S35、S37 用相同种子。最后一项参数使 S37 启用独立几何雪通道及深度遮挡。分析数据只供定位，不代替看图。

```bash
scripts/cloud.sh scripts/cinema.py build/new-sun A B2 D Axis Water --sky Sun --id S34 --test 1 --land 1
scripts/cloud.sh scripts/cinema.py build/new-snow A B2 --sky Squall --id S37 --test 1 --land 1 --flakes 1.68 --snow-layer
scripts/cloud.sh scripts/compare_snow.py evidence/v3/S36 evidence/v3/S35 evidence/v3/S37
```

### 运镜与审片扩展环境

保持主渲染环境 numpy 1.26.4。云端运行 `scripts/setup-cloud.sh S30` 后，运镜检查另需系统 FFmpeg、ffprobe 和项目虚拟环境里的 `opencv-python-headless==4.11.0.86`。安装方式为 `UV_CACHE_DIR="$PWD/build/cache" UV_SYSTEM_CERTS=true uv pip install --python .venv/bin/python numpy==1.26.4 opencv-python-headless==4.11.0.86`。该工具只分析实际视频。光流及亮度残差用于挑选复查时刻，不生成或替换帧。

# 远程接续 · V2.0

**V3.0 先看[当前进度](../PROJECT_STATE.md)与[总纲](roadmap.md)**。下列 V2.0 和 V1.1 只保留旧版复开步骤，等待确认与旧阶段顺序已失效。

<a name="cloud-v2"></a>

## Codex Cloud 复开已保存的宫城

2026-12-15。请先核实执行器由平台标记为 cloud、状态为 running / connected，当前观察有效，且环境标识匹配。以下仅限已获授权的云端 Linux。上一轮 GitHub 托管作业另有身份校验，切勿在云端伪装运行器。当时的制作分支为 `codex/snow-courtyard`，当前入口见[本页开头](#远程接续--v30)。

1. **原件与工具**　进入功能分支的仓库根目录。用原清单固定的 Git 对象和 SHA-256 恢复到忽略目录 checkpoints。短名 S03 会同时取回灰模与白昼，只需一份可写 S03-day。保留已编辑的副本，校验不符时先改用独立文件名。匹配版本的环境已经可用时直接复用 Python。云端系统 Blender 4.3.2 与此处的 bpy 是独立的。

```bash
set -eu
python3 scripts/restore.py S02 S03 S04 S05
# 仅在还没有对应环境时安装
tools=$(mktemp -d)
export UV_CACHE_DIR="$tools/cache" UV_PYTHON_INSTALL_DIR="$tools/python" UV_PYTHON_BIN_DIR="$tools/bin"
export UV_SYSTEM_CERTS=true UV_HTTP_TIMEOUT=160
uv venv --python 3.11 "$tools/bpy45"
py="$tools/bpy45/bin/python"
uv pip install --python "$py" 'bpy==4.5.17'
"$py" -c "import bpy; print(bpy.app.version_string, bpy.app.build_hash)"
```

2. **复渲入口**　版本应为 4.5.17 LTS，实测构建 2f5ec98689b8。按需要选取下列命令，输出目录必须新建。复渲器按原版的 frames.json 选用原相机和采样，显式切换该版的距离雾。S04 原件默认相机是 C，存的却是 A 雾距。S05 开启雪幕只需选 A-snow 或 A-snow-HD。所有切换均限内存，不改原件。

```bash
mkdir -p build
out=$(mktemp -d build/replay.XXXXXX)
export XDG_CONFIG_HOME="$PWD/$out/config" XDG_CACHE_HOME="$PWD/$out/cache"
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
"$py" -c 'import bpy,runpy,pathlib
bpy.ops.wm.open_mainfile(filepath=str(pathlib.Path("checkpoints/S02.blend").resolve()),load_ui=False,use_scripts=False)
s=bpy.context.scene
s.render.threads_mode="FIXED"
s.render.threads=4
runpy.run_path("scripts/render.py")' -- --device CPU --width 320 --samples 2 --frame 1 --output "$out/S02"
"$py" scripts/replay.py S03 A B C A-day B-day --out "$out/S03"
"$py" scripts/replay.py S03 C-day --out "$out/S03-extra"
"$py" scripts/replay.py S04 A B C-day --out "$out/S04"
"$py" scripts/replay.py S05 A B2 C A-day B2-day C-day A-snow --out "$out/S05"
"$py" scripts/replay.py S05 A-day --clear --out "$out/S05-clear"
"$py" scripts/measure_palace.py --out "$out/geometry.json"
```

3. **读取和验证**　逐张检查 PNG 与同目录 JSONL。新增 S03 C-day 用原 C 的姿态和原版白昼预设，S05 A-clear 只在内存停用合成雾及飘雪。检查雾效单一变量时与 A-day 配对。灰模量测只读已核验的工程。归档的 CSV 逐行对应 PNG，RGB 差异的参考路径以原归档 60039eb 为基准，S02 对照取自 5e67ac2 的旧 CPU 探针。

```bash
git fetch --no-tags origin refs/heads/codex/s03-evidence
archive=$(mktemp -d)
git archive 8df72d1def355945e7295cd3b6973f9251a9011c evidence/remote/cloud-20261215 > "$archive/pack.tar"
tar -xf "$archive/pack.tar" -C "$archive"
( cd "$archive/evidence/remote/cloud-20261215" && sha256sum -c SHA256SUMS )
```

[此次实测](imperial-review.md#cloud-v2) · [格窗实验](assets.md#window-v2)。本轮已独立检出、恢复、复渲 A-clear，并对证据目录的 38 项内容核验 SHA-256。原工程见 [S02](checkpoints.json) 与 [S03 至 S05](imperial-checkpoints.json)。用户尚未确认方向，不进入下一轮。

## 以下为 V1.1 GitHub 托管作业的历史交接

先读 [AGENTS.md](../AGENTS.md)、[阶段进度](roadmap.md)、[创作方向](vision.md)与[本次评审](imperial-review.md)。此前的[交接说明 V1.0](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/6f3490eb1c072a12212abee78f45fedd069b9b59/docs/handoff.md)留档。

**位置与权限**　桌面会话的执行器标识为 local。本机只用于轻量文本交接、Git 和原样读取证据。用户明确授权本公开仓库在功能分支触发免费 GitHub 托管标准 Ubuntu 运行器。[计费说明](https://docs.github.com/en/billing/concepts/product-billing/github-actions)。不使用付费机型、计费存储、部署或发包。无授权远端就停在交接点。Windows、WSL、本机容器不做制作计算或找登录入口。

## 从哪一版继续

- 当时的功能分支为 `codex/snow-courtyard`，见 [PR #1](https://github.com/cvcingcvc-code/-guanzhi-worlds/pull/1)。代码和精选图在功能分支，工程与原始记录在 codex/s03-evidence 的不同提交。每个作业生成独立目录。见[逐版清单](imperial-checkpoints.json)。S00 至 S02 仍在[原分支](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints)。
- **P1 已通过**。[作业](https://github.com/cvcingcvc-code/-guanzhi-worlds/actions/runs/49279570210)从[旧版清单](checkpoints.json)取回 S02 并实渲，检查了实图和第二份独立检出。S02 用户未验收。后续以万重宫阙的实图为准。
- [生成与渲染入口](../remote/palace.py)包含镜头和灰模设置。[场地](../scenes/imperial/precinct.py)管理桥、院、台阶、楼群分布。[殿身](../scenes/imperial/halls.py)与[屋顶](../scenes/imperial/vaulted.py)管理构件。[白昼](../scenes/imperial/daylight.py)控制色样、材质和分机位雾深。旧版的 [meshkit](../scenes/snow/meshkit.py) 与 [冬枝](../scenes/snow/garden.py)复用。直接修改旧脚本里的版本号不会出现新建筑。
- 编辑主工程时按集合选择。远景复用同一网格，改一个实例前按需将数据独立。分镜的距离雾参数写在 daylight.depth，手动换相机还须同步更换。S05-day 默认相机为 A，保存时雪幕关闭，当前无连续动画。需要实图验证的下一项见[进度表](roadmap.md)。

## 在获授权托管任务中恢复和复渲

[工作流](../.github/workflows/palace-study.yml)只接受本公开仓库指定功能分支对 remote/take.txt 或工作流自身的 push。运行器固定 ubuntu-24.04，核验 GITHUB_ACTIONS、RUNNER_ENVIRONMENT、仓库、分支和系统。不要在个人电脑仿造这些环境变量。每次从[准备脚本](../remote/setup.sh)记录资源并校验 Blender 4.5.17 Linux x64 的 SHA-256。依赖只有 Blender 内置 Python、Git、Bash 和运行器自带工具。检出后不保留 Git 凭据，只有最后的保存脚本显式接收本仓库临时令牌。

1. **取回原件**。在已核实的远端任务中，检出源码分支后，按下列方式读取指定版本。使用新目录防止覆盖。若仅希望查看成图，无需启动任何任务，直接打开[评审](imperial-review.md)。

```sh
set -eu
test "$RUNNER_ENVIRONMENT" = github-hosted
git fetch --no-tags --depth=1 origin fa2074e51b8294473fd8bc8b1c4ddbaeb83b0091
dir=$(mktemp -d)
rel=evidence/remote/49282493614-1
git archive FETCH_HEAD "$rel" | tar -x -C "$dir"
( cd "$dir/$rel" && sha256sum -c SHA256SUMS )
```

2. **精确复渲已有主机位**。同一作业中先核验 Blender 为 4.5.17，再读工程自身保存的 Cycles 参数。使用 CPU、4 线程和工程内的 A 相机，输出路径与原件分开。其他版本用清单中的 commit、路径及对应文件名替换。要重现 S05 高清飘雪静帧，开启 08 集合内三组带 weather 标记物体的渲染可见性和视图可见性，设 1920 × 1080 和 12 采样，保留 A 的雾值及种子。完整顺序见入口 take。

```sh
blender -b --factory-startup "$dir/$rel/S05-day.blend" -t 4 -o "$dir/recheck/####" -f 1
```

3. **从源码生成**。S05 以 008cf55c86b7ccbc97d2749e37aa7a1eb710ceda 为复现版本。在 GitHub 托管任务内，准备步骤结束后由 [run.sh](../remote/run.sh) 读取版本并调用后台 Blender。若需要在现有功能分支重放，保留 remote/take.txt 头两个字段 S05 pair，仅变更末尾试次标记后提交并推送。只想复开工程无需整批重跑。S04 以 6f4a2057cbb88939315ac16bc95ed22b36aefda3 为复现版本。旧 S04-day 保存时会继承 C 相机并使用 A 的雾值，出图脚本逐镜设定了对应雾深与机位，S05 已显式重置为 A。S03 的 grey 与 day 分别按清单中的冻结源码执行，day 脚本会先按哈希读回对应灰模。新实验须另立编号，保留旧源和结果。

4. **持久保存**。[save.sh](../remote/save.sh) 为本轮生成 SHA256SUMS，以独立 Git 索引在证据分支追加快照，普通推送后另行检出并校验。当前只适合小型压缩工程与有限审查帧。不要将高清帧序列或大量贴图写入 Git。对将来超过此范围的资源，先确认获授权的持久介质和成本。原始文件未完成移交验证前不可清理。

## 后续

优先解决评审中保留的问题。三幅静帧选定后再补横移和推进。在授权托管作业中核验 FFmpeg、ffprobe、NumPy 后再用 [编码](../scripts/encode.py)与[检查](../scripts/check_motion.py)入口。对连续段逐帧看穿插、闪烁、亮度、雪和速度。P2 验收后依次做 P3 雪景 Web、P4 江南。不要把旧工程关键帧当作新片的进度。每轮回写总纲。

## P6 · 回读与动态检查

```bash
scripts/setup-cloud.sh S30 S54
scripts/cloud.sh scripts/audit_frames.py evidence/v3/S53 evidence/v3/S54
scripts/cloud.sh scripts/motionqa.py checkpoints/S54.blend build/reopened-track.json
```

第三个参数指定新文件。核对 168 帧、11 个雪层和 7 秒。原始压缩文件和独立取回的 [S54](snapshots/S54.json) 都运行过最后一项，两个结果除工程文件 SHA-256 外一致。相机、雪、雾、日光、门窗光和主场景都在工程内。大图和连续段用 [take.py 与实片检查](motion.md)。此处开始使用 FFmpeg、ffprobe 与 OpenCV。

### Linux 包标记的已知差异

Debian x86_64 的 Python 3.11，uv 0.13.9。检查 `uv pip check` 返回 1，唯一提示为 bpy 的平台标签。2026-12-15 重新核对了 [PyPI 发布清单](https://pypi.org/pypi/bpy/4.5.17/json) 和[官方文件、安装后二进制与元数据摘要](bpy-4.5.17-linux.json)。官方文件名为 cp311，Requires-Python 要求 3.11，解包后 WHEEL 内部标记为 cp39。下载文件 SHA-256 与清单相符，当前虚拟环境的扩展、WHEEL、METADATA 三项都与原包按字节匹配。没有改包或降级 Python。保留这一检查警告。已用 3.11 的 bpy 核对版本与构建、复开、轨迹检查和 Cycles 实渲。

重复调用 uv 安装同一版本会因标签导致重复替换。脚本现在先核对四个库版本，再按需安装，之后实际导入并验证 Blender。不要在有渲染进程运行时升级或替换环境。首次安装需要 uv 的 Python 发行源与 PyPI 可访问。虚拟环境里还需要的系统字体见[素材清单](assets.md)。

### 御桥静帧与高度复核

恢复 [S95](snapshots/S95.json) 后，运行下列命令。E 是展示编号，沿用 S05 的 C 摄影机，主殿匾额为“承霁殿”。不要与 S82 的 C-lantern 轨道混淆。桥面为折线拟合的实体铺石，脚与衣摆的高度为命中点的竖直差，伞与发髻用最近面和伞杆轴线计算。灯、补光关联、雪层、人物、伞均保存在工程里。雪层为这个时刻单独生成，无后续运动。

```bash
python3 scripts/restore.py S95
scripts/cloud.sh scripts/bridgeqa.py checkpoints/S95.blend build/bridge-measure.json
scripts/cloud.sh scripts/plates.py checkpoints/S95.blend build/bridge-print --mode beauty --frame 84 --width 1920 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/bridge-print
```

按脚本重建可用 `scripts/cloud.sh scripts/arrival.py build/arrival C --id S95 --step 7 --light Dusk --width 640 --samples 4 --snow 1.536 --save`。此操作从还原的 S82 重新生成。带雪层的场景在此版本 Blender 退出时会报一个极小的内存块，见[连续拍摄说明](motion.md)。S95 复开后的鞋、伞、站位、画面范围与保存时按数值核对，详情见 [原测量](../evidence/v3/S95/bearing.json) 和 [复测](../evidence/v3/S95/recovered.json)。

### 江南与双机位短片交接

- J56、J57 依 J45 单跳复原。四线程、固定种子和镜头轨道都在工程内，执行 `python3 scripts/restore.py J56 J57`。常规出片入口为 `scripts/cloud.sh scripts/take.py checkpoints/J56.blend build/reel-J56 --width 1280 --samples 12 --bounces 3 --frames 82:87`，参数以实际采用的出片回执为准。再次运行同一配置、去掉 `--frames` 可续算余帧。
- 原仓库的免费托管执行器沿用相同入口。只处理明确选中的静帧或一段相邻镜头，不增加工作流、定时任务和付费资源。仅在指定公开仓库、功能分支、GitHub 托管 Ubuntu 上使用。GitHub 自带 Linux 包的调用方式是 blender 后台运行 `remote/still.py`，脚本会核对官方 Blender 包、版本、工程哈希。独立的稀疏检出仍复核全部本次文件。
- 原始序列只在计算节点和取回后的工作目录。短片转运用 `scripts/rgbclip.py` 给出 RGB 无损视频与每帧 RGB 哈希，编码前后的像素必须完全一致，检查帧序、源文件哈希、解码帧数及文件体积。仅用于交接，不供网页播放。先以真实 S85 的 82–87 帧测试，运行器同版编码工具生成 6,639,246 字节的片段，云端解码与原始 RGB 逐字节一致。二次取回不会重复写帧，错误来源和跨批覆盖均拒绝。
- 取回指定已完成片段可执行 `scripts/cloud.sh scripts/receive_clip.py 工程编号 运行编号 源提交哈希 build/reel-工程编号`。先查 Actions 来源，再校验文件清单和解码像素。取回的新 PNG 使用独立的压缩方式，哈希区分原始 PNG、RGB 像素、新 PNG。时间轴和渲染参数仍逐帧对应。交接回执在 evidence/motion/transfers。镜头出片后另查相机轨道、光流、材质锚点和时码。不要把压缩包字节数、取回耗时或试片速度当作完整渲染性能。
- 工具来源为 [imageio-ffmpeg 0.6.0](https://pypi.org/project/imageio-ffmpeg/0.6.0/) 的 Linux x86_64 轮包，哈希见 [remote/encoder.txt](../remote/encoder.txt)。包装库 BSD-2-Clause，内含的 FFmpeg 7.0.2 静态程序启用了 libx264rgb，按带 GPL 编码器的 [FFmpeg 许可](https://ffmpeg.org/legal.html)处理。仅在授权计算节点用作命令行工具，仓库不分发程序、轮包或库。

### 双景复核与网页构建

Codex Cloud 的环境草稿把 Python 包限制在项目虚拟环境内，只在生产分支已有 Web 清单且缺少模块时用锁文件装依赖。在含有 `web/package-lock.json` 的完整检出根目录按任务选择所需命令。无需新开工作树。现有模块不一致时先查版本、锁文件与运行中的测试，保留现场。

```bash
scripts/setup-cloud.sh S85 S55 S82 J133 J134 J83
scripts/cloud.sh scripts/audit_frames.py evidence/v3/S85 evidence/jiangnan/J134
scripts/cloud.sh scripts/bridge_review.py
scripts/setup-web.sh
npm --prefix web test
```

第二行核对中轴和新版听雨桥实拍图，第三行从试片日志复核 24 帧交集。Web 在 Node 24.22.3、系统 Chromium 156 与 g++ 14.2.0 的云容器中验证，TypeScript 5.9.3 的 Bundler 和 NodeNext 均实际导入类型。组件构建读取已交付的 GLB、WebP 与雁群数据，不用重新算三维。浏览器测试只监听环回地址。另见 [组件文档](../web/README.md)、[展示站](exhibition.md)。

### 六个 Web 镜头从已归档原件重建

复开相机、导出实际网格、作遮挡测试、减面和量化，最后把已核验的 Cycles 光照底图压成 WebP。保留光照样本能避开重新采样造成的微小 CPU 差异。云端项目根目录，安装步骤会跳过已经验证过的依赖。

```bash
scripts/setup-cloud.sh S85 S55 S82 J133 J134 J83
scripts/setup-web.sh
g++ -std=c++17 -O3 -fPIC -shared -Wall -Wextra -o build/visibility.so web/tools/visibility.cpp
scripts/cloud.sh web/tools/rebuild.py build/alternate
scripts/cloud.sh web/tools/rebuild.py build/alternate --verify
scripts/cloud.sh web/tools/pier_lookup.py build/alternate/meshes/J133 build/alternate/calibration.json
cmp build/alternate/calibration.json evidence/web/W75lookup/indirect.json
```

可在输出目录后列工程号只做选中的机位。若需重算光照，各组有独立的帧记录、相机和遮挡组清单。开始前留好原图。新光照若产生像素差须重新对照，不覆盖原有证据。

```bash
web/tools/relight.sh build/lights J133edge J133quay J133front J133sky J134 J134front J134quay J134sky J83 S55 S55front S82stone S82rail S85B
scripts/cloud.sh web/tools/rebuild.py build/recast --plates build/lights
```

在 W43 完成一次独立的六工程重建。第一次调用雁群对照脚本时把刚复制的发行目录当成计算中间目录，找不到它旁边的 flock.json。改从导出目录读姿态元数据，同时核对分发与导出二进制相同。在已完成的六组文件上用 `--verify` 独立再验，[49 项、12,502,250 字节全部一致](../evidence/web/rebuild/W43/check.json)。[雁行记录](../evidence/web/rebuild/W43/flight.json)复核 6,030 个顶点、168 帧五雁的位置及权重。第 84 帧最大顶点误差 0.039 毫米。结果仅涵盖使用现存光照底图、固定依赖和工具链的同机重建。

W53 再从六份已还原的场景、[新东廊与过桥](air.md)和归档的原始光照重建，含两张岸墙补层。完整导出和分开的 `--verify` 都返回 51/51。[12,602,940 字节逐项一致](../evidence/web/rebuild/W53/check.json)，合计含全部六个镜头、两档模型、光照与静帧和雁阵，不含 JS、CSS 和离线影片。[雁群的形变与轨迹](../evidence/web/rebuild/W53/flight.json)再次从 S85 导出。此后 W54、W55 只改取光算法，资源不变。保留 W43 的首次核对作为历史版本。

W80 用当前六份工程再跑一遍以上导出与验证。[51 项合计 12,618,794 字节](../evidence/web/rebuild/W80/check.json)，每项都与组件分发件相同。[J133](../evidence/web/rebuild/W80/J133.json) 用保留压顶石的桥层 J133edge 和移除整桥后的岸墙层 J133quay。[J134](../evidence/web/rebuild/W80/J134.json) 单独取光。左右偏移与两张向上偏移的 Cycles 局部图，经同一份新网格重新定位，[东廊的间接光采样表](../evidence/web/W75lookup/indirect.json)不变。[雁群复核](../evidence/web/rebuild/W80/flight.json)与 W53 一致。完整分发件的解压回读另见[独立包](../showcase/web/)。

## 当前十二个镜头文件的独立恢复

[镜头名、选帧、轨迹与恢复命令](../showcase/editable/)集中在一处。运行目录为仓库根目录。普通路径使用 Git 已有对象及按需取回的 `codex/s03-evidence` 历史。独立路径用 `scripts/edition.py --mirror` 指向一个单独的裸 Git 对象库。此轮根据提交、路径、对象编号和内容摘要分别验证两个完整基准文件和十二个镜头的存档。独立库的读取不走工作区原件。两个基准项目 S20 与 J45 只用于一次解差。

独立恢复目录下 [12 份可编辑文件](../showcase/editable/edition.json)共 2,398,871,858 字节。重开时不执行内嵌脚本，拒绝外部素材依赖和链接库。核对 Cycles、场景、相机、11 张 1920×1080 直出的签名与成像参数。S105P 使用保存时的压缩文件摘要，其他帧按原输入摘要查证。[第二次只读复验](../showcase/editable/poses.json)覆盖 6 × 168 个时间点。逐帧检查位置、朝向、焦距、对焦距离、曝光、帧率和连续帧号。先校验文件再检查参数。这一过程不对画面质量或用户验收下结论。解释器退出时的微量内存告警也记入镜头目录。

此组命令和稿件按 V3.0 保存。环境配置草稿第 4 版把同一套 Python、网页构建依赖、中文字体与文稿工具检查列入安装步骤。运行前确认仓库内可以找到 `scripts/edition.py` 和快照清单。制作期无需常驻进程。环境版本的发布与作品部署相互独立。

### 三维组件的连续访问测量

使用系统 Chromium 和锁文件安装的 Playwright，在已构建 `web/dist`、离线渲染和编码结束后，执行 [measure_release.sh](../web/tools/measure_release.sh)。每轮浏览器上下文独立。两种视口各跑三次，第二组交换顺序，最后强制 WebGL 轻量档另记一次，区分自动选择的路径和 SwiftShader。

```bash
web/tools/measure_release.sh build/measure-release
python3 web/tools/visit_report.py desktop build/recount.json build/measure-release/desktop{,2,3}.json
cmp build/recount.json build/measure-release/desktop-summary.json
```

[计算脚本](../web/tools/visit_report.py)重算首个可见像素的等待时间、连续 24 个间隔的帧率和第 95 百分位帧时。按资源计时记录，把三维资产、单独的静帧封面、所有响应传输量分开核对。回访若命中缓存，响应体尺寸仍存在，而传输量可以为零。不混用不同引擎、不同脚本、不同清单或重复的记录。仅在复核旧版本时加 `--historical`，历史结果不进入成片汇总。

## 从新环境取回放映和剪辑

在云端仓库根目录运行。只恢复四轨文件可直接使用[小型时间线归档](edit.md#原样恢复剪辑文件)。连同正式网页、四份制作工程、答辩与求职放映一起准备时用以下命令。需系统 Python 的 PyMuPDF、Pillow、Node.js 22 以上、npm、FFprobe、zstd 和 Git。用上面验证的工具版本才能逐位比较同一份制版结果。恢复已有媒体无需启动 Cycles。

~~~bash
scripts/reissue.sh build/rehydrate --prepare
python3 build/rehydrate/projection/serve.py
~~~

`--prepare` 安装缺少的网页依赖，校验 GLB 与贴图，生成 `web/exhibition/` 和放映目录，独立复开所需的三份拆件和 J149P 展板工程，组装剪辑目录。这里的放映目录供测试讲稿和同页交互。整站和完整 ZIP [另见交付](../showcase/delivery/)。只绑定环回地址，退出服务后可继续制包。

在无工作副本构建产物的独立目录用 `git archive` 取出已提交材料。首次手选归档缺少 `evidence/web/flock/flock.json`，构建明确报错。补取相同提交中跟踪的该项，使用 npm 锁文件重装依赖。另用独立对象库作为 Git 读取来源，取回 J45 与四个交付用工程。从已有 PDF 和讲稿重新生成 32 个放映页面，从五件原稿和七份媒体装配可移位的时间线。复核重建的展页、放映、剪辑三个目录与首次制作时各自的文件名和全部字节，均相同。普通恢复直接使用完整检出。不要删掉证据目录来减少检出体积。
