# 烟雨江南 · 从河埠头往里看

按 [V3.0](roadmap.md) 执行，[雪景第一条 168 帧样片](../evidence/motion/S70/flight.mp4)已完成内部复核。江南在独立的 Blender 场景内从米制空文件生成。河道方向为 +Y，水线为 0，高程为 Z。桥、河埠、房屋、船篷和雨后水面均为原创设计，借鉴 [R01](references.md) 的前后遮挡和 [R04](new-references.md) 的船影、窄水和居住尺度。这两条仅参考已存的观片记录，未复制图像、工程或招牌。

每个 J 编号记录一次真实的修改和复拍。连续对照固定机位、帧、种子和采样，主动改变机位或光线会注明。各目录保留相机凭据和执行参数。使用对应提交重建历史实验，命令中的输出目录应为新目录。

**J00 · 第一次放样**　[中灰相机原图](../evidence/jiangnan/J00/J-water.png)与[保留基础材质](../evidence/jiangnan/J00a/J-water.png)均为 608×342、5 样、3 次反弹、第 84 帧。灰模仅覆盖材质并替换天光。艇位在桥前偏右，沿两段弯折向桥洞看。另测了[高位](../evidence/jiangnan/J00a/J-high.png)和[船头](../evidence/jiangnan/J00a/J-cabin.png)，前者看见转弯，但近瓦挡住左半，后者只有船头没有纵深。桥心因重复栏柱变黑，墩底漏出黑口，桥后的空白太亮，优先闭合石拱。

```bash
scripts/cloud.sh scripts/river.py build/start J-water --grey --save
scripts/cloud.sh scripts/river.py build/start-color J-water J-high J-cabin
```

**J01 · 石券桥**　J00a 的中央黑柱、河面上的桥基开口和拱肩整块灰影最明显。先按同一 6.84 米净跨拆为 27 段放射券石，拱肩石材依弧度收口，桥板逐级分开，栏杆与望柱沿坡落脚。相同机位重看 [J01](../evidence/jiangnan/J01/J-water.png)，中间只留一根石榴头，水面下延的桥墩挡住了黑缝，券弧两道。屋顶和窗仍然单调，桥洞背后还露着水面的尽头。

**J02 · 里河转弯**　J01 的桥洞后直见灰天，两岸房高相同，都是竖直窗块。改远岸折返方向，逐地块设进退、层高、封火山墙、挑檐和走廊。固定 [J-water](../evidence/jiangnan/J02/J-water.png) 时，洞后由水阁接住亮口，高低两岸分开了。[高视点](../evidence/jiangnan/J02/J-high.png)暴露了墙体剖面和瓦面相穿形成的白条，以及廊柱冒出屋面的短头。先改施工关系再深做屋瓦。

**J03 · 黛瓦与飞椽**　J02 高处有整片白条，檐口露柱，瓦面缺起伏。优先把墙头的上表面沉入屋面托层，依据实际出檐长度反求柱顶。重新铺仰瓦、筒状覆瓦、搭头、灰梗和端部上翘的清水脊。[高位](../evidence/jiangnan/J03/J-high.png)的白条和短木头已消失，近端仍有数个亮点，封火山墙上部还有一道弯线。[低机位](../evidence/jiangnan/J03/J-water.png)的左檐能读到细密边缘。下一步处理船旁两道大块岸墙。
