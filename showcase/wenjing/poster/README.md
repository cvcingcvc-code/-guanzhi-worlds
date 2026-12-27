# 到了门前，你会敲门吗？

第 180 轮《雪夜访戴》内部展演海报，[看样张](../../../evidence/walk/180-poster.jpg)。让观众先说一个自己的选择，再看演示。不得当作正式参赛版、实际游客照片或史迹复原图。校名、组员、赛道、印刷标准及权属未定，未加任何报名信息或访问地址。

## 如何复刻

从本轮提交的工程根目录开始，按[游戏说明](../../../docs/walk.md)安装锁定的开发依赖和 Chromium。用可写的空输出目录，以下以 web/.artifacts 为例。

```sh
cd web
npm run build:walk
OUT=.artifacts/front SIZE=2100x1400 SHOTS='door-wait door-arrive' node walk/tests/poster-art.mjs
OUT=.artifacts/strip SIZE=1140x760 SHOTS='row-85 row-144 row-224 row-286 door-eyes tea-eyes catkin-turn catkin-eyes drum-turn' node walk/tests/poster-art.mjs
python3 ../showcase/wenjing/poster/typeset.py .artifacts/front .artifacts/strip .artifacts/WenJing-Snow-Night-A2.pdf
```

浏览器取景脚本不载入玩家存档。直接用正式场景、位置、人物、船、控船步长与精致档相机。主图固定门前静候，行舟用乌篷渡直行 224 步，每步 1/60 秒。无界面、无模型替换，属于同引擎分镜。图中字号和渐隐遮罩只用于排印。[记录](plates.json)含 11 张候选的尺寸、镜头、主画面批次与摘要，其中 4 张进入 PDF。不同机器生成文件可能因字形栅格、图形驱动或文件元数据不同。重建时用本次生成记录验图，不拿旧摘要冒充新图。

Python 依赖本次使用 reportlab 4.4.9、PyMuPDF 1.26.6、fontTools 4.61.1、pypdf 6.21.4。排版用系统 Noto CJK 简体中文黑体与宋体常规、粗体四个字面，保留字形号并在文档内嵌子集。字体目录用 --fonts 指定，需核查本机字体许可。此处不附字体文件。图源及 AI 辅助记录见[权属工作](../../../docs/walk-rights.md)，创作取帧、构图与排版代码有 Codex 辅助。

A2 竖版单张，主图约 127 ppi，三幅局部约 243 ppi。首次条状渐隐在阅读器间显示不同，已改用矢量透明遮罩。以 Poppler 和 PyMuPDF 分别看过标题、檐线、灯光、衣摆、标注和三幅局部，核过 24 组文字和 4 张图。正式送印另问印厂所需像素密度、出血和色彩模式。
