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

## 本次停机存档

2026-12-28 用户叫停。仅在用户重新启动后于授权云端恢复。现有目录优先，勿重复生成。

- [R11 的 23 帧](../../evidence/dunhuang/dailies/R11-pause/index.json)按帧号排序，`rgb.mkv` 是无损 H.264 RGB 检查点，含预拍的不连续帧。已逐张解码核对 RGB SHA-256。原始 PNG 与回执仍在制作机。如云端目录丢失，先验证 MKV 整体摘要，用 FFmpeg 按 `-f rawvideo -pix_fmt rgb24` 依次取 1920×1080×3 字节，按 index.json 中的帧号和 frames.jsonl 中的 rgb 核验。另起制作目录重封无损 RGB PNG，二次解码验证像素，在新目录的回执副本中只更新 PNG 文件 sha256，保留原回执、帧号、机位、耗时、像素摘要和 run.json，注明重封。严禁用新摘要覆盖不相符的像素。
- [W5 草稿包](../../evidence/dunhuang/checkpoint/W5.zip)以 97ccac3 为底。内部 16 个源码文件和曲桥的 book.json、原始与取整 GLB 逐项回读过，[清单](../../evidence/dunhuang/checkpoint/W5.json)列出 SHA-256。仅在独立暂存目录核验后比较和选择合入，避免覆盖新改动。还未编译，曲桥未完成压缩校验，暮池、飞天未导出。W4 仍为已验工作版本。
- [S06](../../evidence/dunhuang/dailies/S06/inspection.json) 在改变主线前开始，216 帧完整，Git 保存 768×432 预览和逐帧回执，原生画外序列仅存在制作机。
