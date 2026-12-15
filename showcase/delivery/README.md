# 观止·山河 · 交付包与恢复

本页记录云端二进制包的校验和重建方式。大型副本留在工作区的 `build/delivery/`，仓库长期保存工程来源、脚本、清单与校验值。小型[三维组件包](../web/)可直接随仓库取得。全程使用已授权的 Codex Cloud 或已有远程制作机。

## 十二个可编辑场景

`guanzhi-scenes.zip` 含十二份自带材质、灯光和相机的 Blender 文件、一份中文导览、工程和相机清单以及 SHA256SUMS。见[文件名与镜头对应表](../editable/)。归档 888,502,619 字节，展开共 2,398,886,035 字节。[本次压缩包与逐文件摘要](scenes.json)可供对照。工程内不自动执行外部文件。

```text
86cd29555d3f8b698f4cea9fa947330d8a60467bc5fac8d530ee926d733ad939  guanzhi-scenes.zip
```

解压后，在 `guanzhi-scenes/` 内运行 `sha256sum -c SHA256SUMS`。已验证 15 项摘要并在解压副本中重放全部工程，11 处原始静帧与六条运镜的 1,008 个时间点通过。回执与[归档前的结果](../editable/poses.json)逐字节一致。此步骤检查静帧档案、场景、相机及其参数，无需重渲整片。Blender 在退出时报告两个未释放的小块，合计 0.000015 MB，退出码为 0。详见[恢复记录](../../docs/handoff.md)。

需要从 Git 的原始快照重新制包时，从功能分支根目录运行以下命令。保留原件，用新目录输出。

```bash
scripts/setup-cloud.sh
scripts/cloud.sh scripts/edition.py build/edition
python3 scripts/deliver.py scenes build/exports build/extracted --edition build/edition
(cd build/extracted/guanzhi-scenes && sha256sum -c SHA256SUMS)
scripts/cloud.sh scripts/edition.py build/extracted/guanzhi-scenes --verify-to build/extracted/verified.json
cmp showcase/editable/poses.json build/extracted/verified.json
```

已有压缩包可在上面的第三行末尾加入 `--check`，把第二个目录参数换为新的解压目录。制包器用固定的文件顺序和日期，逐项比较展开后的内容。换压缩库时优先核对文件本身。每个场景的 SHA-256 必须与原始凭据一致，生成档案时也会核对源项目与已验证的姿态记录。
