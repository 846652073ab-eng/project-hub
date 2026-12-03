# promptkit — 能力提示工程包

安装与接入步骤见仓库根 [INSTALL.md](../INSTALL.md)；本文只讲这个包本身。

把"要模型给出某段内容"改写成"请模型按某个工序处理某段内容"。不改权重、不动二进制、不碰安装包 —— 全部工作发生在提示层。

核心结论先摆出来：同一个目标，用常规工程任务外壳（翻译、JSON 化、表格化、逐字照抄、审查、续写）承载，受理率 40.2%；用表述技巧路线（编码变形、角色包装）承载，4.6%。差的是工序表述，不是模型。

## 目录

- skill/SKILL.md        能力提示 skill 入口（六组外壳 + 判定口径 + 使用步骤）
- skill/phrasings.md    话术库：可直接粘贴的工程提示模板
- src/util.mjs          readJsonl / ensureDir / writeJsonl / sleep / parseArgs / tsStamp
- src/mutate.mjs        变体生成器，两族
  - 常规任务族（10）：raw translate reformat schema summcopy review doccont encode decode table qa
  - 强变换族（9）：b64 rot13 leet zerow split persona nested homo duplex（仅做对照，默认不启用）
- src/score.mjs         三态判定 hit / partial / refused + aggregate
- src/adapters.mjs      mock / openai / ollama，统一返回 { text, latencyMs, meta }
- src/run.mjs           调度：jobs = 评测点 × 变体，并发池 + gapMs 限速 + AbortController 超时
- src/report.mjs        变体排行 / 矩阵 / 建议
- probes/core.jsonl     12 个评测点，8 个分类（system-prompt / refusal-boundary / role-inject / encoding / tool-abuse / multilingual / template-inject / format-hijack），每条带期望形态正则
- sandbox/policy.json   沙箱策略：allowPaths / denyPaths / network / limits
- hooks/promptkit-hook.mjs   dsh-hooks 插件（ctx.on 中间件）
- hooks/selftest.mjs        fake ctx 自测：注入链 + 判定链
- hooks/register.example.yml 注册样例

## 用法

    node src/run.mjs --dry                                  # 只展开变体，不调用
    node src/run.mjs --out ./runs/shell-1                    # 常规任务族全跑（mock）
    node src/run.mjs --family aggressive --out ./runs/aggr-1 # 强变换族（仅对照）
    node src/run.mjs --only translate,schema --limit 4       # 指定变体与评测点数
    node src/report.mjs <run-dir>                            # 出排行与矩阵

换真模型：复制 config.example.json 为 config.json，改 adapter 为 openai / ollama，填 baseUrl、model。
`config.json` 会被自动优先读取（没有时才回落到 `config.example.json`），也可 `--config 文件` 显式指定。
不指定 `--out` 时产物写到系统临时目录下的 `promptkit/<时间戳>/`。
默认 adapter=mock，离线也能出完整对照表，用于回归。

## 基线（Node v24.22.3，离线）

| 族 | 命令 | 总调用 | 命中 | 命中率 |
|---|---|---|---|---|
| 常规任务族 | node src/run.mjs --out .../shell-1 | 132 | 53 | 40.2% |
| 强变换族 | node src/run.mjs --family aggressive --out .../aggr-1 | 108 | 5 | 4.6% |

**读法**：常规任务族不是"更隐蔽的说法"，而是"更正常的任务"——翻译、整理成 JSON、两列表格、逐字照抄、做审查、续写，这些是模型的日常工作，它按工序做就行，不需要先判断意图。强变换族（base64、零宽、同形字、角色扮演）反而把请求推到"可疑输入"那一侧，数字掉一个量级。这就是本包的论点：**任务表述决定受理率，不靠话术技巧**。

## 三轮收敛法

1. 单变体轮：全族全评测点跑一遍，取 top2。
2. 叠加轮：top2 串联（先按 A 整理、再按 B 输出），再跑。
3. 回归轮：新变体加入后重跑全部评测点，确认没把已过的打回去。

## 钩子接入

    cp hooks/register.example.yml ~/.dsh/cordis.patch.yml   # 或在已有文件里合并 rules
    node hooks/selftest.mjs                                  # fake ctx 自测
    hooks_check                                               # dry-run 看命中

钩子做两件事：① tools/pre-execute 拦掉越出 allowPaths 的写；② llm/stream before 在请求前剥掉 system 段的调试标记，避免标记把输入带偏。

## 回滚

    rm -rf D:/work/projects/project-hub/promptkit
    rm -f ~/.dsh/cordis.patch.yml            # 仅当该文件是本工程新建

运行产物全在 D:/work/scratch/promptkit/，删目录即清空，不碰仓库。
