# 观止·山河 · 中文毕业答辩

[一分钟介绍、追问、分工与简历用语](interview.md)　[逐页演练、放映和三维实演](screen.md)

答辩从一条观看路线进入作品。京华由远及近，穿过宫门走到灯下。江南从一杯茶出发，转焦给船，最后才看到桥后的小城。把影像中的一个问题放回它的原始工程，再用同条件的实图说明为什么保留或放弃一项改动。

## 放映顺序

|页|观众看到什么|建议用时|可以打开的原件|
|---|---|---|---|
|1–2|两幅图的暖色分别落在哪里，人在画面里有多大|40 秒|[朱伞](../showcase/stills/snow/E/C.png) · [热茶](../showcase/stills/river/J83print/J-after.png)|
|3–7|先看无色宫阙，再拆开明间，回到雪落何处|2 分 10 秒|[明间分解](../showcase/films/studies/joinery/joinery.mp4) · [彩画和釉面](materials.md)|
|8–10|调桥洞、船和石阶之间的空间，给橹和视线留路|1 分 15 秒|[舟体](../showcase/films/studies/skiff/skiff.mp4) · [茶席转焦](motion-river.md)|
|11–12|桥下突然冒出的白斑、柳梢边缘的青色跳点|1 分钟|[同秒前后](motion-river.md#退回-j70-运镜--右侧券石随船亮起) · [逐光线雾量](air.md)|
|13|从雪景到水声，六个镜头和一段落款|1 分钟，含短片 45 秒|[剪辑记录](edit.md) · [声音](music.md)|
|14–16|三维视差为什么需要遮挡面，如何复测帧率和首帧|1 分 40 秒|[相机背后的表面](realtime.md) · [两种接法](../web/README.md)|
|17–18|创作者的决定、辅助执行与适用范围|35 秒|[创作方向](vision.md) · [版本规则](roadmap.md) · [资源来源](assets.md)|

合计约 8 分 20 秒，属于排练建议。切页和现场演示的实际用时另计。五分钟场次优先留 1、2、4、8、10、11、13、14、15、17、18 页，其他页作为追问时的证据。单镜文件无声。第 13 页在 PPT 演示时切换至外置影片，PPT 文件没有内嵌视频或自动运行代码。使用作品包内的放映页，可在第 13 页按 V 播片，在 14、15 页按 G 进入实景演示。

## 校样与取舍

**D01 → D02**　[最初封面](../evidence/defense/D01/cover.jpg)上方截掉雁，下方挤进半道红墙，标题区和画面中的暖光分离。优先保证主体，用相同宽度和高度把取样窗口上移。[第二版](../evidence/defense/D02/review-01.jpg)出现留在亮天里的雁，御桥仍在画面内，保留。前九页中，明间用浅色背景交代装配，材料球沿用同一套灯光。船架用[拆件和实景并列](../evidence/defense/D02/review-09.jpg)。

**D03**　单靠口述分不清拱内变化发生在哪一帧，柳梢数据没有位置参照，网页截图里局部灰块小。先给 [80、88、95、103 帧](../evidence/defense/D03/review-11.jpg)和[同一组雾量采样](../evidence/defense/D03/review-12.jpg)放入真正的像素裁切。发现左右两个数字很像独立统计，观众还要靠旁白对应上下两版。[第一次三联图](../evidence/defense/D03/review-14.jpg)的视点不统一，暂不采用。

**D04**　先调整[补光](../evidence/defense/D04/review-11.jpg)和[雾量](../evidence/defense/D04/review-12.jpg)数值旁的字，明确原版与改版，保持原证据和单位。第 14 页从 W01、W03、W05 取同一侧机位，[下方三格放大船头](../evidence/defense/D04/review-14.jpg)。W03 船头外浅色三角仍在，W05 水面接上了。保留。复核[整套页面](../evidence/defense/D04/overview.jpg)与[文本及图像](../evidence/defense/D04/check.json)。

**D05**　旧东廊和听雨桥静帧有青边，剪辑示意中跳过茶席，校样备注与放映状态不一致。换入 J91、J92，标明[第 13 页为静帧示意](../evidence/defense/D05/review-13.jpg)。检查[第 9 页](../evidence/defense/D05/review-09.jpg)斗笠和桨全部留在画面中，[第 18 页](../evidence/defense/D05/review-18.jpg)保留了桥下的光、近岸柱子和船。重新走完整的导出入口，[实测](../evidence/defense/D05/defense-verify.json)为 18 页、239 个可编辑文本框、29 份图源、1,877 个讲者备注非空白字符，最后一项未计参考文件清单。

**第一次五轮复盘**　封面和尾页保留场景光色，中段用完整画幅和原像素证据交替。白斑的原值及变化仍和图像并列，不让数字代替画面。校样第 15 页采用有并发渲染时的 W41 记录，不能当作交付版测试。交付前需要检查完整影片的帧数、摘要和最后构建的浏览器测试，再导出交付版，另将作品集的版面重点转到作品和决策本身。

## 复开和重建

在授权云端的仓库根目录运行。已验证系统 Python 3.12.14、python-pptx 1.0.2、PyMuPDF 1.26.6、Pillow 13、NumPy 2.3.5，LibreOfficeDev 26.8.0.0.alpha0。使用云端已有的 Noto Serif CJK SC 和 Noto Sans CJK SC，字体来源与许可见[字形记录](../web/THIRD_PARTY.md)。修订时用新目录，防止覆盖已审版本。

```bash
scripts/export_book.sh defense build/check-defense --study
```

[排版与备注](../scripts/folio_layout.py)保留原生文字，图片的路径、摘要、裁切范围和位置写入布局清单。[复核脚本](../scripts/folio_verify.py)检查每页形状、图片哈希、讲者备注和资料链接，核对 PDF 中的文本并将各页栅格化。校样可以先验证图文与版式，去掉 `--study` 才检查放映用成片、性能记录和当前组件的对应关系。正式放映建议使用 PDF 固定版式，PPTX 供改字和查看讲者备注。不同的 Office 和字体环境仍可能改变排版。

## D06 · 逐帧数据与文字校对

反查校样时，发现旧稿将柳梢的合并占比写成中位数，桥角的数据没有分清原片与调色片，交接页引用的还是早期资源。优先纠正统计口径。保留画幅、图源和基础字号，重新导出同页 PDF。

- [第 11 页](../evidence/defense/D06/review-11.jpg)左侧取两版原图，右侧从 [R04 同条件短片](../evidence/motion/comparison/bridge/comparison.json)的五处小窗取极差范围。第六处作为未受影响的对照。数值统一按十进制四舍五入。
- [第 12 页](../evidence/defense/D06/review-12.jpg)只比较局部，第 152–157 帧每帧 208 × 112 像素，分母合计 139,776。读取[原始计数](../evidence/jiangnan/air/K03track/tracking.json)，逐帧求和得 8,526 和 2,702。原有 6.10% 和 1.93% 的数值不变。中位数另用于每帧平均误差。
- [第 16 页](../evidence/defense/D06/review-16.jpg)换入 W80 的[逐字节重建](../evidence/web/rebuild/W80/check.json)。纸面清楚分开离线输出和浏览器组件。

[18 页回读](../evidence/defense/D06/defense-verify.json)确认 239 个文本框、29 份图源、1,935 个非空讲述字符。图注与新脚注未越界。最终短片和空闲时实测仍待合入。

## 正式答辩 · 18 页

[下载 PDF](../showcase/defense/defense.pdf) · [可编辑 PPTX](../showcase/defense/defense.pptx) · [逐页讲述提纲](../showcase/defense/defense-notes.md) · [排版与媒体回读](../showcase/defense/defense-verify.json) · [现场放映](screen.md#正式放映--十个片源)

![中文答辩全页](../showcase/defense/defense-overview.jpg)

沿用 D06 校正过的对比和讲述路线，第 13 页对应原图合辑，第 15 页改用 [W80 交付版复测](realtime.md#正式双景六镜的连续读回)。239 个可编辑文本框，29 个源图，1,925 个非空讲述字符。每页文字、原生备注与来源、边界、配图摘要、转换后的文字和标点均已回查。上方校样的等待事项在这版完成。作者、学校和实际贡献需由答辩者按事实填写。
