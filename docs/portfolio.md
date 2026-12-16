# 观止 · 山河 · 作品集的编排

[一分钟介绍、追问、分工与简历用语](interview.md)　[逐页演练、放映和三维实演](screen.md)

用两处原创三维场景讲清一项判断如何改变画面。开场由走在桥上的人给宫阙定尺度，结尾沿着船让观看者自己调整视点。14 页横版，图片来自实际渲染或浏览器测试。可编辑文字和讲述提纲另存。每页备注指回原工程、试片或过程记录。

## Q01–Q05 · 版式校样

**Q01**　封面红伞和第二页的尺度关系明确，但[第二页](../evidence/portfolio/Q01/review-2.jpg)提前用掉中轴与东廊两幅主图，[第三页](../evidence/portfolio/Q01/review-3.jpg)裁掉了文字所指的券门和御桥。先找回完整画幅。

**Q02**　[换成长廊与茶席](../evidence/portfolio/Q02/review-2.jpg)，图宽留出走向。中轴原来的下方文字和主体争位置，竖向裁切还丢掉了飞雁的留白。把文字收进一行，[主镜](../evidence/portfolio/Q02/review-3.jpg)还原 16∶9。继续看[单间](../evidence/portfolio/Q02/review-5.jpg)和[材质](../evidence/portfolio/Q02/review-6.jpg)，前者能从柱础看到瓦沟，后者的灰模对照较小，只用来读屋面轮廓。

**Q03**　最先缺的是江南场面，另外两点是船与桥的位置和人物尺度。加入[高处的南埠](../evidence/portfolio/Q03/review-07.jpg)，再切到[廊内](../evidence/portfolio/Q03/review-08.jpg)。[贴水机位和同船拆解](../evidence/portfolio/Q03/review-09.jpg)同页，橹尖在画面内，最后从另一侧看[拱下](../evidence/portfolio/Q03/review-10.jpg)。

**Q04**　试排[白斑实拍](../evidence/portfolio/Q04/review-11.jpg)、[转焦](../evidence/portfolio/Q04/review-12.jpg)、[浏览器](../evidence/portfolio/Q04/review-13.jpg)和[分工](../evidence/portfolio/Q04/review-14.jpg)。放映测试发现第九页页码进入透明图片外接矩形，另有两个问题。桥角对照缺少明确的帧号，触屏截图大半是弹窗外的暗色遮罩。暂停使用这一版 PDF。

**Q05**　[页码](../evidence/portfolio/Q05/check-9.jpg)移到图左边的标题栏。为四列补上[实拍帧号](../evidence/portfolio/Q05/check-11.jpg)，[模拟触屏](../evidence/portfolio/Q05/check-13.jpg)保留交互面板、去掉上下大块空白，另标双指推拉和复位。按相同条件重新导出。[完整校样](../evidence/portfolio/Q05/portfolio-overview.jpg)与[读回记录](../evidence/portfolio/Q05/portfolio-verify.json)覆盖 14 页、21 份图源、96 个原生文本框，以及提纲中 996 个非空字符。

### 第一次五轮复盘

保留画幅边界，放大能够说明问题的构件。主画面带短说明，过程页展示同镜头的前后变化。初版的第七和第九页采用 800 宽分色样片，第十二页是焦点试帧，第十三页引用 [F07](../evidence/web/folio/cinema/) 环回实拍。交付版换用高清静帧、实际输出流中的首末帧和同版网站实拍。片名、内容和分工以最终回读为准。

## 重建方法

使用已授权的云端。先装好[展示站和文档工具](defense.md)，在项目根执行。校样可独立复查，运行时若已有两幅南岸高清图，会优先取高清。每次选择未使用的输出目录。

```bash
scripts/export_book.sh portfolio build/review-book --study
# 以下使用已完成的六镜、合辑和网页实测。原接片机只需要摘取一次，已归档的两帧可以直接复用。
scripts/cloud.sh scripts/book_frames.py build/graded-J90 showcase/films/J90 evidence/portfolio/tea 1 168
scripts/export_book.sh portfolio build/print-book
python3 scripts/folio_verify.py build/print-book portfolio
```

[抽帧程序](../scripts/book_frames.py)同时核对影片、印片回执、逐帧摘要与原件。开发时在首条七秒东廊 J56 上完整跑通，首末两帧共 2,487,777 字节。[作品集源码](../scripts/portfolio.py)的每张图片都有来源清单，校验时需保留仓库相对路径。

## 正式作品集 · 14 页

[PDF](../showcase/portfolio/portfolio.pdf) · [可编辑演示文稿](../showcase/portfolio/portfolio.pptx) · [逐页说明](../showcase/portfolio/portfolio-notes.md) · [版式复核](../showcase/portfolio/portfolio-verify.json) · [分工与面试问答](interview.md)

![作品集全页](../showcase/portfolio/portfolio-overview.jpg)

沿用第五版的镜头大小，换入交付画面、实际转焦和同版展页的桌面及触屏模拟截屏。14 页，96 个可编辑文本框，21 份原图，996 个非空讲述字符。PDF 逐页回读，PPTX 可改文字和备注。第 7 页为 J139P 的高处，第 9 页为 J132P 的水边，A2 另开大幅制版。第 13 页可以切入[交互放映](screen.md#正式放映--十个片源)。请按真实制作经历说明构思、反馈、自主工具执行和人工修改。
