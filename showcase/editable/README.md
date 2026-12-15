# 十二份可编辑的 Blender 工程

在授权的 Codex Cloud 或远程制作机打开。使用 Blender 4.5.17 LTS，构建号 `2f5ec98689b8`。每个文件保留独立场景、镜头、模型、材质和灯光。镜头工程与网站的简化模型分别保存。下表工程名链接到各自的恢复清单。静帧一列指向相机原图，调过色的版本见[静帧集](../stills/)。

| 场景 | 开机工程 | 相机 | 静帧原图 | 三维轨迹 |
|---|---|---|---|---|
| 万重宫阙 | [S85.blend](../../docs/snapshots/S85.json) | A-rise | [第 84 帧](../../showcase/stills/snow/A/A-rise.png) | [1–168 帧](../../evidence/v3/S85/restored-trajectory.json) |
| 西城台 | [S55.blend](../../docs/snapshots/S55.json) | B-gallery | [第 84 帧](../../showcase/stills/snow/B/B-gallery.png) | [1–168 帧](../../evidence/v3/S55/trajectory.json) |
| 承霁殿灯廊 | [S82.blend](../../docs/snapshots/S82.json) | C-lantern | [第 84 帧](../../showcase/stills/snow/C/C-lantern.png) | [1–168 帧](../../evidence/v3/S82/restored-trajectory.json) |
| 承霁殿题额 | [S105P.blend](../../docs/snapshots/S105P.json) | C-plaque | [第 1 帧](../../showcase/stills/snow/P2/C-plaque.png) | — |
| 引凤 | [S100.blend](../../docs/snapshots/S100.json) | D-sky | [第 1 帧](../../showcase/stills/snow/D/D-sky.png) | — |
| 御桥霏雪 | [S95.blend](../../docs/snapshots/S95.json) | C | [第 84 帧](../../showcase/stills/snow/E/C.png) | — |
| 东廊听雨 | [J133.blend](../../docs/snapshots/J133.json) | J-stern | [第 84 帧](../../showcase/stills/river/J133/J-stern.png) | [1–168 帧](../../evidence/jiangnan/J133/qa/trajectory.json) |
| 桨声过拱 | [J134.blend](../../docs/snapshots/J134.json) | J-archway | [第 84 帧](../../showcase/stills/river/J134/J-archway.png) | [1–168 帧](../../evidence/jiangnan/J134/qa/trajectory.json) |
| 隔水问茶 · 转焦 | [J90.blend](../../docs/snapshots/J90.json) | J-after | 另用 J83 | [1–168 帧](../../evidence/jiangnan/J90/qa/trajectory.json) |
| 隔水问茶 · 静帧 | [J83.blend](../../docs/snapshots/J83.json) | J-after | [第 84 帧](../../showcase/stills/river/J83/J-after.png) | — |
| 一橹近岸 | [J132P.blend](../../docs/snapshots/J132P.json) | J-weir | [第 84 帧](../../showcase/stills/river/J132P/J-weir.png) | — |
| 南埠雨歇 | [J139P.blend](../../docs/snapshots/J139P.json) | J-porcelain | [第 84 帧](../../showcase/stills/river/J139P/J-porcelain.png) | — |

## 只做一个镜头

在 [codex/snow-courtyard](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/codex/snow-courtyard) 根目录，用一个新目录保存准备编辑的副本。例如同时取回中轴和东廊。

```bash
scripts/setup-cloud.sh
scripts/cloud.sh scripts/edition.py build/two-scenes S85 J133
```

编辑 `build/two-scenes/S85.blend` 或 `build/two-scenes/J133.blend` 的副本。不要直接改 `checkpoints/` 中校验过的原件。使用前可运行下一节的逐帧核对，换成对应目录和新的回执文件。编辑之后签名自然会变化，作为新版本另存。

## 一次取回整套

十二份工程共 2,398,871,858 字节。第一次恢复还需为 Git 证据分支、校验底本、缓存和临时文件预留空间。SHA-256 对应的是可以直接打开的文件。部分静帧使用第 1 帧。茶席的静态浅景深用 J83，运镜中的转焦和运动模糊用 J90。不要把两者的不同焦点当成工程损坏。

```bash
scripts/setup-cloud.sh
scripts/cloud.sh scripts/edition.py build/edition
scripts/cloud.sh scripts/edition.py build/edition --verify-to build/edition-poses.json
```

第一条恢复命令会核对独立原片和底本，展开一次差量，在空目录写入每个可编辑文件，并在禁用内嵌启动脚本的情况下重开。拒绝外部文件依赖与链接库。验证 11 张原片、6 条轨迹及每条的第 1、43、84、126、168 帧，生成同目录的 `edition.json`。第二条命令按清单逐文件核对签名，复查静帧以及每条轨迹全部 168 帧的相机位置、四元数、焦距、对焦和曝光。通过后才会另写回执。两条命令都不渲染画面。复算镜头的方法见[雪景](../../docs/motion.md)和[江南](../../docs/motion-river.md)。

## 复原验证

[工程回执](edition.json)记录在独立 Git 对象库中按固定提交、路径和 blob 读出的副本。恢复时不借用当前目录的 `checkpoints/`。每一层都核对长度和 SHA-256。压缩底本和一层补丁都在 `codex/s03-evidence` 的普通提交历史中。S20、J45 底本由程序自动选择。单独下载补丁无法作为工程打开。

如需在另一台已授权云机从空的 Git 对象库复验，可在根目录运行以下命令。只取证据分支，使用完整历史，保持工作区分支不变。

```bash
git init --bare build/independent.git
git --git-dir=build/independent.git fetch --no-tags "$(git remote get-url origin)" refs/heads/codex/s03-evidence:refs/heads/checkpoints
scripts/cloud.sh scripts/edition.py build/independent --mirror build/independent.git
cmp showcase/editable/edition.json build/independent/edition.json
scripts/cloud.sh scripts/edition.py build/independent --verify-to build/independent-poses.json
```

[场景与日期索引](../../PROJECT_STATE.md) · [恢复原理和工具环境](../../docs/handoff.md) · [取回和检查脚本](../../scripts/edition.py)

[逐帧回执](poses.json)由上述独立恢复件生成，复核时可用 `cmp showcase/editable/poses.json build/independent-poses.json`。与普通取回件比较时，第一份清单的 `source` 会说明取回方式，第二份会引用对应清单的签名。因此跨来源应比较 `files` 和 `checked` 内部内容。

在此云端构建，十二份文件全部核对完毕后进程以 0 退出。Blender 在退出时另报告两块共 0.000015 MB 未释放。单独重开 S55、S95 的旧记录各见一块 0.000008 MB。保留这项运行时诊断，未发现丢失数据，不能据此承诺任意 Blender 版本的长期进程内存表现。未用其他版本重存工程。

在本次回读中又用普通路径将全部工程恢复到 `build/from-current`。十二份工程与 `build/from-archive` 下对应的十二份均为不同文件，逐字节比较一致。两套清单除来源字段外完全相同。

常规取回与独立取回都由脚本新建输出目录。已有同名目录会拒绝写入。重做时请改用没有占用的路径，保留已编辑的副本。

一次交付全部工程的打包与解压复验见[云端交付](../delivery/)。
