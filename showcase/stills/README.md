# 主画面与辅助静帧

每个目录保存相机直接写出的 PNG、执行参数 run.json 与帧凭据 frames.jsonl。尺寸、帧号、位置、焦距、色彩管理、采样、反弹、耗时与 SHA-256 可查。图中的光影、天气和运动都来自实际场景。静帧与运镜输出分开。

## 雪落京华

### A · 万重宫阙

[下载 1920×1080 原图](snow/A/A-rise.png) · [原始参数](snow/A/run.json) · [可编辑 S59](../../docs/snapshots/S59.json)

![承霁殿主轴、三桥和临霄门](snow/A/A-rise.png)

S59 镜头第 84 帧，76.38 mm，f/8。40 样、4 次反弹，定格快门关闭运动模糊，保留场景原有薄雾。检查了主殿翼角、牌匾、三路台阶、中桥与侧墙。金瓦在山面与檐口断开露出，两段阴影把前门压低。两座前阙屋面的雪斑轮廓仍偏相似，正在另测风积。云端 4 核配额与其他作业并行，单帧墙钟时间约 999.81 秒，峰值 RSS 5236 MiB。

```bash
python3 scripts/restore.py S59
scripts/cloud.sh scripts/plates.py checkpoints/S59.blend build/axis --mode beauty --frame 84 --width 1920 --samples 40 --bounces 4 --no-blur
scripts/cloud.sh scripts/audit_frames.py build/axis
```

若要核对素模，将输出换至新目录，指定 `--mode clay`。该模式保留镜头、物体和光向，覆盖可见材质并换中性光，关闭合成、粒子和布光用的云影挡板。另有 `--mode clear` 保持材质和照明，关闭合成雾与飘雪。重算不覆盖原有输出，原工程保持不变。

### B · 雪过西城台

[下载 1920×1080 原图](snow/B/B-gallery.png) · [原始参数](snow/B/run.json) · [可编辑 S55](../../docs/snapshots/S55.json)

![转过城台看三桥与远殿](snow/B/B-gallery.png)

S55 第 84 帧，城墙从左下推向右上，暖窗收在中景。远山被压到很浅的灰蓝，皇城远处的屋面也因此失去一部分轮廓。镜头前雪片、背后的匾额和山花一起检查，靠近镜头的雪有沿风向的短尾，瓦当和暖窗没有被全屏雾盖住。为保留 B 轨道一致性，本张采用 S55 的雪形，后续的分屋调整只用于 A。

主场景 36 样、雪层 24 样、4 次反弹，采用动画快门。并行环境中墙钟时间 1186.825 秒，峰值 RSS 5170.8 MiB。Blender 进程在写图完成后退出时报告一个约 8 字节的未回收内存块。进程退出码正常，2,939,883 字节原图通过 PNG、尺寸、帧号与哈希验证。此记录未推断常驻内存表现。

```bash
python3 scripts/restore.py S55
scripts/cloud.sh scripts/plates.py checkpoints/S55.blend build/gallery --mode beauty --frame 84 --width 1920 --samples 36 --bounces 4
scripts/cloud.sh scripts/audit_frames.py build/gallery
```
