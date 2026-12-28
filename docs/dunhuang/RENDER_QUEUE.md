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

### D06 · 单间起版

组内 D06b，源码以首次包含 `joinery.py` 的本分支提交为准。各场单独保存复开，800 × 450，5 样，2 反弹，3 线程，第 1 帧。joinery 11.288 秒 / 787.8 MiB，bay 19.935 秒 / 779.1 MiB，bay-near 19.588 秒 / 793.6 MiB。[回执与原图](../../evidence/dunhuang/D06/)。先前仅保存失败的签名测试不计帧。

```sh
for shot in joinery bay bay-near; do
  python scripts/dunhuang.py "$shot" "build/dunhuang/D06b/$shot" --save --width 800 --samples 5 --threads 3
done
```

### 日沙与归夜

详见[逐版](LANDSCAPE.md)。S06 在 `build/dunhuang/dailies/S06-motion` 以 448 × 252、3 样、2 反弹、平衡去噪实拍 97–120。N04 已试 1 / 60 / 130 / 216。A0 在同一 S06 工程上先试 108 帧，随后在原生 1920 × 1080、6 样、2 反弹、平衡去噪目录先拍 1、216、97–104，用原参数复核 108，再决定是否续拍，不重算已核帧。

07:51 UTC。A0 实看连续 97–104 窗口的驼首、鞍毯、牵绳与近侧四肢，动作连续，细缰边缘仍有颗粒。11 帧实测合计 383.228 秒，均值 34.839 秒，峰值约 2159 MiB。预计余下 205 帧约 1 小时 59 分，负载变化时调整。内存充足，未开第二个重渲染。07:51:39 启动，日志明确跳过已验证的 11 帧后从第 2 帧补起。两个互斥锁均实测拒绝第二次占用。正式段尚在进行。

```sh
python scripts/dunhuang.py dunes build/dunhuang/dailies/S06-balanced --blend showcase/dunhuang/projects/dunes.blend --width 1920 --samples 6 --bounces 2 --film --frames 1:216
```

原始 S06 与随卷保存的工程相同。只在确认无活动进程后使用该行续跑。

### D07

相同 800 × 450、5 样、2 反弹、1 帧。D06 的近远相机保持，孤件 36 mm。将上面的目录改成 D07 并用 1 线程，系统低优先级让位正式出片。bay-near 212.766 秒、832.8 MiB，joinery 54.878 秒、828.2 MiB，bay 136.613 秒、841.9 MiB。与多项云端工作交错，墙钟不能直接推算独占耗时。三张均已看。[原图、相机和回执](../../evidence/dunhuang/D07/)。

[日沙先导 11 帧](../../evidence/dunhuang/production/S06/pilot.jsonl)与[第 108 帧原图](../../evidence/dunhuang/production/S06/dunes-0108.png)已单独提取，影片仍沿用同一批原始帧。

### D08

同 D07 出图参数，1 线程。joinery 31.889 秒 / 819.5 MiB，bay-near 131.063 秒 / 848.7 MiB，bay 77.533 秒 / 850.6 MiB。程式和[记录](../../evidence/dunhuang/D08/)对应首次含本段的提交。近机 49 mm 保持，全景收为 31.2 mm。已审。独立层间检查[少一组接触](../../evidence/dunhuang/D08/joinery/contacts.json)，修复后重验。

### D09

同 D08 的尺寸、取景和采样，第 1 帧。joinery 36.553 秒 / 832.6 MiB，bay-near 75.989 秒 / 832.8 MiB。已复开、看图并检测两次装配，D08 预期失败，D09 通过。

```sh
python -m scenes.dunhuang.assembly_check build/dunhuang/D09/joinery/joinery.blend
```

### D10

```sh
python scripts/dunhuang.py cliff build/dunhuang/D10/cliff --save --preview --width 640 --samples 4 --bounces 2 --threads 1 --frames 108,1,216
```

B · 千窟，28 mm，固定首、中、尾构图比较。108、1、216 帧实测 49.046、41.640、61.499 秒，最高 984.5 MiB，含低优先级并发等候。该版只作[问题对照](../../evidence/dunhuang/D10/)，未排全段。

