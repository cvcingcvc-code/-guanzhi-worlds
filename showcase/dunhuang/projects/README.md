# 第三卷可编辑工程

以 Codex Cloud 中的 Blender 4.5.17 LTS 复开。工程已压缩，贴图打包入 .blend。以各镜头的相机和独立坐标系剪接。只在[授权制作环境](../../../docs/dunhuang/RECOVERY.md)编辑和渲染。不要启用文件内脚本。原始整段 PNG 保留在云端生产目录。

| 版本 | 内容 | 复开与抽样 | 动作检查 |
| --- | --- | --- | --- |
| [J10 · joinery](joinery.blend) | 第 1 帧，含八层独立构件与闭合筒板瓦 | [工程](../../../evidence/dunhuang/projects/joinery.json) | [交界](../../../evidence/dunhuang/J10/contacts.json) |
| [S06 · dunes](dunes.blend) | 1–216 帧，双峰驼、牵绳、迎风旗、沙纹、近地风沙 | [摘要与相机](../../../evidence/dunhuang/projects/dunes.json) | [触地](../../../evidence/dunhuang/projects/dunes-contact.json) |
| [O09 · oasis](oasis.blend) | 1–216 帧，水面、两岸三院、13 个随风原型与 1,764 处植被 | [摘要与相机](../../../evidence/dunhuang/projects/oasis.json) | [岸线与镜位](../../../evidence/dunhuang/projects/oasis-contact.json) |
| [F19 · flight](flight.blend) | 1–288 帧，25 骨、莲花、三条披帛、四张内嵌图案 | [摘要与相机](../../../evidence/dunhuang/projects/flight.json) | [全段](../../../evidence/dunhuang/flight/fit-288.json) · [三段试拍](../../../docs/dunhuang/FLIGHT.md) |
| [N04 · night](night.blend) | 1–216 帧，形态键填平蹄印、夜色与月牙 | [摘要与相机](../../../evidence/dunhuang/projects/night.json) | [回填](../../../evidence/dunhuang/projects/night-contact.json) |

```sh
python scripts/dunhuang_audit.py joinery dunes oasis flight night
python -m scenes.dunhuang.assembly_check showcase/dunhuang/projects/joinery.blend
python -m scenes.dunhuang.landscape.check showcase/dunhuang/projects/dunes.blend
python -m scenes.dunhuang.landscape.check showcase/dunhuang/projects/oasis.blend
python -m scenes.dunhuang.landscape.check showcase/dunhuang/projects/night.blend
```

[源码与逐版选择](../../../docs/dunhuang/LANDSCAPE.md) · [渲染与已拍段](../../../docs/dunhuang/RENDER_QUEUE.md)。工程里的出图预设供编辑。正式影片采用拍摄记录中的参数和每镜的 run.json。
