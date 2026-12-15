# 回望水巷 · 南岸

[江南主线](jiangnan.md)选了前景的灯、船与桥洞。主镜头都朝北，从这些角度看不清转弯后的两岸高差。用同一处河湾向南看，在屋顶、白墙和桥的关系里寻找另一幅静帧。保留 J91 原工程及三条正在输出的运动轨道，以下均为独立分镜。

## J93 · 沿弯水寻找视点

东廊正前方的雾和桥挤在一起，茶席画面只给水面留了一角，白墙没有形成轮廓。先处理最后一点。沿弯水试五个视点，相同第 84 帧、496 × 279、4 样、3 反弹。在 [J91](snapshots/J91.json) 内复用同一份北向航道和双通道雾量。

|机位|观察|
|---|---|
|[桥南瓦上](../evidence/jiangnan/J93/J-rooftop.png)|柳干压住石桥的左半面，两侧山墙都被切掉。|
|[桥顶朝北](../evidence/jiangnan/J93/J-headland.png)|弯水第一次明显，但近岸瓦房在右侧贴边，中间水面太空。|
|[弯心朝北](../evidence/jiangnan/J93/J-turn.png)|近瓦占了右下近四分之一，灯窗对着大块水，左岸生活物太少。|
|[北岸俯拍](../evidence/jiangnan/J93/J-rainwall.png)|两侧屋檐框住石桥，下方河面适合放船。留作俯视参照。|
|[河湾回望](../evidence/jiangnan/J93/J-cove.png)|灯窗引出东侧层层叠起的粉墙，桥洞里只有半条船，桥上露出块状旧远景。保留。|

## J94 · 船灯从哪儿进入

桥前缺运动，北岸缺近景，原船只在桥洞里露出半片。先将船沿原弧长轨道移动到 −15.862 米，连带船尾迹、橹叶入水扰动和舟子，不拉伸时间。[雨墙同角度](../evidence/jiangnan/J94/J-rainwall.png)中船灯把视线引向桥洞，代价是船尾和人被截在下沿。向高处后退看[近瓦](../evidence/jiangnan/J94/J-tiles.png)、[上游](../evidence/jiangnan/J94/J-upriver.png)和[弯心上空](../evidence/jiangnan/J94/J-bight.png)。桥两侧粉墙有了前后，仍只能看见船头，南岸直排窗在高处越来越明显。放弃继续升高，保留船路，转向较低的河湾。

```bash
scripts/cloud.sh scripts/river.py build/shores J-rooftop J-headland J-turn J-rainwall J-cove --base J91 --revision 93 --width 496 --samples 4
scripts/cloud.sh scripts/river.py build/high-bank J-rainwall J-tiles J-upriver J-bight --base J91 --revision 94 --width 496 --samples 4 --station -15.862
```
