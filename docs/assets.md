# 素材与环境台账

## S00 至 S02 旧版

| 内容 | 来源、版本和条件 | 保存方式 |
|---|---|---|
| 宫门、四坡顶、瓦垄、石台、栏杆、门窗、灯笼、墙、树、飘雪 | 本项目通过 Blender Python 程序构建。具体源码提交见 [checkpoints.json](checkpoints.json)。未导入第三方网格 | 每组构件是可继续编辑的网格，按用途分集合。每颗门钉或每个瓦当未拆成单一对象 |
| 雪、石、木、朱漆、玻璃质瓦与绢面 | 项目节点材质，基于坐标、噪声、颜色渐变、法线扰动与发光。天空、雾也用节点 | 无外部纹理、HDRI、字体、插件或链接模型需要另下。重开后仍须复核 |
| 运镜与飘雪 | Main 相机的位置、旋转、焦距平面的距离及七组雪粒位移有关键帧。相机镜头焦距固定 | 1 至 144 帧，24 fps 是工程配置。雪粒未做真实碰撞堆积，尚无连续帧验证 |
| 第三方参考 | [首图和故宫说明](references.md)、[两条新视频](new-references.md) | 仅保留链接和分析，未导入或分发他人素材。无依据宣称历史复原 |
| Blender | [官方 4.5 发布目录](https://download.blender.org/release/Blender4.5/) 中 4.5.17 LTS，构建 2f5ec98689b8。软件依其自身许可使用 | Windows x64 便携 ZIP 已按[官方 SHA-256](https://download.blender.org/release/Blender4.5/blender-4.5.17.sha256) 校验，未将安装包推入 Git |
| Python 与视频 | 建模与渲染使用 Blender 内置 Python。恢复用 Python 3 标准库与 Git。验片脚本需 Python 3、NumPy、FFmpeg 和 ffprobe，编码需 libx264 | 本机检测到 Python 3.14、NumPy 2.4.1 和 FFmpeg 8.1.1，视频脚本尚未实际出片。云端需另行核验 |

## 旧版持久化

[独立快照提交 449909e](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/449909eca8684b9b1d2df6f5a0db350d15124a3e/checkpoints) 保留三版压缩工程与探针，不合并进代码分支。原始文件合计约 36 MB，每份均小于 13 MB。已逐项比对 GitHub 树的 blob ID 和字节数，另从 GitHub 读回 S02，SHA-256 与原件相同。此后已在获授权的 GitHub 运行器恢复 S02 并出图，详见[新评审](imperial-review.md)。代码、审查 PNG、参数和记录随功能分支维护。后续大尺寸帧序列和大型外部资产应另存于用户授权的持久介质，并记录版本、获取方式和校验值。当前没有此类外部资产或序列。

Windows x64 ZIP SHA-256 为 `282b9bfc14065d6341c0d70d83992f80bde09d99e0099bff260c94bbec93803d`。官方清单列出的 Linux x64 tar.xz 为 `b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d`，已在各次远程任务中校验通过。

## 万重宫阙增量

- 新增[独立工程清单](imperial-checkpoints.json)，旧清单保持原样。版本、源提交、下载、大小、SHA-256 及复开结果按工程记录，作业内的 SHA256SUMS 另覆盖原图和参数。
- [殿身、屋面、广场、桥、台基、树与雪](../scenes/imperial/)由本项目的 Blender Python 程序生成。重复楼群和树使用链接网格。沿用旧版 meshkit 和 garden.tree，旧门没有拉伸到新城。没有下载或嵌入第三方模型、材质、视频、字体、商标或音乐。
- [两条最高优先级参考及建筑依据](imperial-references.md)仅作观察，未取得重用媒体授权。Sculta 未引入，Blender 自带 API 已能完成这批构件，未实测两种方法的速度和 Token 差异。
- Linux x64 使用 4.5.17 LTS，下载地址和镜像见[准备脚本](../remote/setup.sh)，安装包不进仓库。环境和每张图的参数见[审图与记录](imperial-review.md)。未购买算力或存储，未测试远程编码或 GPU。
- 旧版目录里包含历史 Windows 脚本，仅为留档。当前制作任务遵循[远端执行要求](../AGENTS.md)。