### D11 与 J10

D11 沿用 D10 命令、帧号、镜位与光线，另用 D11 输出目录。108、1、216 帧实测 90.265、75.104、46.283 秒，最高 990.2 MiB。[拍摄记录](../../evidence/dunhuang/D11/)。本轮中段有其他小样与测试同时执行。J10 是 D09 明间同位复拍，800 × 450、5 样、2 反弹、1 线程，50.760 秒，峰值 825.7 MiB。另从随卷 .blend 独立复验八层与瓦壳。

### D12–13

相同的 B · 千窟，28 mm。D12 第 108 和 216 帧 41.165 / 43.758 秒，最高 778.9 MiB。D13 第 108、1、216 帧 38.649 / 32.189 / 56.019 秒，峰值 921.4 MiB。均已看。单线程小样，低优先级和正式日沙同机。换光前后耗时还受并发影响。

```sh
python scripts/dunhuang.py cliff build/dunhuang/D12/cliff --save --preview --width 640 --samples 4 --bounces 2 --threads 1 --frames 108,216
python scripts/dunhuang.py cliff build/dunhuang/D13/cliff --save --width 640 --samples 4 --bounces 2 --threads 1 --frames 108,1,216
```

[D12 回执](../../evidence/dunhuang/D12/frames.jsonl) · [D13 回执](../../evidence/dunhuang/D13/frames.jsonl) · [D13 工程摘要](../../evidence/dunhuang/D13/run.json)

### F19 预演

飞天终选动作 288 帧，核对静帧 1、60、85、100、145、288，另拍第 16–63、78–93、248–279 帧。24 fps，320 × 180，2 样，2 反弹，2 线程，共 96 帧，实渲合计 294.837 秒。A0 复开随卷工程并另行解码试片。三段均为测试，正式原生 1080p 尚未开渲。[离壁](../../evidence/dunhuang/flight/depart.mp4) · [降腕](../../evidence/dunhuang/flight/pass.mp4) · [归壁](../../evidence/dunhuang/flight/return.mp4) · [复现](FLIGHT.md)。

### D14 与 E01

D14 延用 D13 命令，输出目录改为 D14，帧顺序 1、108、216。三帧实测 66.357 / 21.952 / 30.120 秒，最高 931.2 MiB。[回执](../../evidence/dunhuang/D14/frames.jsonl)。E01 风铎 53 mm，60、1、120 帧实测 48.405 / 31.039 / 43.526 秒，峰值 650.2 MiB。均已看，E01 碰撞与底边测试如预期返回非零。

```sh
python scripts/dunhuang.py eaves build/dunhuang/E01/eaves --save --preview --width 640 --samples 4 --bounces 2 --threads 1 --frames 60,1,120
python -m scenes.dunhuang.bell_check build/dunhuang/E01/eaves/eaves.blend --record build/dunhuang/E01/bell.json
```

### E02、E03 与 D15

E02 用 E01 的预演参数，帧序 112、60、1、120，实测 42.040 / 49.687 / 67.857 / 62.592 秒，峰值 649.0 MiB。E03 去掉 `--preview`，顺序 60、112、1、120，实测 40.693 / 39.059 / 63.169 / 43.165 秒，峰值 1,083.3 MiB。[前](../../evidence/dunhuang/E02/) · [后](../../evidence/dunhuang/E03/)。D15 实测首中尾耗时 20.663 / 5.241 / 5.838 秒，短段 240.115 秒，峰值 738.1 MiB。24 帧以 BT.709、H.264 CRF 14 编码，回读 352 × 198、24/1、1 秒。

```sh
python scripts/dunhuang.py eaves build/dunhuang/E02/eaves --save --preview --width 640 --samples 4 --bounces 2 --threads 1 --frames 112,60,1,120
python scripts/dunhuang.py eaves build/dunhuang/E03/eaves --save --width 640 --samples 4 --bounces 2 --threads 1 --frames 60,112,1,120
python scripts/dunhuang.py cliff build/dunhuang/D15/cliff --save --width 352 --samples 2 --bounces 2 --film --threads 1 --frames 1,108,216,10:33
python scripts/dunhuang_proxy.py build/dunhuang/D15-web
```

