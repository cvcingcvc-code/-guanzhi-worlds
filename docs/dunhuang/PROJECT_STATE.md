# 第三卷 · 千年敦煌 · 一梦飞天

## 已按用户要求停止 · 2026-12-28 10:11 UTC

本节覆盖下方历史进度。A0 已停止渲染，A1、A4、A7 均已交还，未设自动运行。[暂停清单](../../coordination/production.json)保留工作，待用户重新启动。本地 Orca 未接入。本次基准为 `97ccac3`。下一次先按 [DUNHUANG-START](../../DUNHUANG-START.md)核对身份、远端、现有成果和实际进程，用 `python coordination/relay.py check --phase resume` 检查新任务。先恢复暂停项的占用，再领新单，防止重复。

**已保存**　[七个可编辑画中工程](../../showcase/dunhuang/projects/README.md)、[12.67 秒有声试剪](../../showcase/dunhuang/film/sketch.mp4)、[62 秒声音](SCORE.md)、四景交互阶段及[月灯恢复测试](RESTORE_TEST.md)。用户要的是进入敦煌壁画，山水、人物和楼阁保留矿彩与勾线。画外研究单列。完整 62 秒影片、高清套图、交互终版、制作短片与三卷作品集未完成。未获用户成片验收。

**下次从白鹿第 13 帧接续**　原生 R11 已有 23 帧，含 1–12、56、86–93、108、216，余 193 帧。第 12 帧写入回执后终止。实拍分辨率 1920×1080。原云端 `build/dunhuang/dailies/R11-Master` 若在，先查 23 组 SHA-256，确认无锁后用[原参数](RENDER_QUEUE.md)和 `--frames 1:216` 续拍，已核验帧会跳过。若只有 Git，先恢复[无损存档](RECOVERY.md#本次停机存档)。静帧可看[白鹿第 108 帧](../../evidence/dunhuang/dailies/R11-pause/river-0108.png)。

**尚未验收**　剪辑 `scripts/dunhuang_edit.py` 和 `scenes/dunhuang/cut.json` 已过七项基础测试，只有 R11 的 86–93 帧试编码成功。[八帧](../../evidence/dunhuang/checkpoint/R11-Sync02/picture.mp4)仅核格式，独立画音核验 `scripts/dunhuang_mastercheck.py` 中断。`scripts/dunhuang_cinema.py` 尚未跑。飞天着色实验 `scenes/dunhuang/flight_ink/` 仅草稿，未拍，仍使用 F19。Web W4 保持在工作树；W5 见[单独快照](../../evidence/dunhuang/checkpoint/W5.json)。后续完整七镜前先看[测时记录](INTERACTIVE.md)，纯软件三维行进不足 1 fps。

---

**现行主线 · 观众身处壁画**　用户于 08:37 UTC 明确采用画中人物、楼阁与山水共同活动的方向，并保留矿彩与勾线。见[创作方向](ART_DIRECTION.md)、[当前分工](AGENT_TASKS.md)、[云端任务占用](../../coordination/production.json)。以下按时间记录试拍。早期建筑与外景研究独立留存。

2026-12-28 07:26 UTC。Codex Cloud 首次接管，空工作区内检出指定分支，起点和远端同为 `e3d4134`。初始工作树干净，第三卷此前只有任务书。未发现已开渲染或遗留子任务，起点的 push、workflow_dispatch、pull_request 三类运行查询均空。已读根入口与 V4 分支规则。根进度留给旧作。

- D00 完成。云端 Python 3.11.18，bpy 4.5.17 LTS 构建 `2f5ec98689b8`，Cycles CPU。第一次保存再打开和第二个进程复开实渲，480 × 270 RGB 相同。见[原图](../../evidence/dunhuang/D00/probe-0001.png)、[首次](../../evidence/dunhuang/D00/frames.jsonl)及[复开](../../evidence/dunhuang/D00/reopened.jsonl)。
- [调度](AGENT_TASKS.md)已验证原生子代理。Orca 无可用接口。研究、地貌、人物与展示并行制作，尚未集成。A0 下一步比较三套灰模，选取景别，实拍运动。
- 仅内部制作验证。成片、交互、正式归档和用户验收均未完成。

```sh
uv venv --python 3.11 build/dh-env
uv pip install --python build/dh-env/bin/python -r scenes/dunhuang/requirements.txt
build/dh-env/bin/python scripts/dunhuang.py probe build/dunhuang/check00 --width 480 --samples 5 --save
build/dh-env/bin/python scripts/dunhuang.py probe build/dunhuang/check00b --width 480 --samples 5 --blend build/dunhuang/check00/probe.blend
```

已安装的本次环境在 `/workspace/dh-env/bin/python`。勿用系统 Blender 4.3.2 改写。旧的 `scripts/snapshot.py`、`scripts/cloud_clip.py` 及 `.github/workflows/palace-study.yml` 仍限定旧分支，不用于本卷。

## 07:33 UTC 更新

已核对远端 D00 `0000fc8` 和 D01 `a426479`。D01 三景和 D02–05 崖壁、楼层五轮均已打开实看。保留 D04 的侵蚀分布和 D05 的上密下疏。D04 已拍[两秒连续段](../../evidence/dunhuang/D04/track/rail.mp4)。[实图](VISUAL_REVIEW.md) · [命令](RENDER_QUEUE.md) · [恢复](RECOVERY.md) · [版本](CHANGELOG.md)。A0 继续单间近远试装。A1 沙漠、A4 人物、A7 展示正在各自工作区制作。

## 07:50 UTC 更新

已核对 D05 `7054f24`。新增[协作入口](../../coordination/README.md)和[在制登记](../../coordination/production.json)。开工、收工和恢复使用 `python coordination/relay.py check --phase start`、`end` 或 `resume`，先看队列再继续本卷任务。现有 A1、A4、A7 延续原分工。A0 已看 S06 驼队及 N04 回夜试帧、F11 离壁与 W04 窄屏拆解。S06 原生 1080p 试段在 `build/dunhuang/dailies/S06-balanced` 制作，先核对帧回执与活动进程。D06b 木构已出三机位，后续修正取景与材质。

## 07:55 UTC 更新

远端 `24988d7` 协作协议和 `33d9f5f` 单间、日夜沙丘已核对。A0 独立复开[两份全长可编辑工程](../../showcase/dunhuang/projects/README.md)，查外链、活动相机、动作和触地。归夜确认两处高差恢复 20.75 / 20.84 mm。日沙已进正式段，在同一目录查回执续跑。A1 继续月牙泉，A4 近手和披帛，A7 场景切换与加载。A0 继续 D07 单间复拍和整楼。

## 08:09 UTC 更新

已从远端复核 `f5f2962` 的 S06 先导证据、`f2b262c` 的 O09 完整工程及 `d33cf13` 的 D08 复验入口。D09 托座验证通过。A1 完成外景和 D9-R1 独立审查。A4 在 F18 对 288 帧运动复核，A7 测 WebGL 拆解。A0 已启动 D10 整景三帧，S06 正式段保持单实例。未收到协调单。试验与正式拍摄目录、参数均随轮次写入[拍摄记录](RENDER_QUEUE.md)。

## 08:23 UTC 更新

已核对远端 `e2299d2`，四份[已归档工程的实收字节](../../evidence/dunhuang/projects/remote.jsonl)吻合。D12–13 整楼已看，处理首帧远端岩坡。S06 已有 52 帧回执，包含选出的先导帧，单实例继续。A0 另开 E01 檐下低采样近拍，绘制原创三兔藻井。A1 做龛内七身，A4 复验 F19 动态试段，A7 轻量化核对。GitHub 开收工核查暂无外部请求。

## 08:34 UTC 更新

已核对 `bf263b1`、`b1f9d25`、`4d9701b` 的工程和证据。飞天工程 23,259,689 字节，GitHub 回读吻合。A0 独立复开 D15、E03 和供交互使用的轻量崖楼。S06 先导与正式共 67 帧以上，继续原进程。D15 第 10–33 帧已解码，E03 运动在拍。A0 制作双龛、四披与三兔藻井，A1 精修彩塑，A4 继续采集物体动作做拟音，A7 在实网页中复核崖楼。暂无本地协调端工单。

## 08:45 UTC 更新

`8dafaed` 的崖楼、风铎、轻量崖楼均已在 GitHub 回读。A0 已验证原有 E03m、C01。S06 保留原实例，已有 81 帧以上，不续排其他画外高清段。现按[画中路线](ART_DIRECTION.md)制作，M01、M02 和 R01b 已出图。后续 M1-A 先补画内云山、莲池生灵和台上群像，M1-L、M1-D、D8-W 同时进行。收件箱仍空。

## 09:06 UTC 更新

已核验 `4aead71` 的 Web 旧景资料和 `c728bec` 的近水矿色。R11 入画山水完成独立重建与复开，保留白鹿小试和正式工程，未标作用户验收。正在组装两班乐伎、反弹琵琶和过桥人物。A0 已识别 T02 骨动画异常并弃用，T03 完成新检查。保留原 S06 实例，已有 115 帧。收工和开工检查均无新单。本轮后继续 B04 近水、M06 大景和侧桥运镜。

## 09:28 UTC 更新

新片工程已复开 R11、B05、T05、P05，四支均有动段。舞者源码在 `7bef555`，T05 用 R13，桥 P05 出发时接 M07 池畔驻足的终姿。待核对跨镜变换。D4-F 五态、M1-S 现场声、D8-W 画内交互仍在独立执行，A0 负责大景、暮色和交付。S06 仍是唯一高清进程，完成后安排一次无并行负载的交互计时，再测画内原生帧。未收到本地协调端任务，分支上项目队列与外部任务分开。

## 09:52 UTC · 画中七景

[山水入画](../../showcase/dunhuang/projects/river.blend)、[双鸳莲开](../../showcase/dunhuang/projects/bloom.blend)、[池台飞鹤](../../showcase/dunhuang/projects/pond.blend)、[桥上供花](../../showcase/dunhuang/projects/procession.blend)、[反弹琵琶](../../showcase/dunhuang/projects/revel.blend)、[一梦飞天](../../showcase/dunhuang/projects/flight.blend)、[归池月灯](../../showcase/dunhuang/projects/dusk.blend)全部已在云端制成并复开，按 216、144、216、168、288、288、168 帧顺接。24 帧每秒，全片 1,488 帧。H02 配乐在合成，M08 环境与动作声已交回。D9-C 有时间检测工具与七支试片实测，M10 另拍 72 帧。N04 还有连拍在运行。M10 与 N04 同步后需从 GitHub 回读。尚未将整段原生 1080p、静帧、交互、拆解和作品集标成完成。

此前 S06 仍为唯一高清进程，已到约 190 帧，保留作制作资料。它完成后先留一次单独的浏览器计时，再开始画内镜头原生取样，优先核对 R11 水岸与白鹿。M1-A 模型的外部重复单先查工程记录与 Git，不另建同题资产。A0 与 A7 正在工作，A4 和 A1 已交回，无需用户建立新窗口。远端检查仍无任务。

## 10:01 UTC · 七镜回读、独立复做与有声试剪

基准 `1be5b2b`。七件画内工程从 GitHub 原始字节回读均通过。D9-M 从源码重建 N04 的[独立检查](RESTORE_TEST.md)通过，D9-H 已复听。[原创配乐、混合与试剪](SCORE.md)共用 62 秒时间表。试剪用八段低分辨率运动片，已解码并抽帧。L02 题签暂选。正式原生画面、剪辑、套图和成套展示仍在制作。画外 S06 保留且仍是唯一高清作业，已过 200 帧。下一项为 A7 单独计时、A0 原生镜头试拍。A1 与 A4 已交回。
