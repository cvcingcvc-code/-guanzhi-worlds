# P1 远程恢复与 S03 重设计交接

先读[进度与验收清单](roadmap.md)及[创作方向](vision.md)。**S02 用户未验收，保留对照。** 完成恢复只能证明旧工程可用。旧版关于优先修枝的建议已被最新反馈取代。

## 给云端任务的指令

> 仅在核实后的 Codex Cloud 或用户已授权的远端工作。检出 https://github.com/cvcingcvc-code/-guanzhi-worlds 的 codex/snow-courtyard 最新提交，先读 AGENTS.md、docs/roadmap.md 和 docs/vision.md。按 docs/handoff.md 做 P1，验证真实执行器、S02 校验与复开、小图实渲、读图和持久保存。S02 用户未验收，保留对照。P1 通过后，独立制作 S03 宫门与主画面灰模，先验证前后两层空间、建筑比例和偏轴取景，保留旧审查机位。首轮五次中已用两次。保存真实对照与取舍，每轮结束更新进度。按 P2 雪景、P3 雪景 Web 原型、P4 江南的顺序推进。禁止回退本机、新增付费、合并、公开部署或发 npm 包。远端不可用时止于交接。

## 交接点

此前命令执行器是本机，桌面会话 hostId 为 local，Windows 本地固定盘上的 Blender 4.5.17 LTS 进程与渲染日志相符。主机 i7-9750H、系统可见内存约 7.8 GiB，检查时约 0.72 GiB 可用。GPU 为 6 GiB GTX 1660 Ti Max-Q。已有两次视觉修改。用户更新执行要求前已发出 S02 任务，结束后停止本机制作。未做云端渲染验证，不能把这些数据外推到云端。

仓库最初为空。main 仅初始化说明，起点 88a19a0。源码和进度在 codex/snow-courtyard，S02 生成代码对应 ba7f7a7。快照分支 codex/snow-checkpoints 固定在 [449909e](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints)。[清单](checkpoints.json)列出每个工程的来源、大小、Git 对象和 SHA-256。不要覆盖快照。

## 仅在核实后的远程终端执行

1. 先由云端任务界面或执行器信息确认这是获授权的远端。记录机器类型、CPU 核数与配额、内存上限、磁盘、GPU、工具和网络。只看到 Linux 或显卡不能证明是远程。先检查现有检出和未提交内容。下面的命令用于全新远端工作区。

```sh
git clone --single-branch --branch codex/snow-courtyard https://github.com/cvcingcvc-code/-guanzhi-worlds.git guanzhi
cd guanzhi
git status -sb
git rev-parse HEAD
git ls-remote origin refs/heads/codex/snow-courtyard
python3 scripts/restore.py S02
```

恢复入口只读固定快照并校验，已有文件不符时拒绝覆盖。若仓库读取受限，使用已授权的 GitHub 连接。也可从[固定地址](https://raw.githubusercontent.com/cvcingcvc-code/-guanzhi-worlds/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints/S02.blend)获取文件，按清单校验后放到 checkpoints/S02.blend。

2. 优先用 Blender 4.5.17 LTS，[依赖与校验](assets.md)。先做小尺寸测试。本机旧记录的 [320 × 180 探针](../evidence/probe/probe.json)只验证过简单立方体保存、重开及 CUDA 渲染。远程可直接用小尺寸 S02 完成更有意义的复开检查。

```sh
blender --version
blender -b --factory-startup checkpoints/S02.blend -t 4 --python-exit-code 1 -P scripts/render.py -- --device CPU --width 320 --samples 2 --output build/remote-probe
```

打开 build/remote-probe/0001.png，检查灯、门窗、屋雪、丢失的资源、材质和构图，再读 frames.jsonl。若有经核实的 CUDA 设备，可用 --device CUDA 另测。CPU 预览仍太重时，进一步降低采样或分辨率并记录实测。不要自动租卡或回到用户电脑。以上是远程操作说明，非运行结果。

P1 完成前，把工程、PNG、参数和环境记录存到获授权的持久位置，重新取回并对照校验值。记录位置、提交和可读性，更新 [P1 清单](roadmap.md)。缺任一项就注明待验证。

3. **进入 P2 后独立做 S03**。保留 S00 至 S02 与固定机位。另建版本，重新设计主门体量和前后空间，安排偏轴取景。先交低清灰模，旧机位对照与新构图分开展示。旧生成逻辑只改 revision 仍会得到旧设计。

下列命令仅示意远端接好新版生成逻辑、设置 S03 版本号和审查相机后如何出图。当前代码尚未实现新版。生成入口会清空进程中的当前场景并写入 build/版本号.blend，使用独立后台进程并避免覆盖已有工程。

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/build.py
blender -b --factory-startup build/S03.blend --python-exit-code 1 -P scripts/render.py -- --device CPU --width 960 --samples 12 --camera Main --frame 1 --output build/S03-review
```

用原 Main 相机比较新旧建筑，另存偏轴镜头，注明机位、光照与灰模材质差异。更换设备时在同一远端先重渲 S02，保留已有的本机对照图。--clear 会同时关空中雪与合成雾，当前没有显著泛光节点，所以该图仅作结构检查。Main 首图目标 1920 × 1080，Gallery 看侧向和梁架，Threshold 看门灯与窗格。先验收三张图。运动预览先做少量连续帧，实测后决定分辨率和采样，再按顺序渲染。

4. 渲染器支持 --frame 1 --last 144 --resume，默认逐帧。不同设置使用不同输出目录。脚本的续跑检查只查 PNG 末尾标志，不能代替验片。实际帧数和 fps 要与编码参数一致。示例按现有工程 144 帧、24 fps。

```sh
python3 scripts/encode.py build/take previews/snow.mp4 --fps 24 --count 144
python3 scripts/check_motion.py previews/snow.mp4 build/motion.json
```

检查编码文件是否完整解码，回看开头、中间、结尾及亮度突变点的连续片段。留意树枝穿插、檐铃和窗格闪烁、近雪跳变、亮度与速度。统计量只用于定位。汇总 1 主图、2 辅图和 6 至 10 秒样片，记录验收结论。通过后先做 P3 雪景 Web 原型，再到 P4 江南补水线、船行与波纹连续性检查。保留[原评审规则](brief.md)，收尾回写[执行总纲](roadmap.md)。