最后一项只创建 GLB 导出用工程。正式渲染入口会拒绝带有 `dh_geometry_proxy` 标记的输入。

### 画外研究完结和画内首稿

E03m 直接用随卷风铎，352 × 198、2 样、2 反弹、1 线程、film。第 7–30 和 65–72 共 32 帧实测 261.597 秒，峰值 801.6 MiB。两段独立回读 24、8 帧，[原速](../../evidence/dunhuang/E03/motion/)。C01 用周边合景时的彩塑版本，保留[与 P10 的差异](../../evidence/dunhuang/C01/P10-to-C01.diff)、两套已复开的 .blend 和[帧记录](../../evidence/dunhuang/C01/)。第 72、1、144、108 帧实测合计 168.175 和 198.212 秒，最高 774.3 和 786.8 MiB。M01 第 108 帧 32.648 秒，峰值 712.5 MiB。下列为拍摄时参数，已有文件时先查记录。

```sh
python scripts/dunhuang.py eaves build/dunhuang/E03m/eaves --blend showcase/dunhuang/projects/eaves.blend --width 352 --samples 2 --bounces 2 --film --threads 1 --frames 7:30,65:72
for s in shrine lotus
do
    python scripts/dunhuang.py "$s" build/dunhuang/C01/"$s" --save --preview --width 608 --samples 4 --bounces 2 --threads 1 --frames 72,1,144,108
done
python scripts/dunhuang.py pond build/dunhuang/within/M01/pond --save --preview --width 768 --samples 3 --bounces 1 --threads 1 --frames 108
```

### M02

```sh
python scripts/dunhuang.py pond build/dunhuang/within/M02/pond --save --preview --width 768 --samples 4 --bounces 1 --threads 1 --frames 108,1,216
```

同样的 768 × 432 试拍。Std 色彩映射、关闭降噪，画内材质以手工色阶、墨线几何与少量反射为主。三帧 4.057、3.014、3.489 秒，峰值 540.8 MiB。与 M01 机位、采样和材质都不同，不能据此推断只关掉降噪能省多少时间。

## M03、M04 · 云山与双游

逐次用 M02 同一命令，仅换输出 `build/dunhuang/within/M03/pond` 与 `M04/pond`。保留各自工程回执和精选原帧。M03 可从 M04 源码略去 `birds.swim` 复作，M04 加两只鸳鸯。均从独立压缩工程复开，单线程 Cycles CPU。按 108、1、216 帧顺序，前者为 8.489、9.776、4.208 秒，峰值 575.0 MiB，后者为 8.055、10.891、14.701 秒，峰值 568.6 MiB。有单独旧片和角色、山水试作并行，不能用这些数直接乘高清帧数。

## B01、B02、M05 · 水底机位与鹤群

```sh
python scripts/dunhuang.py bloom build/dunhuang/within/B02/bloom --save --preview --width 672 --samples 4 --bounces 1 --threads 1 --frames 1,72,144,36,108
python scripts/dunhuang.py pond build/dunhuang/within/M05/pond --save --preview --width 768 --samples 4 --bounces 1 --threads 1 --frames 108,48,72,145,1,216
```

B01 是同样命令换输出，保留工作区 `build/dunhuang/within/B01/src` 原稿便于比较。B01 每帧 7.206–9.045 秒，峰值 579.7 MiB。B02 每帧 3.307–8.73 秒，579.1 MiB。M05 每帧 5.615–10.988 秒，577.4 MiB。帧收据含每张的实际焦距、机位与耗时。两路共用 M05 提交的 `within`，正式片尚未入队。

## B03 · 颜料与露珠

```sh
python scripts/dunhuang.py bloom build/dunhuang/within/B03/bloom --save --preview --width 672 --samples 4 --bounces 1 --threads 1 --frames 1,72,144,36,108,62,88
```

