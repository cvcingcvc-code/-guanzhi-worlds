# 柳梢的青边 · 逐样计算空气透视

## K01 · 雾量何时求平均

东廊原片 155 帧柳梢有高频跳点，听雨桥栏板上方的天空发白，远山和枝干交界有青色脏边。先找最显眼的逆光柳梢。保留原场景、12 样、分辨率、种子、光线与调色前的相机。一次 Cycles 渲染同时写出同一幅无合成画面、旧雾量、新雾量、命中率和两张合成图。局部渲染时自适应降噪的边界可能和原整幅渲染不同，逐张比较时使用这次渲染中的两个输出。

|同一渲染的输出|J56 第 155 帧，每格 448 × 192，左上角 320、0|
|---|---|
|原合成|![旧雾](../evidence/jiangnan/air/K01/old-0155.png)|
|新合成|![新雾](../evidence/jiangnan/air/K01/weighted-0155.png)|
|原雾量|![原雾量](../evidence/jiangnan/air/K01/previous-0155.png)|
|新雾量|![新雾量](../evidence/jiangnan/air/K01/alpha-0155.png)|

[无雾画面](../evidence/jiangnan/air/K01/clean-0155.png)上叶片完整。[几何覆盖率](../evidence/jiangnan/air/K01/hit-0155.png)半黑半白的位置正是雾量的异常峰。这里的灰度图经过显示变换，只看形状，不按灰度反推数值。原工程将世界的线性 Mist 通道乘回 2030 米，再将扣除 5.86 米近区后的正距离 d 映射成 `1 − exp(−0.01854 × d² / (d + 49.66))`。在密叶和天空交错处，一个像素中部分样本对着天，部分落在十几米外。先平均距离，可能得到几百米。此时雾量几乎为一，天空淡出又尚未开始。叶片因此被雾的颜色盖掉。

保留原消光曲线。通过 Blender 自定义数值输出通道 AOV 逐条相机光线记录雾量与表面覆盖率，天空按未命中部分补回原有 8% 雾色。排除雨丝等空气特效，不把它们当成遮挡后方全部几何的墙。光照、材质表面输出和雾色都未改。最后仍按估计出的平均雾量混合整像素的成像颜色。它没有逐路径计算雾中散射，也没有校正一个像素内雾量与亮度的协方差。远山交叠处仍有少量破碎的叶尖，下一步专查。

|同法检验听雨桥 J82，第 84 帧，704 × 396，7 样|结果|
|---|---|
|![原始](../evidence/jiangnan/air/K01arch/old-0084.png)|原顶栏开口和瓦线青边明显，柳树右缘过白|
|![样本](../evidence/jiangnan/air/K01arch/weighted-0084.png)|叶尖与拱顶轮廓变细，背景暖窗和船体暗部仍在，保留|

[东廊记录](../evidence/jiangnan/air/K01/run.json) · [听雨桥记录](../evidence/jiangnan/air/K01arch/run.json) · [脚本](../scripts/ray_mist.py)。两次渲染均完成六个通道的文件核验，退出时 Blender 报告两个未释放内存块合计 0.000130 MB，进程正常结束。单帧不能据此推断连续 168 帧的变化。

```bash
scripts/cloud.sh scripts/ray_mist.py checkpoints/J56.blend build/restudy-arcade
scripts/cloud.sh scripts/ray_mist.py checkpoints/J82.blend build/restudy-bridge --frames 84 --width 704 --crop 0 0 704 396 --samples 7
```
