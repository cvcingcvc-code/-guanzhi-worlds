# 第三卷调度实录

时间为 2026-12-28 UTC。A0 使用 Codex Cloud，在同一份检出上收件。以下任务基线均为 `e3d4134dd25eb025b089d48d6b89bb3d9e02c5ec`。项目只允许 A0 处理共享入口、集成和本分支普通推送。

## 调度能力

07:21–07:22 检查了已注册的工具、插件目录（查询 Orca）、云端桌面应用和窗口、可执行文件与进程。未找到 Orca 任务接口、命令或窗口，也没有接入用户本机。因而 Orca 的分派、并发、自动回收均未得到验证。下列各项是入口文件允许的 **Codex 原生子代理**，路径是本次会话中的任务名，没有 Orca 窗口号。首次查看仅有 A0。会话为持续模式，无额外定时任务。

| 任务与时刻 | 责任人及输入 | 输出、核验与状态 |
| --- | --- | --- |
| D0-P1 07:22:20–48 | `/root/a1`，只读六镜 | 已见 running 和自动回报。核对 `scenes/v3/carpentry.py` 78/120、`elevation.py` 30–40 的共用柱头和 `scenes/jiangnan/voyage.py` 11–42 的弧长插值。坡路应另计高度及落脚约束。 |
| D0-P2a 07:22:58–07:23:18 | `/root/a1`，依赖 P1 通过，只读四个指定来源 | 已收回。官方来源可读。A0 交叉核对了崖高、楼层沿革、覆斗顶和三兔的原文。 |
| D0-P2b 07:23:04–22 | `/root/a7`，依赖 P1 通过，只读 Web 清单与测试 | 07:23:06 见两项同时 running。回报自动到达。A0 抽查 `scripts/setup-web.sh`、`web/tests/viewer.mjs` 418–451 与 `portable.mjs` 49–58。 |

## 制作任务

| 编号与责任 | 前提 | 独占范围及交付 | 回收标准和进展 |
| --- | --- | --- | --- |
| D0–D4，A0 | 身份、分支和 P1/P2 | `scripts/dunhuang.py`、`scenes/dunhuang/` 顶层、主记录与镜头 | D00 已复开并比对 RGB。进行三方向对照、近远景构件、整场。 |
| D1-R、D3-S，A1 兼 A2，07:23:45 | P2a | `docs/dunhuang/{REFERENCES,LANDSCAPE}.md`、`scenes/dunhuang/landscape/` 和同名试算、证据子目录 | 进行中。核资料、坡面步态、风水响应、昼夜三镜。 |
| D8-W，A7，07:23:56 | P2b、旧 Web 锁 | `web/dunhuang/`、`docs/dunhuang/INTERACTIVE.md`、试算和证据的 web 子目录 | 进行中。尺标、真实 GLB、构件、恢复、桌面和窄屏、旧六镜回归。 |
| D5-F，A4，07:24:19 | P2、独立人物镜 | `scenes/dunhuang/flight/`、`docs/dunhuang/FLIGHT.md`、同名试算和证据子目录 | 进行中。看托莲手势、解剖、飘带与骨骼连续段，在重开工程中核对。 |

试算根为 `build/dunhuang`，证据根为 `evidence/dunhuang`。子代理只做轻量试渲，正式帧段由 A0 排队。完整验收另交给没有制作对应镜头的评审者。

### 指定命令复测

07:26:59 在目标检出按追加指令依次执行 `orca status --json` 和 `orca skills get orchestration --full`。两次均为 `orca: command not found`，退出码 127。仓库未包含该程序，当前接口也没有 Orca 适配器。没有取得该版本的官方调度指南，未创建或冒称 Orca Worker，Orca 唤醒未验证。未安装不明同名包。继续使用上述已实测的原生代理。A0 是唯一调度入口。

### 本地 Orca 预接入

07:38 收到新增协作要求。A0 保留原生 A1、A4、A7，不新建同工单。07:45 三者均在执行。云端加入[收件与回传](../../coordination/README.md)，[离线验证](../../coordination/VERIFICATION.md)和实际空队列巡检已分开记录。远端只接受获授权协调者新增的惯例 JSON。每轮起止、提交前后和恢复时核对远端。A0 独占 `coordination/` 中除收件箱外的状态与代码。

### 08:05 UTC 回收

A1/A2 的 D3-S 完成。A0 抽看三镜各自的首中尾、沙丘步态与月牙泉靠岸连续段，核对四个源文件与 O09 拍摄副本逐个相同，在随卷工程独立复查了步态、岸线、相机与夜景回填。[外景手记](LANDSCAPE.md) · [外景工程](../../showcase/dunhuang/projects/README.md)。仍须正式成片检查水面闪烁。

08:05:44 将同一代理切换为 D9-R1，只读评审未参与制作的单间及飞天。依据 `f5f2962`、D08 工作副本和 F14b–F18 实图，不写共享文件、不推送。A0 正核实 D08 支承检测和 D09 托座修正。
