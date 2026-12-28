# 云端接续

在授权云端确认 HTTPS 仓库、`git status -sb`、`git log -1`、`git ls-remote origin refs/heads/codex/millennium-dunhuang`、活动代理和帧进程。只在已有工作不受影响且可快进时更新。读取 [DUNHUANG-START](../../DUNHUANG-START.md)、[本卷状态](PROJECT_STATE.md)与[拍摄记录](RENDER_QUEUE.md)。不走双景快照和旧归档工作流。

## 首次重开

在仓库根按[本卷环境](PROJECT_STATE.md)准备 Python。D00 用 `--save` 保存并重开，随后用 `--blend` 另起进程写新目录。两个 RGB 摘要均为 `c7d683393e50f5f81c79c0e2af344aa6c5bdaae5411674791ce9503c7b4eda3c`。PNG 封装有时间差异。D04 从场景复开实拍连续段。早期试件与灰模可从各自源码重建，试拍工程只在云端 `build/dunhuang/`，未作永久归档。

未完成的帧段用原始 `.blend`、原参数、原目录配 `--blend` 重跑，完整帧会查摘要后跳过。若已有文件缺少回执，先独立查看，保留该目录，用新目录复拍缺少部分。不要将两种配置写在同一目录。

## 协作与正式工程

每一轮分别以 `python coordination/relay.py check --phase start` 与 `python coordination/relay.py check --phase end` 查询 GitHub。中断后先用 `--phase resume`，检查[在制与回执](../../coordination/README.md)。完整本分支历史有助于复核原任务添加提交及其父节点。不执行未审查的入站代码。仅本分支的普通推送可作为交接点。

[已打包工程](../../showcase/dunhuang/projects/README.md)在仓库中有对应的 SHA-256、活动相机轨迹采样与内容记录。先用 `python scripts/dunhuang_audit.py dunes night` 核对，再检查已存在的帧序列。每个拍摄目录有 .render.lock，1920 及更宽输出另用 .cycles.lock。以实际持锁进程为准，勿删锁。回执以临时文件原子替换。中断残留 .working.png 或缺回执的整帧会被保留并拦截，先独立解码复核、隔离无效文件，再补缺。

## 画中七景的恢复

先读[工程表](../../showcase/dunhuang/projects/README.md)，执行 `python scripts/dunhuang_restore.py catalogue`，在不重拍、不写回的情况下验七份工程文件和回执。2026-12-28 10:00 UTC 由 A0 再验。需要复开或从源码重建时按[归池月灯复验](RESTORE_TEST.md)分开目录做。每项渲染以目录、镜名、归档摘要、帧段、分辨率、采样、反弹和降噪组合为准。画外 night 与画内 dusk 均有版本 N04，必须用镜名。声音的浮点中间文件由[配乐与拟音复做](SCORE.md)恢复，随卷两份 48 kHz FLAC 与八段剪辑记录可直接比对。
