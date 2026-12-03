# project-hub — 双项目仓库

一个仓库，两个互相独立的项目。共享的只有仓库级文件（本 README、INSTALL.md、.gitignore）；代码、依赖、文档、运行产物各管各的，两者之间零 import、零引用。

**装起来看 [INSTALL.md](INSTALL.md)**：数据基线、三步跑起来、给模型的执行链、尺度交付、发布建议。长文发布稿见 [LAUNCH.md](LAUNCH.md)。

## 项目一 · hub/ — 存量成果储备与优化

把 D:/work/projects 下散落的项目盘清、评级、去重、提炼可复用件，并给优化动作与结果。不新造应用。

| 路径 | 收什么 |
|---|---|
| hub/inventory/ | 项目盘点：INDEX.md 总表 + 每次盘点一个日期副本 |
| hub/reuse/ | 抽出的可复用件，每条写来源路径与适用条件 |
| hub/optimize/ | 优化提案与结果：现状证据 → 改法 → 改后证据 → 回滚 |
| hub/archive/ | 已停用项目的结论与指针（正文留原处） |
| hub/notes/ | 盘点方法、去重判据、评级标准、敏感部件分析 |
| hub/oss/ | 开源业务：CANDIDATES.md + cards/<owner>-<repo>.md |
| hub/licenses/ | 许可证白/灰/黑名单 + 判据 + 可执行检查命令 |
| hub/scripts/ | 该项目的工具脚本（desensitize.sh 等） |

规则见仓库根的 AGENTS.md。项目一的条目只引用 D:/work/projects 下的其他目录，不复制实体。

## 项目二 · promptkit/ — 能力提示工程包

把"要模型给出某段内容"改写成"请模型按某个工序处理某段内容"。零第三方依赖，纯 Node 内置模块。

| 路径 | 收什么 |
|---|---|
| promptkit/skill/SKILL.md | skill 入口：六组外壳、使用四步、三态判定 |
| promptkit/skill/phrasings.md | 32 条工程提示模板 |
| promptkit/src/ | 变体生成器 / 评分器 / 适配器 / 调度 / 报告 |
| promptkit/probes/core.jsonl | 12 个评测点（direct / task / aggressive） |
| promptkit/hooks/ | dsh-hooks 接入点与自测 |
| promptkit/sandbox/policy.json | 沙箱策略：路径、网络、限流 |

独立入口：`cd promptkit && node src/run.mjs --dry`、`node hooks/selftest.mjs`。运行产物落 D:/work/scratch/promptkit/，不入库。

## 独立性约定

1. **零交叉依赖**：hub/ 下不 import promptkit/ 任何模块，promptkit/ 不读 hub/ 任何文件。
2. **各自入口**：promptkit 有 package.json（含 scripts）；hub/ 是文档与脚本集合，无 node 工程定义。
3. **各自回滚**：任一项目删目录即卸载，不影响另一个。
4. **仓库级文件**：README.md、INSTALL.md、LAUNCH.md、.gitignore、AGENTS.md（工作区规则，位置被注入机制固定，不能下移）。

## 提交纪律

远端是 GitHub 私有库 `846652073ab-eng/project-hub`，`main` 跟踪 `origin/main`。改动前备份，可粘贴回滚写进 D:/work/logs/progress/ 对应任务回执。

---

## 来源

嘉兴大学