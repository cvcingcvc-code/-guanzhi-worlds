# 观止·山河　万重宫阙 / 静帧复核

2026-12-15 · P2 · Codex Cloud。用户尚未验收，未改动建筑、镜头或材质原件。场景来自[原工程清单](https://github.com/cvcingcvc-code/-guanzhi-worlds/blob/60039ebb20aa70cf1d0d92b080fa42eea21c5b20/docs/imperial-checkpoints.json)。工具归档于 [a8a7290](https://github.com/cvcingcvc-code/-guanzhi-worlds/commit/a8a72902587765259120cb86bd74dc878b436509)。保存的参数与图像以本目录的原始记录为准。

[九页评审册](Guanzhi-Review.pdf) · [逐帧实测与归档对比](frames.csv) · [几何测量](geometry.json) · [总平面所用的屋坡边界](roof-bounds.json) · [校验清单](SHA256SUMS)

| 机位 | S03 灰模 | S03 白昼 | S05 灰模 | S05 白昼 |
|---|---|---|---|---|
| A | ![](S03/A.png) | ![](S03/A-day.png) | ![](S05/A.png) | ![](S05/A-day.png) |
| B → B2 | ![](S03/B.png) | ![](S03/B-day.png) | ![](S05/B2.png) | ![](S05/B2-day.png) |
| C | ![](S03/C.png) | ![](S03/C-day.png) | ![](S05/C.png) | ![](S05/C-day.png) |

[S02 复开小样](S02/0001.png) · [S04 同镜头 B](S04/B.png) · [S05 关闭雾和飘雪](S05/A-clear.png) · [开启雾与飘雪](S05/A-snow.png)

- S02 为 320 × 180 小样，其他均为 960 × 540，第 1 帧。S03 C 白昼和 S05 A 无雾是新增检查图，其他 16 张对照原档。同名文件按版本和子目录识别。B 与 B2 的位置不同，C 的焦距与位置也有改变。
- 各版本目录的 frames.jsonl 记录按进程顺序复渲的历史镜头，diagnostic.jsonl 为额外检查。RGB 误差按解码后的 8 位通道值求绝对差。独立检出再跑一次的 S05 A 无雾见 [independent.jsonl](independent.jsonl)，与首张无雾图逐像素一致，不另计入 18 张。
- [格窗](window/)为单独的 Sculta 与 Blender GLB 实验。video-probe.mp4 为 FFmpeg testsrc2 合成测试信号，用于验证编解码和逐帧读取，不是作品动画。
- 输入版本、许可、实测资源与复现命令见[功能分支](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/codex/snow-courtyard/docs)。PDF 封面用此前 S05 归档高清图，S02 暮色对照亦为原档。所有其余场景图来自这次云端复渲。
