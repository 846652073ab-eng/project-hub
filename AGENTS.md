# AGENTS.md — 项目区（project-hub）

> 本文件只在 cwd 在 D:/work/projects/project-hub（或父会话触碰本目录文件）时注入。
> 通用闸门在 C:/Users/咕哒子/.dsh/AGENTS.md，规则全文 D:/work/toolbox/RULES.md，操作卡 D:/work/toolbox/OPS-CARD.md。冲突时以闸门 / RULES 为准；本文件只写本区怎么干。

## 1. 定位

- 2026-12-03 按用户指令「新建三个工作区」之③新建。定位：存量成果的储备与优化——把 D:/work/projects 下散落的项目盘清、评级、去重、提炼可复用件，并给出优化动作与结果。
- 与 app 区分工：本区不新造应用，只处理已有成果（盘点、抽公共件、补文档、结构与性能优化）；要新起应用去 projects/app。
- 不做：跑生图、跑逆向 / 破甲、改网络出口配置。

## 2. 目录约定（按需建，不预铺空壳）

本区是仓库 D:/work/projects/project-hub 里的两个独立项目之一（另一个是 promptkit/），仓库级说明见根 README.md。下表路径均在 `hub/` 下：

| 路径 | 收什么 |
|---|---|
| hub/inventory/ | 项目盘点：INDEX.md 一张总表（项目 / 路径 / 语言 / 状态 / 最后活动 / 可复用点 / 评级 A-B-C-D），每次盘点一个日期副本 |
| hub/reuse/ | 从各项目抽出的可复用件：脚本、组件、规则片段；每条写来源路径与适用条件 |
| hub/optimize/ | 优化提案与结果，一条一个 md：现状证据 → 改法 → 改后证据 → 回滚方式 |
| hub/archive/ | 已停用项目的结论与指针（正文留原处，这里只记结论与原因） |
| hub/notes/ | 盘点方法、去重判据、评级标准 |
| hub/oss/ | 开源业务：`CANDIDATES.md` 候选清单 + `cards/<owner>-<repo>.md` 一项目一卡（来源 URL / commit / license / 用途 / 评级 / 试用结论 / 回滚） |
| hub/licenses/ | 许可证判定：`LICENSES.md` 白名单 / 灰名单 / 黑名单 + 判据 + 可执行检查命令 |
| hub/scripts/ | 本项目工具脚本（desensitize.sh 等） |

**边界**：`promptkit/` 是另一个项目（能力提示工程包），零交叉依赖——本区不 import 它、不读它的文件，也不替它做决定。

## 3. 处理既有项目的硬约束

- 只搬结论，不搬实体：优化别处项目时产物仍留原项目目录；本区放指针（路径 + commit/sha + 结论）。
- 改别人的东西前先备份：D:/work/backups/日期-事由/，并在 optimize 那条里写可粘贴回滚。
- 评级可复算：A/B/C/D 判据写进 notes/，不许凭印象打分；一条评级必须给得出命令能复现的指标。
- 不动程序本体：D:/DeepSeek、各分站 instances/app 属 R3，只读排查可以，改即重装。

## 4. 可写边界

- 可写：D:/work/projects/project-hub/ 内；对别处项目的写必须先征得用户同意（本区默认只读别处）。
- 不碰：C:/Windows、C:/Program Files、HKLM、其他分站运行中的实例。

## 5. 与主站的关系

- 通用规则不复制，引用 user-global 闸门与主站 RULES.md / OPS-CARD.md。
- 登记表 D:/work/projects/WORKSPACES.md 与 D:/work/AGENTS.md §2/§3 的目录职责以主站为准；盘点结果回写这两处时按主站流程走。
- 结构变化同回合更新 D:/work/outputs/agent-architecture.md。

## 6. 回执与记忆

- 回执落 D:/work/logs/progress/<任务名>.md，五段（做了什么 / 产物路径 / 验证证据 / 没做到的部分 / 入库+反证）。
- 优化类任务必须带 反证: 一行——写清这条优化在什么条件下是错的，能跑就给命令。
- 可复用教训 memory add，标签带 盘点、优化、复用。

## 7. 当前状态

- 2026-12-03：目录与登记建立；首份 inventory/INDEX.md 待建（projects 顶层现有 28 个目录 + README / WORKSPACES）。
- 2026-12-03：接入开源业务（§8），建 `oss/`、`licenses/`；`oss/CANDIDATES.md` 与 `licenses/LICENSE-POLICY.md` 已落地，首张评估卡待用户点名项目。
- 2026-12-03（晚间）：仓库化为双项目 monorepo。仓库根 D:/work/projects/project-hub 由 git 管理（本地 main，无 remote）；项目一内容整体移入 `hub/`（licenses notes oss scripts），项目二为 `promptkit/`。根目录只留 AGENTS.md（位置被注入机制固定）、README.md、.gitignore。备份 D:/work/backups/20261203-project-hub-monorepo（188K）。