# 双景展板 · 从中轴到水边

两张竖式 A2 展板，420 × 594 毫米。适合在毕业展上并排看。保留整幅 16∶9 横景，下半版展示近景、拆件和人眼高度的取景差异。字和引线可在 PPTX 中修改，PDF 用于固定版式。字体为 Noto Serif CJK SC 与 Noto Sans CJK SC，图形印使用[片头的原创图形](../scripts/film_titles.py)。不填虚构的人名、校名、标志或获奖信息。[署名和工具分工](interview.md)应随作品说明一并保留。

## H01–H05 · 第一次复盘

![两页纸面校样](../evidence/exhibit/H05/panels-overview.jpg)

五轮使用同样的 1080p 底片、A2 纸张、导出工具和缩略尺寸。每版存 PDF 实际栅格化的对照、原始版面位置、图片摘要和检查表。H01 至 H04 的程序可分别用本轮目录里的 `version.diff` 从 H05 的[排版源程序](../scripts/panels.py)还原。已重放差异并逐字节核过。

|轮次|看图与改动|
|---|---|
|[H01](../evidence/exhibit/H01/panels-overview.jpg)|主画面留得完整。小图的红伞贴到裁边，提梁不全，拆件看不出哪个是板瓦。先解决小图构图。|
|[H02](../evidence/exhibit/H02/panels-overview.jpg)|分别向御桥右侧、茶室左侧取景，人物和壶有了余地。瓦层仍需名称、船架与船壳难对应、构件左边空。先补构件引线。|
|[H03](../evidence/exhibit/H03/panels-overview.jpg)|按正交构件图实际像素位置落九条线，篷弓与长橹分开，斗栱没有被线盖住。两景标题下色调相近、导语偏浅、页脚词语无法解释工艺。保留引线，改文字层次和配色。|
|[H04](../evidence/exhibit/H04/panels-overview.jpg)|宫殿用朱红，河岸用青绿。右端取相机焦距，页脚分别标出离线渲染与互动实现。江南楼上的圆窗只剩一截，图下字偏细，绿色小标题与棕线混在一起。优先把圆窗取回来。|
|[H05](../evidence/exhibit/H05/panels-overview.jpg)|从右侧让出一段粉墙，花窗可辨，船仍在桥洞下方。正文和小图说明稍大，江南引线同色。保留 H05，河道右岸有一部分在裁框外，可回看[完整取景](../showcase/stills/river/J139Pprint/J-porcelain.png)。|

[版面核验](../evidence/exhibit/H05/panels-verify.json)从两页读出 43 个原生文本框，核对标点、备注、字形与图像边界。透明图只允许文字和引线落到没有不透明像素的空白处，另留保护边。把一张同尺寸照片错置到主图位置时，检查拒绝了两次替换。原 18 页答辩 D06 与 14 页作品集 Q05 均能按旧检查表重读。

[印前查看](../evidence/exhibit/H05/preflight.json)解出 11 个嵌入字体子集。比较 PDF 内六幅彩色摄影图与原渲染，每个 RGB 像素都相同。两张透明构件图的透明度一致，按浅纸色合成后最大相差 1 个码值。以 PDF 内的置入尺寸计算，校样主图约 126 ppi，明间与船分别约 184 和 221 ppi，四张局部配图约 302 ppi。展板校样用于取舍版式，主图另从同工程按两倍线性分辨率渲染，保持原取景、采样和调色。这里验证文件，还未实物打样、按具体纸张做色彩转换或检查展厅光照。

```bash
scripts/export_book.sh panels build/paper-review --study
python3 scripts/folio_verify.py build/paper-review panels --preview
python3 scripts/panel_proof.py build/paper-review
```

展板沿用[答辩导出环境](defense.md)。页面采用浅纸底，四周留白，不含印厂专用出血和裁切标。图中说明是模型的设计尺寸。拆解图分层距离不代表实际安装间隙，不用于施工。

## 一橹近岸 · 原大检查

[原始 3840 × 2160](../showcase/exhibit/J132P/J-weir.png)从 [J132P](snapshots/J132P.json) 恢复，沿用第 84 帧、30.561 mm、36 采样、4 次反弹、关闭快门模糊，原生渲染。用原片相同的 [R02](../showcase/exhibit/J132Pprint/receipt.json) 输出[印片](../showcase/exhibit/J132Pprint/J-weir.png)。[四处局部](../evidence/exhibit/J132P/detail.json)左边是原 1080p 仅为并排放大，右边为此次 2160p 不缩放的取样。

![桥名、蓝布、舟子和橹尖](../evidence/exhibit/J132P/detail.png)

从水面看到桥后，暗的船帮和背光墙面沿河道右岸连成一片。蓝印花布多了弯折的细白边，斗笠经纬、蓑草尾端和橹尖碎光都比放大旧片清楚。桥名旁边两道石线的转角偏直，舟子眼睑和眉形都像短划，胡须与衣领在阴影里粘成一块。先保留这版原件并另做局部检查。色差记录包含采样、降噪和缩放差异。

