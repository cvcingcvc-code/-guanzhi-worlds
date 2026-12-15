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
