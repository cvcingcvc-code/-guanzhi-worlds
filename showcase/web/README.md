# 观止·山河 · 可嵌入三维组件

[下载 guanzhi-viewer.zip](guanzhi-viewer.zip)　·　[接入指南](../../web/README.md)　·　[画质与实测记录](../../docs/realtime.md)

解压后保持 `guanzhi/` 目录结构。将目录放入授权测试站的静态资源根目录，通过 HTTP 访问 `/guanzhi/`，可并排试用 JavaScript 组件和 iframe。页面内可换场景、换镜头，调整雨雪、推拉镜头和启停自动运镜。每次只加载当前镜头用到的模型。镜头的活动范围有限，离线运镜另见[影片](../films/)。

整包 10,278,853 字节。含十二个 GLB、两档投影贴图、样式、接口声明、示例、中文文档与第三方声明。无需接入外部服务。解压后计 64 个文件，13,386,944 字节。[逐文件 SHA-256](../../evidence/web/portable/package.json)与[浏览器回读](../../evidence/web/portable/readback.json)可核对。

在已安装依赖的授权云端从仓库根目录复验，输出目录须为新目录。

```bash
npm --prefix web run build
python3 web/tools/portable.py showcase/web/guanzhi-viewer.zip build/component-readback --check
cmp evidence/web/portable/package.json build/component-readback/package.json
node web/tests/portable.mjs build/component-readback
```

若要从源码另建压缩包，将第二条命令的压缩包名换成新路径并去掉 `--check`。可用 `cmp` 与本版逐字节比对。

## 独立构件

[下载 guanzhi-parts.zip](guanzhi-parts.zip)　·　[嵌入示例](../../web/parts/README.md)　·　[明间与篷船的拆装记录](../../docs/parts.md)

浏览建筑和河道用上方的双景组件。要自由旋转、拆合、换灰模、看单层细节，用这个独立包。解压保留 `parts/`，由同一获准使用的静态服务提供。包内 13 项共 4,300,668 字节，ZIP 为 1,559,484 字节，见[校验清单](../../evidence/web/parts/package.json)。网页只请求当前展品的模型。

~~~bash
node web/tools/parts_site.mjs build/parts-readback
python3 web/tools/parts_package.py build/parts-readback showcase/web/guanzhi-parts.zip build/parts-check --check
cmp evidence/web/parts/package.json build/parts-check/package.json
node web/tests/parts-input.mjs build/parts-check build/parts-input-check
~~~