[复开实收](../../evidence/dunhuang/within/B03/frames.jsonl)。每帧 9.139–13.917 秒，峰值 591.2 MiB。首尾焦距 43 和 65 mm，中途 39 和 48 mm。

## R11 · 白鹿定稿复验

```sh
python scripts/dunhuang.py river build/dunhuang/master/R11/river --save --width 800 --samples 7 --bounces 0 --threads 1 --frames 1,108,216
python scripts/dunhuang_audit.py river
python -m scenes.dunhuang.river.audit showcase/dunhuang/projects/river.blend
```

A1 的 13 次试拍见[山水记录](RIVER.md)。A0 从同一组源码在独立目录使用出片入口，得到 [800 像素复验](../../evidence/dunhuang/master/R11/river-0108.png) 和[出片工程](../../showcase/dunhuang/projects/river.blend)。三帧 10.047、6.48、6.363 秒，峰值 594.2 MiB。原试拍与复建文件的保存分辨率和附加属性不同，分别保留摘要。两次的物件、网格、顶点、材质、动作数量以及三帧的机位、欧拉角、焦距和对焦距离逐值相同。A0 再从归档文件检查全段白鹿、固定机位范围和曲流，见[复验数据](../../evidence/dunhuang/projects/river-contact.json)。正式段待 S06 结束后分开测成本。

## B04 和 B05 · 同角度水面与 65–88 连拍

```sh
python scripts/dunhuang.py bloom build/dunhuang/within/B04/bloom --save --preview --width 672 --samples 4 --bounces 1 --threads 1 --frames 62,88,1,144,72,108,36
python scripts/dunhuang.py bloom build/dunhuang/within/B05/bloom --save --width 672 --samples 4 --bounces 1 --threads 1 --frames 1,62,88,144,72,108,36
python scripts/dunhuang.py bloom build/dunhuang/motion/B05 --blend showcase/dunhuang/projects/bloom.blend --frames 65:88 --width 448 --samples 4 --bounces 1 --threads 1 --film
python scripts/dunhuang_review.py build/dunhuang/motion/B05 build/dunhuang/inspect/B05-new --project showcase/dunhuang/projects/bloom.blend --proof 448 --thumbs 24
```

B04 4.308–14.81 秒，峰值 594.6 MiB。B05 加密水面，调抬镜曲线，同尺寸同样本对角度复看，5.238–15.619 秒，峰值 700.2 MiB。两次新建时角度、周边荷叶和池面网格稍有差异。B05 连拍[原始回执](../../evidence/dunhuang/within/B05/motion/frames.jsonl)与[解码记录](../../evidence/dunhuang/within/B05/motion/inspection.json)来自原件，入库前对比字节。144 帧原生画幅尚未拍完。

## 桥与水台 · M06、P01–05、T01–05

以下均在本分支的云端根目录运行。M06 为 pond，其余 P 是 procession、T 是 revel。全套试拍的[基线与模块索引](../../evidence/dunhuang/within/sources-stage.json)和[源快照](../../evidence/dunhuang/within/sources-stage.zip)按开拍前复制时间追溯当时提交，记录工作树里实际的 within 文件。按文件名取索引中的摘要，压缩包内同名 `.txt` 是原字节。M01 另有入口脚本。索引未包含每次同步修改的外部模块，例如 T02 失败时的角色临时文件。可复建的正式舞者为 `7bef555`，T05 与 P05 组景在首次含本段的提交中。T05 之后 players.py 的面部加笔仅在 procession 启用。试拍回执的原件摘要在每个目录的 run.json，完整帧序和耗时在 frames.jsonl。

```sh
python scripts/dunhuang.py "$shot" "build/dunhuang/within/$take/$shot" --save $detail --width "$width" --samples 4 --bounces 1 --threads 1 --frames "$frames"
```

