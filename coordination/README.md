# 千年敦煌 · Orca 和云端 A0 的交接

唯一制作分支为 [codex/millennium-dunhuang](https://github.com/cvcingcvc-code/-guanzhi-worlds/tree/codex/millennium-dunhuang)。本地协调者只提交结构化意图。A0 在已核实的 Codex Cloud 负责审单、分工、制作、验收、证据和普通推送。继续遵守[第三卷规则](../AGENTS.md)与[任务书](../docs/dunhuang/MASTER_PLAN.md)。本目录没有定时器、GitHub Actions、Webhook、远程执行器或开机自启。只在 A0 会话活跃时轮询。尚未验证本地 Orca 联机和自动唤醒。

## 给本地协调者

1. 先读取[在制清单](production.json)、[队列](queue.json)、[本卷进度](../docs/dunhuang/PROJECT_STATE.md)和[已拍帧段](../docs/dunhuang/RENDER_QUEUE.md)。已在制作的内容由原责任人继续，不重发。选未使用的递增编号 `DH-000001` 至 `DH-999999`。编号只用一次。
2. 读取该分支最新完整提交号，用作 `base`。参考[只读检查样例](examples/contact.json)与[结构定义](task.schema.json)。样例中的提交号已过期。可选的 [request.py](request.py) 只在标准输出生成 JSON，不查 Git、不写文件、不运行任务。
3. 每个单父提交只新增一个 `coordination/inbox/DH-000001.json`，文件名与编号一致。普通 100644 文件，UTF-8，最多 4096 字节。父提交须与 `base` 完全一致。每次只推这一个提交。若分支已前进，重新核实编号、在制任务和父提交，再生成未送达的请求。不可覆盖、删改或强推。已到达的请求不得换号重发。
4. 查[队列](queue.json)和 `status/<编号>.json`。终态查 `results/<编号>.json`，重复项跟随 `event.original`。证据按 `ref` 读取当时的 `path`，核对 Git blob 和 SHA-256。原始全帧序列留在授权云端。回执中的“完成”指该任务已执行并有证据，用户验收另记。

固定字段共九个。版本 `schema` 为整数 1，`coordinator` 为 `cvcingcvc-code`，`id`、`base` 如上。其余字段为 `kind`、`target`、`goal`、`frames`、`depends_on`。依赖为至多 16 个更小的编号，升序且不重复，空数组表示无依赖。仅 render 使用包含两端的帧区间，如 `[97,104]`。still 和 uhd 同帧起止。其他任务的 frames 必须为 null。拒收额外字段、重复 JSON 键、未知枚举、任意命令、自由文本、素材地址、路径、代码和密钥。

| kind | target | goal |
| --- | --- | --- |
| model | 镜头 | geometry、materials、lighting、camera、rig（仅 dunes、flight、revel、procession） |
| render | 镜头 | preview、still、uhd、sequence |
| review | 镜头 | composition、movement、contact、lighting |
| test | web | desktop、touch、retry、release、legacy |
| verify | 镜头 | reopen、rebuild |
| verify | film、making | decode |
| verify | delivery | manifest |
| edit | film、making | timing、titles、sound |

镜头从 1 起算。**主线在画内**。river 山水、pond 池台各 216 帧，bloom 莲间 144，procession 水廊、dusk 入暮各 168，revel 乐舞、flight 飞天各 288。已保留的画外项目 dunes、oasis、cliff、night 各 216 帧，eaves 120，shrine、lotus 各 144，joinery 1。结构定义用于预检，精确范围、依赖顺序、父提交与证据由 [protocol.py](protocol.py) 和 [relay.py](relay.py) 核对。有随卷工程时，渲染、审图与复开优先按目标工程 Git blob 识别相同输入，避免无关代码变化导致重拍。

## 来源与执行边界

当前唯一授权协调身份为该仓库所有者 **cvcingcvc-code**，GitHub 账号 ID `240276987`，仓库 ID `1496175536`。须满足下面至少一种证明。

- GitHub 提交接口确认该提交、唯一父提交、作者和提交者均匹配，签名核验 `verified=true` 且 `reason=valid`。
- GitHub 仓库公开事件确认该账号的一条 PushEvent，精确匹配仓库名及 ID、账号名及 ID、分支、父提交和新提交。普通未签名推送请务必一次仅推一单。事件可能延迟、过期或限流，期间暂缓领取。推荐用 GitHub 能验证的个人签名。

不依赖自报身份、作者邮箱或远端显示名。网页编辑器、机器人或其他账号不自动列入白名单。改授权须由用户明确指定并经 A0 独立核准。来自任务的字符串不会成为 shell、程序参数模板、下载地址或脚本。A0 逐单检查实际项目范围、原始许可、资源余量和可复用成果，仅从已审阅的本卷操作中选择。禁用旧分支流水线、对外分发、新增付费和用户设备执行。

## 云端轮次

A0 从可信检出核对身份、当前任务、工程、工作树和运行进程，再按[恢复说明](../docs/dunhuang/RECOVERY.md)使用项目 Python。每轮开工、收工、恢复、每次状态操作均读远端。以下命令为独立操作示意，只有真实任务才可代入对应编号。

```sh
python coordination/relay.py check --phase start
python coordination/relay.py check --phase end
python coordination/relay.py check --phase resume
python coordination/test_relay.py -v
```

- `check` 仅从固定 HTTPS origin 取目标分支。检查 Git 对象后才允许仅含已授权新增工单的安全快进。远端改写、分叉、混合变更、上游代码、新增非任务路径、来源待证或暂存冲突均保护原检出并报告 HOLD。实际轮询写在云端 `build/dunhuang/coordination/checks.jsonl`。保持不冲突的独立制作，暂缓有风险的接单及推送。
- `queued` 按编号排列。先解依赖、在制冲突和重渲染互斥。核对任务父版本与现有源码是否相容。选择 ready 首项执行 `claim 编号`。任务记录和队列由 A0 单写，普通提交并推送，回读成功后才可 `start 编号`。再推送 running 并回读，然后实际制作。未见远端所有权不得并行抢占。协作工具本身从不提交或推送。
- 去重键涵盖制作输入的 Git 树摘要、类型、镜头、目标和帧段。仅文档和调度记录变化不影响镜头指纹。同号重读幂等，异号同工单回执为 `duplicate`。同版本相同目标的交叠帧在领取时引用已核证据，混合渲染配置拒收。另核对在制清单、制作日志和原工程摘要。已有满足要求的本卷作品直接复核回传，不重做。一个时刻只安排一项重渲染。
- 先将真实产物、审图或测试记录和精选证据普通推送并核验。再 `checkpoint 编号 --evidence 路径 --note 摘要` 或 `finish 编号 --evidence 路径 --note 摘要`。可重复指定证据。每一笔都要核对本地文件与远端已提交对象。渲染任务用本次新增帧的已提交 .jsonl 回执，加 `--frames-dir build/dunhuang/对应目录`。核对 Cycles、帧率、工程摘要、设置、尺寸、PNG 和解码 RGB。整段齐全方可 finish。最后推送状态、队列及回执并回读。
- `fail 编号 --reason 类别` 记录 `interrupted`、`render_failed`、`dependency`、`storage`、`network` 或 `validation`。先核对旧进程已经停止并排除原因。前五类用原号 retry，最多三次尝试，验证失败或用尽尝试直接 blocked，不无限重跑。原始证据保留。安全问题由 A0 与授权方复核，不能靠改收件箱解锁。
- 中断后先 `check --phase resume`。状态用文件锁、同目录临时写入、同步和原子替换，队列与终态回执从状态记录重建。claimed、running 没有自动过期。逐项核对历史、摘要、活动进程和远端所有权。活跃任务继续监看，已出片未回传则先补验证，确已中断再记失败，按[恢复说明](../docs/dunhuang/RECOVERY.md)复用原配置补缺。工作树遗失或历史过浅时先在本分支授权检出恢复可信版本、所需提交和工程，禁止伪造旧凭证。

[离线测试](test_relay.py) 使用隔离的临时 Git 历史和合成身份响应。实测结果见[接入记录](VERIFICATION.md)。这些样例不会进入真实收件箱。

## 画中制作接入 · C2

- 入站核验固定请求父提交、提交、正文 SHA-256、编号、所有者、仓库和分支。已发布状态与本地历史比对。云端 `build/dunhuang/coordination/verified/` 只留该次 GitHub 证明的核对字段。未发布或全新检出没有对应核对记录时，必须重新向 GitHub 核实。推送事件超出可取窗口、签名不可核或对象不匹配时保持 HOLD。推荐用可长期验证的本人签名提交。
- 同目标建模与其他工种双向互斥。异号同内容也须先满足本单全部依赖方可引用原任务。已发布的历史终态不会重写。重复回执标出原单，最终结果以原单状态及其证据为准。
- 新增帧的 JSONL 可为原始 `frames.jsonl` 的子集，行内容须逐项相同。把本次拍摄的完整 `run.json` 一并提交到该证据旁边。A0 比对原始配置、原始捕获记录、实际 PNG 和解码像素，再按请求 `base` 读取该镜的归档工程，逐字节核算工程 SHA-256。若基线还没有工程，只接受已归档到当次远端、生成源码树与基线相同的新工程。否则先保留独立开发结果和证据，记录版本差异，不能将改变的输入冒作原单交付。
