# 拍摄记录

全部时间为进程墙钟秒，峰值为该进程累计 RSS（MiB）。Python 为按 [requirements](../../scenes/dunhuang/requirements.txt) 建好的 3.11 解释器。报告以相应版本内的 `run.json`、`frames.jsonl` 为准。PNG 元数据带计时，图像重建对照解码像素。

| 版次 | 机位及帧 | 画幅 / 样本 / 最大反弹 | 秒 / 峰值 | 状态 |
|---|---|---|---|---|
| D00 | D0_probe 1 | 480×270 / 5 / 2 | 1.993 / 497.9 | 已保存再打开，独立重开 1.888 秒，两次 RGB 一致 |
| D01/a | A · 沙脊 108 | 640×360 / 4 / 2 | 2.918 / 608.0 | 已看 |
| D01/b | B · 崖前 108 | 同上 | 3.289 / 592.3 | 选为主镜 |
| D01/c | C · 仰视 108 | 同上 | 3.582 / 575.0 | 已看 |

```sh
for k in a b c; do
  python scripts/dunhuang.py clay-$k build/dunhuang/D01/$k --save --frames 108
done
```

灰模使用 Cycles CPU 四线程，种子 407，AgX Medium High Contrast，OpenImageDenoise。首次三张均成功。仅作为灰模实测，不外推为正式帧成本。

### D02–05

同 D01/b 设置。D02 先拍 108，再拍 1 和 216 帧，分别为 3.168、2.482、2.422 秒，峰值 668.8 MiB。D03、D04、D05 各拍 108 帧，分别 3.517、3.077、6.922 秒，峰值 666.4、661.4、664.7 MiB，墙钟含同时运行的轻量工作。无失帧。D04 复开后用 448 × 252、3 样连续拍 85–132，共 48 个不同 RGB，85.119 秒，峰值 551.2 MiB。转码后解码核对 24 fps、2 秒、48 帧。原序列只留在云端工作目录。

```sh
for i in 2 3 4 5; do
  frames=108
  if [ "$i" = 2 ]; then frames=108,1,216; fi
  python scripts/dunhuang.py clay-b$i build/dunhuang/D0$i --save --frames "$frames"
done
python scripts/dunhuang.py clay-b4 build/dunhuang/D04-track --blend build/dunhuang/D04/clay-b4.blend --width 448 --samples 3 --frames 85:132
ffmpeg -framerate 24 -start_number 85 -i build/dunhuang/D04-track/clay-b4-%04d.png -frames:v 48 -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart build/dunhuang/D04-track/rail.mp4
```
