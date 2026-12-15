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