|镜 |焦距 mm|宽|帧序|单帧秒|峰值 MiB|
|---|---:|---:|---|---:|---:|
|M06|23.9|768|108,72,48,1,145,216|7.677–15.134|777.9|
|T01|43|672|177,1,53,105,245,288|6.160–18.553|735.0|
|T02|43|672|同上|4.030–9.272|752.6|
|T03|41|672|177,1,53,105,245,288,157,196|4.698–11.178|753.7|
|T04|41|672|177,1,128,157,53,196,245,288|3.543–5.042|762.2|
|T05|41|672|1,53,128,157,177,196,245,288|3.492–11.841|878.7|
|P01|38|672|1,84,168,43,125,148|8.838–10.401|792.3|
|P02|38|672|同上|3.877–7.890|795.5|
|P03|38|672|1,84,168,43,125,148,107|3.909–8.268|802.8|
|P04|38|672|同上|6.530–16.636|799.7|
|P05|38|672|1,84,168,43,125,148,107,158|3.951–11.130|913.4|

T05 与 P05 省略 detail，其余取 `--preview`。每张 16:9，CPU Cycles，固定 407 种子，不作线条降噪。随后从同一工程拍连续 24 帧，T05 为 151:174，P05 为 112:135。motion 子目录留[舞](../../evidence/dunhuang/within/T05/motion/)与[桥](../../evidence/dunhuang/within/P05/motion/)的原始记录、解码摘要、样片及帧表。

```sh
python scripts/dunhuang.py "$shot" "build/dunhuang/motion/$take" --blend "showcase/dunhuang/projects/$shot.blend" --frames "$range" --width 448 --samples 4 --bounces 1 --threads 1 --film
python scripts/dunhuang_review.py "build/dunhuang/motion/$take" "build/dunhuang/inspect/$take-new" --project "showcase/dunhuang/projects/$shot.blend" --proof 448 --thumbs 24
python -m scenes.dunhuang.within.check "showcase/dunhuang/projects/$shot.blend" "$take-new"
```

复开 `--record` 再检 T05 和 P05，各核 9 帧，无外部依赖。两支连续试片中位 3.723 和 3.091 秒。原生整段仍排在云端 S06 实例后。

## M07–10 和 N01–04 · 一水两景

沿用上表的 `--save` 命令、CPU 单线程、4 样、1 反弹、无滤噪。使用 `--preview` 的低精度组景为 M07–09、N01–03，M10 与 N04 走完整构建。前者镜名为 pond，后者 dusk。保存[索引](../../evidence/dunhuang/within/sources-water.json)与[八轮工作快照](../../evidence/dunhuang/within/sources-water.zip)。分次拍摄时的入口脚本只增加 dusk 路由，主工程保留内置曲线、材质和相机。

|名称|相机与焦距 mm|宽|帧号|每帧秒|峰值 MiB|
|---|---|---:|---|---:|---:|
|M07|穿莲入台 23.9|768|108,1,216,48,72,145,194|8.705–16.920|823.7|
|M08|穿莲入台 64.8 → 23.9 → 30|768|1,216,108,16,36,61,145,176,194|8.645–14.330|831.7|
|M09|同上|768|16,36,61,145,108,1,216,194,176|4.961–15.335|839.2|
|M10|同上|768|1,61,108,145,216,36,85,124,158,176,194,58|5.389–19.905|949.7|
|N01|一灯归池 55.7 → 61.4 → 28.744|704|168,61,1,26,83,106,132,46|7.512–11.608|621.6|
|N02|同上|704|61,76,168,26,1,46,83,106,132|4.582–24.486|624.7|
|N03|同上|704|46,61,76,168,26,1,83,106,132,118|8.060–19.448|632.8|
|N04|同上|704|1,26,46,61,76,83,106,118,132,168,57,148|6.308–20.527|790.9|

采样前先复开。M10 从花心升起到第一只鹤入画，10:81 连拍 72 帧，448 × 252，3 样、1 反弹、1 线程、`--film`。2.722 至 22.014 秒，中位 6.5535 秒，峰值 850.9 MiB。先后通过脚本检查和 A0 原图复查，见[视觉记录](VISUAL_REVIEW.md)。N04 23:78 连拍为 4 样，另记实测。每版完整档由 scripts/dunhuang_audit.py 独立检查 9 帧。二次复核时使用新报告目录，旧输出留作对照。

