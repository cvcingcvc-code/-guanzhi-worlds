# 第三卷可编辑工程

以 Codex Cloud 中的 Blender 4.5.17 LTS 复开。工程已压缩，贴图打包入 .blend。以各镜头的相机和独立坐标系剪接。只在[授权制作环境](../../../docs/dunhuang/RECOVERY.md)编辑和渲染。不要启用文件内脚本。原始整段 PNG 保留在云端生产目录。

## 进入画中的七个镜头

按每秒 24 帧顺接，共 1,488 帧，62 秒。[工程字节回读](../../../evidence/dunhuang/projects/remote.jsonl)按路径和提交核对。

| 版本 | 内容 | 复开与抽样 | 动作检查 |
| --- | --- | --- | --- |
| [R11 · river](river.blend) | 入画第一段。216 帧，青绿峡谷、瀑、白鹿与水殿 | [工程](../../../evidence/dunhuang/projects/river.json) | [河道与四蹄](../../../evidence/dunhuang/projects/river-contact.json) |
| [B05 · bloom](bloom.blend) | 144 帧，双鸟、分波、绽放与露珠 | [工程](../../../evidence/dunhuang/projects/bloom.json) | [65 到 88 帧](../../../evidence/dunhuang/within/B05/motion/motion.mp4) |
| [M10 · pond](pond.blend) | 216 帧，莲池、楼阁、飞鹤和西桥 | [工程](../../../evidence/dunhuang/projects/pond.json) | [10 到 81 帧](../../../evidence/dunhuang/within/M10/motion/motion.mp4) |
| [P05 · procession](procession.blend) | 168 帧，过桥、持扇、伞盖和供花 | [工程](../../../evidence/dunhuang/projects/procession.json) | [过桥](../../../evidence/dunhuang/within/P05/motion/motion.mp4) |
| [T05 · revel](revel.blend) | 288 帧，六位乐师与反弹琵琶舞者 | [工程](../../../evidence/dunhuang/projects/revel.json) | [乐舞](../../../evidence/dunhuang/within/T05/motion/motion.mp4) |
| [F19 · flight](flight.blend) | 1–288 帧，25 骨、莲花、三条披帛、四张内嵌图案 | [摘要与相机](../../../evidence/dunhuang/projects/flight.json) | [全段](../../../evidence/dunhuang/flight/fit-288.json) · [三段试拍](../../../docs/dunhuang/FLIGHT.md) |
| [N04 · dusk](dusk.blend) | 168 帧，拈花、落水、燃灯、回望月下楼阁 | [工程](../../../evidence/dunhuang/projects/dusk.json) | [23 到 78 帧](../../../evidence/dunhuang/within/N04/motion/motion.mp4) |

## 画外研究与交互构件

夜沙 night 和画内的暮池 dusk 各自沿用自己的 N04 研究编号。重建、核验和任务分派均以文件英文名区分。以下原型不在正片时间线内。

| 版本 | 内容 | 复开与抽样 | 动作检查 |
| --- | --- | --- | --- |
| [J10 · joinery](joinery.blend) | 第 1 帧，含八层独立构件与闭合筒板瓦 | [工程](../../../evidence/dunhuang/projects/joinery.json) | [交界](../../../evidence/dunhuang/J10/contacts.json) |
| [S06 · dunes](dunes.blend) | 1–216 帧，双峰驼、牵绳、迎风旗、沙纹、近地风沙 | [摘要与相机](../../../evidence/dunhuang/projects/dunes.json) | [触地](../../../evidence/dunhuang/projects/dunes-contact.json) |
| [O09 · oasis](oasis.blend) | 1–216 帧，水面、两岸三院、13 个随风原型与 1,764 处植被 | [摘要与相机](../../../evidence/dunhuang/projects/oasis.json) | [岸线与镜位](../../../evidence/dunhuang/projects/oasis-contact.json) |
| [D15 · cliff](cliff.blend) | 1–216 帧，百窟门、九重木构、栈道、树阵与悬铎 | [摘要与相机](../../../evidence/dunhuang/projects/cliff.json) | [连续段](../../../evidence/dunhuang/D15/move.mp4) |
| [D15 实时几何 · cliff-web](cliff-web.blend) | 第 108 帧为导出位。取景和树位不变，低密度崖面与木构 | [几何](../../../evidence/dunhuang/D15/proxy.json) | 仅作 GLB 源，不进入离线出片 |
| [E03 · eaves](eaves.blend) | 1–120 帧，檐角风铎。铜壳与铎舌独立动画 | [摘要与相机](../../../evidence/dunhuang/projects/eaves.json) | [框边和碰撞](../../../evidence/dunhuang/E03/bell.json) |
| [C01 · shrine](shrine.blend) | 1–144 帧，画外研究，甬道与双层方龛 | [摘要](../../../evidence/dunhuang/projects/shrine.json) | [实拍](../../../evidence/dunhuang/C01/study.jpg) |
| [C01 · lotus](lotus.blend) | 1–144 帧，画外研究，仰望藻井 | [摘要](../../../evidence/dunhuang/projects/lotus.json) | [实拍](../../../evidence/dunhuang/C01/study.jpg) |
| [N04 · night](night.blend) | 1–216 帧，形态键填平蹄印、夜色与月牙 | [摘要与相机](../../../evidence/dunhuang/projects/night.json) | [回填](../../../evidence/dunhuang/projects/night-contact.json) |

```sh
python scripts/dunhuang_audit.py river bloom pond procession revel flight dusk
python scripts/dunhuang_audit.py joinery dunes oasis cliff eaves night shrine lotus
python -m scenes.dunhuang.river.audit showcase/dunhuang/projects/river.blend
python -m scenes.dunhuang.bell_check showcase/dunhuang/projects/eaves.blend
python -m scenes.dunhuang.assembly_check showcase/dunhuang/projects/joinery.blend
python -m scenes.dunhuang.landscape.check showcase/dunhuang/projects/dunes.blend
python -m scenes.dunhuang.landscape.check showcase/dunhuang/projects/oasis.blend
python -m scenes.dunhuang.landscape.check showcase/dunhuang/projects/night.blend
```

[源码与逐版选择](../../../docs/dunhuang/LANDSCAPE.md) · [渲染与已拍段](../../../docs/dunhuang/RENDER_QUEUE.md)。工程里的出图预设供编辑。正式影片采用拍摄记录中的参数和每镜的 run.json。