~~~bash
scripts/cloud.sh scripts/plates.py checkpoints/J132P.blend build/weir --mode beauty --frame 84 --width 3840 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/finish.py build/weir build/weir-print R02 --still
scripts/cloud.sh scripts/verify_print.py build/weir build/weir-print build/weir-print/receipt.json
scripts/cloud.sh scripts/exhibit_detail.py J132P build/weir-review
~~~

最后一行复核仓库中已存的两个尺寸，前三行是独立重渲。

## 万重宫阙 · 原大检查

复开 [S85](snapshots/S85.json)，沿用 40 采样、4 次反弹、同一相机、同一光照的第 84 帧。独立出 [3840 × 2160 原片](../showcase/exhibit/S85/A-rise.png) 与 [T05 印片](../showcase/exhibit/S85print/A-rise.png)。[记录](../evidence/exhibit/S85/detail.json)核实源工程、成像设置和两套印片，各取四处局部。左为原 1080p 等比例放大，右为 2160p 原大取样。

![雁翼、正殿、御阶与宫门](../evidence/exhibit/S85/detail.png)

雁行头颈和暗色翼端保留，远处的瓦垄穿过薄雪。正檐看得见金边、门扇格心与灯穗，阶中云纹浮雕的背光面能连起来读。暗门仍压在画面下沿，能分辨券石和门内侧金点。最远的山墙、树杈和翼尖细节仍由薄雾或有限像素收去，保留这些层次，不作全局锐化。

~~~bash
scripts/cloud.sh scripts/plates.py checkpoints/S85.blend build/axis4k --mode beauty --frame 84 --width 3840 --samples 40 --bounces 4 --no-blur
scripts/cloud.sh scripts/finish.py build/axis4k build/axis4k-print T05 --still
scripts/cloud.sh scripts/verify_print.py build/axis4k build/axis4k-print build/axis4k-print/receipt.json
scripts/cloud.sh scripts/exhibit_detail.py S85 build/axis4k-review
~~~

## 一橹近岸 · 最终制版

[两张 A2 展板 PDF](../showcase/panels/panels.pdf) · [可编辑 PPTX](../showcase/panels/panels.pptx) · [版面](../showcase/panels/panels-verify.json) · [印前核对](../showcase/panels/preflight.json)

![双景展板正式版](../showcase/panels/panels-overview.jpg)

京华保留 S85。江南先按[舟子五轮](cove.md#展板上的舟子--j140j144)、[题额和握姿五轮](cove.md#听雨桥与握橹--j145j149)完成 J149P，再从独立恢复的工程出整幅。[3840 × 2160 原片](../showcase/exhibit/J149P/J-weir.png) · [R02 采用图](../showcase/exhibit/J149Pprint/J-weir.png) · [等比例取样回执](../evidence/exhibit/J149P/detail.json)。30.561 毫米，J-weir 的第 84 帧，36 样、4 次反弹、种子 3527，关闭快门模糊。墙钟 1,166.441 秒，峰值 RSS 5,718.82 MiB。并发条件与旧片不同，不作提速依据。

![两侧都是 UHD 原生像素，左 J132P，右 J149P](../evidence/exhibit/J149P/detail.png)

第一排，题额两侧的线圈换成石面莲纹，体积小于中央的桥名。第二排，竹篾的细纹能与下方的蓑草相接，帽内可见眼眶、唇线和须束。第三排，靠袖口一侧的指根连上掌面，拇指托着木柄。末排回看橹尖，入水处和灯影延续原有接触。缩回整张 A2，三处新细节都没有压过船灯和桥拱。选 J149P。保留近看手指和皮肤略平、远处柳叶细密的限制。原先 1080p 静帧、影片与网站维持原版本，展板专用工程在作品包的 `process/studies/J149P.blend` 中。

两页最终纸幅为 420 × 594 毫米，43 个原生文本框，8 个图源。确认 11 个嵌入字体子集。两张主图均约 252.08 ppi，六张不透明图像与源图逐像素相同，两项透明构件的透明度相同，纸色合成后最大差 1 级。检查范围为文件，未做印厂打样、CMYK 转换、出血或裁切标。需要更换作者和学校信息时从可编辑文件另存。

~~~bash
python3 scripts/restore.py J149P
scripts/cloud.sh scripts/plates.py checkpoints/J149P.blend build/print-river --mode beauty --frame 84 --width 3840 --samples 36 --bounces 4 --no-blur
scripts/cloud.sh scripts/finish.py build/print-river build/print-river-color R02 --still
scripts/cloud.sh scripts/verify_print.py build/print-river build/print-river-color build/print-river-color/receipt.json
scripts/cloud.sh scripts/compare_landing.py build/landing-comparison
scripts/export_book.sh panels build/full-panel
~~~

最后两行以仓库里已核实的两套原生 4K 文件为输入。复核新出的对照稿时，用 `--root` 指定含有 J132P、J132Pprint、J149P、J149Pprint 四个目录和对应回执的路径。
