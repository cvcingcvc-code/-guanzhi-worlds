# 从体块到听雨桥

|原始体块 J00|精修几何 J56|
|---|---|
|![体块](J00-clay/J-stern-study.png)|![精修几何](J56-clay/J-stern-study.png)|

![东廊，船出桥影](../../stills/river/J56/J-stern.png)

第一行分别恢复[原始水巷](../../../docs/snapshots/J00.json)和[东廊](../../../docs/snapshots/J56.json)可编辑工程。以 J56 第 84 帧的相机位置、旋转、31.07 mm 镜头和 11.025 米焦平面拍摄。两张灰模的材质覆盖、照明、曝光和 1280×720 画幅一致。J00 的桥心与台脚存在断口，早期篷顶没有分段、人物和灯。J56 使用独立券石、通透桥栏、错落山墙和水阁，船上加了摇橹人、篷弓、竹篮、系缆与船灯。灰模覆盖了湿石、水面和窗纸的光学材质，关闭余雨与雨圈，水面只能看尺度和起伏。下图为 1920×1080 成品原片，恢复水面折反射、材质、天气和原有灯光。船的位置和桥券尺度在制作中有过调整。

在已授权的云端执行以下命令可以按相同机位重渲。

```bash
python3 scripts/restore.py J00 J56
for source in J00 J56; do
  scripts/cloud.sh scripts/plates.py "checkpoints/$source.blend" "build/$source-clay" \
    --mode clay --frame 84 --width 1280 --samples 9 --bounces 3 \
    --pose-from showcase/stills/river/J56/frames.jsonl --sun -45 32 --no-blur
done
```