```sh
python -m scenes.dunhuang.within.check showcase/dunhuang/projects/pond.blend M10-new
python -m scenes.dunhuang.within.sight P05-new
python scripts/dunhuang_motioncheck.py M10-new build/dunhuang/inspect/M10/motion.mp4 --first 10
```

## N04 触水与点灯连拍 · 09:56 UTC

[第 23–78 帧](../../evidence/dunhuang/within/N04/motion/motion.mp4)逐帧用暮池归档拍摄，448×252，24 fps，4 采样，1 次反弹，1 线程。[拍摄日志](../../evidence/dunhuang/within/N04/motion/frames.jsonl)与[检查](../../evidence/dunhuang/within/N04/motion/inspection.json)共 56 帧，全部相异。A0 查看[24 宫格](../../evidence/dunhuang/within/N04/motion/selected.jpg)，第 23 帧灯托离水，第 25 帧已有接触，随后出三重弧波。第 49 帧莲瓣大开，第 59–64 帧火苗从瓣内探出。倒影被水波拉长，远处暖线较密。小画幅下铜线和倒影仍有细碎跳动，高清需复看。[单独解码](../../evidence/dunhuang/diagnose/N04.json)未报黑帧、重复、闪帧或突跳。独立重建只拍一张，见[恢复测试](RESTORE_TEST.md)。

```sh
python scripts/dunhuang.py dusk build/dunhuang/motion/N04 --blend showcase/dunhuang/projects/dusk.blend --frames 23:78 --width 448 --samples 4 --bounces 1 --threads 1 --film
python scripts/dunhuang_review.py build/dunhuang/motion/N04 build/dunhuang/inspect/N04 --project showcase/dunhuang/projects/dusk.blend --proof 448 --thumbs 24
python scripts/dunhuang_motioncheck.py N04-01 build/dunhuang/inspect/N04/motion.mp4 --first 23
```

同名检查目录已经存在时直接读取记录，不覆盖。独立复核时只改检查目录和诊断名称。

## D6-M1 · 原生段的工作方式

基准 `97ccac3`，画中七景以[复开的最终资产](RESTORE_TEST.md)为输入。每镜先在同一目录拍首中尾和动作关键点，选定设置后拍短连续段。人工查看通过才补齐全段，已入账帧由拍摄入口复核后跳过。单一 1920×1080 任务，24 fps，固定 4 线程 CPU、种子 407、保留未加题字的 RGB。先试以自发矿彩和勾边为主的镜头 12 采样、0 或 1 次反弹，关闭去噪。飞天保留原光照，需要单测反弹及降噪。每镜重新估算用时、峰值内存和盘占用。试验改参另建目录，旧帧不混入。

```sh
python scripts/dunhuang.py river build/dunhuang/dailies/R11-Master --blend showcase/dunhuang/projects/river.blend --frames 1,108,216,56 --width 1920 --samples 12 --bounces 0 --film
```

只有首组通过才以相同设置换 `--frames 86:93`，再按实际记录决定 `--frames 1:216`。具体留用设置与进度以后文与回执为准。

## 10:11 UTC · 已停机

S06 画外镜头 216 帧已全部关闭，原生 1920×1080，累计 8,345.233 秒，峰值 2,162.6 MiB。[抽帧](../../evidence/dunhuang/dailies/S06/selected.jpg)及[九秒预览](../../evidence/dunhuang/dailies/S06/motion.mp4)均可查。A0 查看 16 处及 19、54、55、58 帧，驼队越过日轮，亮沙脊随摄影机移出。解码未报错帧。仅为画外资料。

R11 首中尾与第 56 帧分别 8.428、7.383、8.224、8.342 秒。86–93 抬头时耳朵与柳叶局部相叠，瀑布石阶折角较硬，水面细线需要关注编码。肩和下颌移动连续、蹄位未滑。沿用 12 采样，已在同一目录补到 12 帧后按用户要求停，合计 23 帧。 [断点](RECOVERY.md#本次停机存档) 。未启动别的正式镜头。
