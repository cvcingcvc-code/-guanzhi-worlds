# 问境 · 观止山河 | 竞赛演示与证据

**内部准备，未报名、未提交。** 以游戏分支 `codex/wenjing-story-walk` 为准。历史毕业材料另见[答辩](defense.md)，两者分开保留。

## 候选赛道

| 方向 | 现场先演什么 | 接着给出的证据 | 需要主动说明的边界 |
|---|---|---|---|
| 中国大学生计算机设计大赛等计算机设计方向 | 先输入家庭问题，追问后展开来源。再演示听位投影、变焦与接管 | [本地判别](guide-evaluation.md)、[三维深度读回](../evidence/walk/115-depth.json)、[同源契约](../web/walk/src/contract.ts)、[性能与复现](performance.md) | 软件光栅器无法代表实体手机。检索由规则和已编条目驱动 |
| 数字艺术、交互媒体、虚拟现实 | 沿岸轻行与快走，比较白鹭反应，登舟听水，留一处声音给咏雪 | [艺术记录](art-direction.md)、[场景构件](parts.md)、[三种听位](../evidence/walk/115-river.jpg)和[纪念笺](../evidence/walk/115-edition.jpg) | 实时场景与历史地点分开，明确程序美术和 AI 参与。没有头显适配结论 |
| 中国国际大学生创新大赛等创新创业方向 | 从交接家业的问题进入家书，再从一份茶寮稿件试走到三站课包 | [策展工作台](curation.md)、[三站试点与成本](commercial.md)、[初游观察](user-research.md) | 试讲样稿、客户假设和真实订单分开，真实受试者与订单证据均为零 |

**通知核查**　2026-12-26 UTC 尝试访问[计算机设计方向候选入口](https://jsjds.blcu.edu.cn/)、[数字艺术方向候选入口](https://www.ncda.org.cn/)、[创新创业方向候选入口](https://cy.ncss.cn/)和[教育部](https://www.moe.gov.cn/)。云环境访问受限，未读到目标年度通知。这些入口仅供后续查找，不能证明当前资格或规则。目标赛事、组别、年度及报名学校均未确定。

确定方向后再取得通知正文与附件，分别记录发布单位、日期、原始地址、访问日期、条款页码、复核人。逐项对照参赛资格与团队人数、跨校或指导限制、已公开代码及往届作品限制、AI 使用与声明、作者贡献、外部素材、作品权属、交付格式和匿名化、文件大小、作品时长、演示设备、报名与提交期限。任一未知条款保持待查。不可据内部时长推断主办方要求。

## 第 115 轮构建的内部模拟复核

这是项目方自查的证据分，非正式评委意见。每项先看真实操作和可复验成果，再记录缺失项。不依此宣布通过验收或预言名次。

| 维度 | 内部暂计 | 可以查验 | 暂扣依据 |
|---|---:|---|---|
| 创新性 | 15 / 20 | [问题切入](../evidence/walk/103-follow.jpg)、[选择在先](../evidence/walk/90-choice.jpg)、[作品](../evidence/walk/115-edition.jpg)、[本机试走](../evidence/walk/109-local.json) | 真实用户新问法和策展人独立复用未测 |
| 技术实现 | 14 / 20 | [角色与碰撞](../web/walk/src/navigation.ts)、[知识图谱](../web/walk/src/archive/graph.ts)、[着色](../web/walk/src/echo-lens.ts)、[消息契约](../web/walk/src/contract.ts) | 实体显卡、端侧帧率和延迟待验，真实模型未接 |
| 视觉艺术 | 11 / 15 | [实机对照](art-direction.md)、[船行](../evidence/walk/114-ahead.jpg)、[近水](../evidence/walk/115-river.jpg) | 自由视角近看、材质细节与人体连续动作仍可提高 |
| 游戏与交互 | 12 / 15 | [三站实玩](../web/walk/tests/night.mjs)、[历史记录](../web/walk/tests/history.mjs)、[家书](../web/walk/tests/family.mjs) | 部分内容仍重文字，首次操作独立成功率未知 |
| 文化与历史 | 6 / 10 | [古籍核对](cultural-audit.md)、[版本和条目](../web/walk/src/archive/knowledge.ts) | 文献、释读和英译未获专家复核，虚构借景不能替代历史地点 |
| 工程完整性 | 8 / 10 | [验收账本](acceptance.md)、[异常恢复](../web/walk/tests/recovery.mjs)、[切境与资源](../web/walk/tests/devices.mjs) | 真实设备覆盖、同一版长测及整版复验仍需更新 |
| 商业与用户验证 | 4 / 10 | [交付册](../evidence/walk/110-packet.json)、[工作台](../evidence/walk/108-ui.json)、[观察准备](user-research.md) | 未取得外部交付签收、课堂数据、节省工时或成交证据 |

合计 70 / 100。把优先权给真实机交互和实证缺口。若新增了截图却未获得有效证据，分值保持原状。逐项事实以[验收表](acceptance.md)为准。

## 现场快速复演

- [五份分段稿](../web/walk/field/points.json)分别按 30、90、180、300 秒准备，另有 180 秒试点稿。时间是内部目标，并非实测讲解时长。三站演示详见[给王总的操作表](walk-demo.md)。
- 先试真实游戏，备用纸本路线。无法运行服务时明确告知改为图片讲述。提前准备[断网演示包](onsite.md)。
- 演示者先交代本人贡献和工具分工。原始工程看[素材台账](assets.md)，本轮另备[产品授权和 AI 辅助复核表](walk-rights.md)。参赛前由实际参与者核对署名，不能代签。
