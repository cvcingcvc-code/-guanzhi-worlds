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
