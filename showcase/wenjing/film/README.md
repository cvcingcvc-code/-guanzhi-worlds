# 问境 · 观止山河　放映册

## 现场使用

放映版用第 151 轮代码 `846890ed61da438af72d52c7d039fbfe089a52d2` 录制。片中没有之后加入的惊马案木桥和水驿碑两案。影片剪过、调整过播放节奏，字幕中的速度只引用另测记录。问答由本地规则处理。录制过程由脚本操作，未征集真实受访者，试点稿仍需专家、编辑与权利人确认。

放映包内四个 MP4 均有画面字幕、独立 SRT 和游戏音效，没有解说声、背景音乐或联网依赖。大屏可直接打开相应影片。播放器默认显示片内字幕，已印在画面里的字无须再叠加一层 SRT。

在装有 Python 3 的电脑上，解压后在放映包目录运行 `python3 serve.py`。仅在本机回环地址启动，复制终端给出的地址到这台电脑的浏览器。退出时在终端按 Ctrl+C。若用仓库里的脚本，可以将装有四片的目录作为唯一参数。服务器只提供放映册和八个指定的影音及字幕文件。

浏览器默认选中 90 秒片。点章节即从该段播放。从头播放、切片、切到后台自动暂停和缺片重试均可使用。手机宽度默认显示同步大字，投影时也可手动打开。只需要问答演示时，直接放第一、二段。打不开网页时用本机视频播放器，按下表定位。

| 用途 | 片长与文件 | 建议停点与现场话术 |
|---|---|---|
| 展区路过 | `WenJing-030s.mp4` | 00:09 问观众，到门前要不要敲门？先听回答，再继续看原文 |
| 评委看机制 | `WenJing-090s.mp4` | 00:32 比较静候与转身。00:46 换听位。01:21 纪念笺隐去随想 |
| 给文化公司 | `WenJing-180s.mp4` | 00:08 家庭传承。01:09 雪夜访友。02:10 如何记录历史。三个入口可独立演示 |
| 技术追问 | `WenJing-300s.mp4` | 00:54 本地导览。01:30 图谱。01:52 编辑。03:13 嵌入。03:40 实测。04:22 记录者 |

五分钟片中，实测页使用仓库内 7 份按轮次保存的 JSON。已覆盖主题首次 53/56，整题严格首次 64/68，复测为同题。第 154 轮只测游览图的独立解析。第 147 轮的统一材质是代价实验，未用于成品。第 153 轮切换 40 次的长测没有证明实机内存稳定。现场请勿用剪辑流畅度代替设备测试。

## 核对放映包

有 Python 3、FFmpeg 与 ffprobe 的机器可在包内运行 `python3 check_films.py .`。它比对四片和字幕的 SHA-256、时长、帧数、轨道、时间码连续性、放映册大字字幕，并逐片解码。核对脚本只在明确指定新文件与生产日志时才能另建索引。原始校验表见 `films.json`。

## 从游戏复录

以下命令用于源代码仓库。预先按 web 项目的说明安装依赖并构建游戏。录制需要 Node、Playwright、Chromium、Python 3、Pillow、NumPy、FFmpeg、ffprobe 和思源系列 Noto CJK 字体。默认寻找 Linux 的 `/usr/bin/chromium`。其他位置请设置 `CHROMIUM`。临时目录应至少有 2 GB 空间。文字照明和三维细节会随浏览器、平台、字体和游戏代码发生变化。

在要录制的代码版本中使用本目录工具及 `web/walk/tests` 下的 `capture-film.mjs`、`capture-effects.mjs`、`projection.mjs`。复核原始镜头时，另取第 151 轮的游戏构建，把 `BUILD` 指到那份 `walk-dist`。声音取自 `web/walk/src/sound.ts`。使用本轮 `evidence/walk` 重建实测页。切勿把新构建标成旧录像。

```sh
cd web
npm run build:walk
out="$(mktemp -d)"
kit="$PWD/../showcase/wenjing/film"
OUT="$out/night151" TAKE=poem node walk/tests/capture-film.mjs
OUT="$out/wander151" TAKE=wander node walk/tests/capture-film.mjs
OUT="$out/family151" TAKE=family SIZE=390x844 DPR=1.75 node walk/tests/capture-film.mjs
OUT="$out/history151" TAKE=history node walk/tests/capture-film.mjs
OUT="$out/present151" TAKE=present node walk/tests/capture-film.mjs
OUT="$out/host151" TAKE=frameView node walk/tests/capture-film.mjs
OUT="$out/signalC" node walk/tests/capture-effects.mjs
python3 "$kit/tables.py" ../evidence/walk --output "$out/proof151"
python3 "$kit/cut.py" 300 --source "$out" --output "$out/cuts" --contact
```

先检查 `$out/cuts` 下的分镜图。可用 `DRY=1` 另录流程草稿，合成器拒用草稿和轻量模式替代三维。录制和复核都应保留程序断言。正式生成时逐次执行下列循环。用 `--fonts` 指定其他 Noto CJK 字体目录。多次录制请换空目录。

```sh
for s in 30 90 180 300
do
  python3 "$kit/cut.py" "$s" --source "$out" --output "$out/cuts" || exit 1
done
python3 "$kit/check_films.py" "$out/cuts" --log "$out/cuts" --make "$out/review.json"
MEDIA="$out/cuts" node walk/tests/projection.mjs
MEDIA="$out/cuts" DESK=1 node walk/tests/projection.mjs
```

每片生成 MP4、SRT、音频混合稿和生产记录。用 `cut.py 90 --source "$out" --audit "$out/cuts/WenJing-090s.json"` 重算所取镜头的散列、帧数、字幕和音效触发清单。视频压缩器、浏览器与图形设备会造成差异。新录版本不能沿用原片指纹。若修改字幕或剪接，还须更新 `index.html` 内嵌的 SRT 数据与章节定位后再复核。
