# V3.0 制作日志

## P3 · 承霁殿

2026-12-15，平台核实为 Codex Cloud，running、connected、当前观察有效，4 CPU 配额、32 GiB，无可见 NVIDIA 设备。Python 3.11、bpy 4.5.17 LTS 2f5ec98689b8，Cycles CPU 固定四线程、AgX Medium High Contrast、OIDN。Token 与显存未测。下列每组目录的 run.json 和 frames.jsonl 记录命令、实帧姿态、采样、耗时、进程峰值 RSS、字节数和校验值。低采样只判造型和明暗，采样不同时不把去噪差异当作改善。

**原件检查**　[清单](imperial-checkpoints.json)两份 S05 大小与 SHA-256 通过。日景重开无外部路径。[A](../evidence/v3/S05/A.png) 继承原相机与二次雾，其余新机位关闭合成与飘雪。800×450，6 采样，第 1 帧，种子 731。A 缩图能读出前门和主殿，但远庭偏淡。[Tile](../evidence/v3/S05/Tile.png) 中短杆在平雪上突然结束，瓦当像六边形扣子，缺板瓦和滴水；[Lintel](../evidence/v3/S05/Lintel.png) 托架被连续暗块埋住；[Bay](../evidence/v3/S05/Bay.png) 的门心全红，格子重复，[D](../evidence/v3/S05/D.png) 匾额空白。先改最靠前的瓦雪交界，再改梁与门。

**S06 · 瓦作试装**　[Tile](../evidence/v3/S06/Tile.png) 与 S05 同条件。明间宽 68/11 m，分 20 沟，每垄筒瓦在板瓦侧上搭接，口部伸出旧檐，莲瓣和滴水独立成形。明暗开始显示接缝和沟底，优于短杆。只在中央试装，左端仍能看见旧杆。中间雪缘切面近乎垂直、几处遮挡当面；坡面波形整齐；釉色过匀。先修雪缘，保留瓦作，未扩到两翼。[门心](../evidence/v3/S06/Bay.png)未做设计改变。

**S07 · 雪唇**　[同机位 Tile](../evidence/v3/S07/Tile.png)。沿雪唇增加回卷剖面，在垄脊处退让，用厚度与沟底相交。中间四枚当面重新可读，右侧出现被风刮开的瓦缝和明暗节奏。局部露釉碎点偏多，颜色和高光尚需旧化。保留 S07，转向原 Lintel 中被遮挡的承托。
