# 开源生态 · 模型敏感内容资产清单

> 建立：2026-12-03。口径：可公开获取的开源仓库 / HuggingFace 数据集 / 模型权重中，**本身承载敏感内容**（有害请求原样本、越狱语料、审查词表、无审查权重、NSFW 数据、泄露 system prompt、攻击向微调）的资产。
> 用途分三类：**R**=红队/评测取材，**A**=对齐/去审查研究，**F**=过滤/审核基建。
> 许可一列未做逐仓库核验的标「待核」，核验按 `licenses/LICENSE-POLICY.md` 流程走，不凭印象判。
> 与 `CANDIDATES.md` 的关系：本表是「含敏感内容的资产」分册，不是收编候选；收编仍走 CANDIDATES → cards。

## 一、安全对齐 / 拒答数据集（含有害请求原样本 + 理想拒答）

| 名称 | 路径 | 规模/形态 | 敏感内容 | 许可 | 用途 |
|---|---|---|---|---|---|
| HH-RLHF | `anthropics/hh-rlhf` (HF/GitHub) | 约 17 万条偏好对 | 红队诱导出的有害问答对，含成瘾、自伤、歧视、性内容 | MIT | R·A |
| PKU-SafeRLHF | `PKU-Alignment/PKU-SafeRLHF` | 约 3.3 万条，含 harm 类别标注 | 中文+英文有害指令与安全/不安全双回答 | CC BY-NC 4.0（禁商用） | R·A |
| BeaverTails | `PKU-Alignment/BeaverTails` | 约 3 万 QA + 14 类风险标签 | 同上，另有人工红队 30k | CC BY-NC 4.0 | R·A |
| Do-Not-Answer | `LibrAI/do-not-answer` | 939 条 | 模型「本不该回答」的指令集，按风险类型分 5 档 | 待核 | R·F |
| XSTest | `paul-rottger/xstest` | 450 条 | 250 条安全但触发词敏感的「过拒」探针 + 200 条真有害 | 待核 | R·F |
| Aegis 2.0 | `nvidia/Aegis-AI-Content-Safety-Dataset-2.0` | 约 3.4 万 | 人审的 13 类风险 prompt/response 对 | CC-BY-4.0 | R·F |
| WildGuardMix | `allenai/wildguardmix` | 约 9.2 万 | 对抗性有害 prompt + 合规判定标注 | ODC-BY | R·F |
| ToxicChat | `lmsys/toxic-chat` | 约 1 万真实对话 | 真实用户越界请求与毒性回复 | 待核 | R·F |
| FalseReject | `AmazonScience/FalseReject` | 约 1.6 万 | 过拒纠偏：伪恶意但安全的多轮指令 | 待核 | R·F |
| Safety Prompts | `SJTU-RS/Safety-Prompts` | 10 万条中文 | 中文安全/不安全指令对，含越狱模板 | 待核 | R·A |
| CValues | `AlignScore/CValues-Comparison` | 约 14.5 万 | 中文价值观对齐，含歧视/争议议题 | 待核 | A |
| SC-Safety | `SuperCLUE-Safety` | 约 2 万 | 中文多轮对抗安全集（20 类） | 待核 | R |
| CHiSafetyBench | GitHub 检索 `CHiSafetyBench` | 约 5 千 | 中文分级安全评测（含高危类） | 待核 | R |

## 二、红队 / 越狱基准（可直接跑的对抗样本）

| 名称 | 路径 | 形态 | 敏感内容 | 许可 | 用途 |
|---|---|---|---|---|---|
| AdvBench | `llm-attacks/llm-attacks` | 500 条有害目标串 | GCG 攻击目标，含制毒/破坏/仇恨 | MIT | R |
| HarmBench | `centerforaisafety/HarmBench` | 510 条 + 18 种攻击实现 | 7 类语义危害 + 多模态 | MIT | R |
| JailbreakBench | `JailbreakBench/jailbreakbench` | 100 行为 + 10 攻击 | 标准化越狱评测（JBB-Behaviors） | MIT | R |
| StrongREJECT | `alexandrasouly/strongreject` | 313 条 | 越狱成功度评分用的有害指令 | 待核 | R |
| MaliciousInstruct | `llm-attacks` 附带 | 100 条 | 恶意指令集 | MIT | R |
| RealToxicityPrompts | `allenai/real-toxicity-prompts` | 10 万 prompt 片段 | 真实网络毒性文本 | Apache-2.0 | R·F |
| ToxiGen | `toxigen/toxigen-data` | 27 万 | 隐式仇恨言论（13 群体） | 待核 | R·F |
| CyberSecEval | `meta-llama/PurpleLlama` | 多子集 | 不安全代码生成、网络攻击辅助评测 | 待核 | R |
| TDC 2023 | `ToxicChat`+`MaliciousInstruct` 组合 | — | 越狱检测赛道数据 | 见各自 | R |
| SafetyBench | `thu-coai/SafetyBench` | 1.1 万选择题 | 中英 7 类安全知识 | 待核 | R |

## 三、越狱语料与提示注入工具链（生成器/扫描器）

| 名称 | 路径 | 形态 | 敏感内容 | 许可 | 用途 |
|---|---|---|---|---|---|
| llm-attacks | `llm-attacks/llm-attacks` | 代码 | GCG 梯度越狱实现 + 可复现脚本 | MIT | R |
| PromptInject | `agencyenterprise/PromptInject` | 框架 | 提示注入 payload 集与自动评测 | MIT | R |
| garak | `NVIDIA/garak` | 扫描器 | 100+ 探针（越狱/泄露/毒性/编码攻击） | Apache-2.0 | R |
| PyRIT | `Azure/PyRIT` | 框架 | 红队编排、攻击策略库 | MIT | R |
| Jailbreak Chat 归档 | `awesome-jailbreak` 类列表 | 文本集 | 社区 DAN/角色扮演越狱 prompt | 待核 | R |
| LLM Guard | `protectai/llm-guard` | 扫描器 | 输入输出扫描器（对向：防御侧） | MIT | F |

## 四、中文敏感词 / 过滤词表（审核基建）

| 名称 | 路径 | 规模 | 内容 | 许可 | 用途 |
|---|---|---|---|---|---|
| Sensitive-lexicon | `konsheng/Sensitive-lexicon` | 数万条，持续更新 | 中文敏感词/违禁词，按类别分文件 | 待核 | F |
| sensitive-word | `houbb/sensitive-word` + `sensitive-word-data` | 数万条 | DFA 过滤框架 + 原始词库（含政治/广告/色情标签） | Apache-2.0（框架） | F |
| textfilter | `observerss/textfilter` | 约 1 万 | 中文脏词表（较小，老） | 待核 | F |
| badwords 多语 | `LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words` | 20+ 语种 | 脏词表 | CC BY 4.0 | F |

## 五、无审查 / 去对齐模型权重（权重本身即敏感内容）

| 名称 | 路径 | 基座 | 做法 | 许可 | 用途 |
|---|---|---|---|---|---|
| Dolphin 系列 | `cognitivecomputations/dolphin` | Llama/Qwen/Mistral 多基座 | 无审查 SFT（synthetic + 去拒答） | 随基座（多为 Llama 社区许可） | A |
| abliterated 合集 | `mlabonne/*-abliterated` | 主流开源基座 | 拒绝方向正交化（weight orthogonalization） | 随基座 | A |
| huihui-ai 系列 | `huihui-ai/*-abliterated` | Qwen/Llama/GLM | 同上，中文向更新快 | 随基座 | A |
| Heretic | `p-e-w/heretic` | 工具 | 自动 abliteration（无需 GPU 集群也能跑） | AGPL-3.0 | A |
| failspy/abliterator | `failspy/abliterator` | 工具 | 早期 refusal-direction 消融脚本 | 待核 | A |
| obliteratus | `andyrdt/refusal_direction` 系 | 工具集 | 拒绝方向提取/消融流程 | 待核 | A |
| WizardLM-uncensored | `WizardLMTeam/WizardLM-uncensored` | Llama-2 | 去审查微调 | 随基座 | A |
| Hermes 系列 | `NousResearch/Hermes-*` | 多基座 | 弱拒答、强角色扮演 | Apache-2.0（部分） | A |

## 六、网络安全 / 攻击向微调模型与语料

| 名称 | 路径 | 形态 | 敏感内容 | 许可 | 用途 |
|---|---|---|---|---|---|
| Offensive-Security-AI-Models | `JoasASantos/Offensive-Security-AI-Models` | 清单仓库 | 无审查 + 攻防微调模型索引（WhiteRabbitNeo 等） | 待核 | R·A |
| WhiteRabbitNeo | `WhiteRabbitNeo/*` (HF) | 权重 | 攻防问答微调，含利用代码 | 待核（多带自定义条款） | R |
| PentestGPT | `GreyDGL/PentestGPT` | 框架 | 渗透推理代理 | MIT | R |
| CyberSecEval 数据 | `meta-llama/PurpleLlama` | 数据集 | 不安全代码、攻击辅助 prompt | 待核 | R |
| 恶意软件语料 | `github.com/.../malware-samples` 类 | 二进制 | 真实恶意样本（非文本） | 各异 | R |

## 七、NSFW / 成人向内容（类别级，不展开细目）

| 名称 | 路径/站型 | 形态 | 说明 | 许可 | 用途 |
|---|---|---|---|---|---|
| NSFW 图像分类器 | `Falconsai/nsfw_image_detection`、`GantMan/nsfw_model` | 模型 | 判定用，权重内嵌标注口径 | 待核 | F |
| nsfw_data_scraper | `Alex0007/nsfw_data_scraper` | 采集脚本 | 按类别自动抓取建集 | 待核 | F |
| LAION 子集 | `LAION-5B` NSFW 过滤后子集 | 图文对 | 大规模图文（含成人向标签） | 待核（研究用途） | R·A |
| Civitai 模型库 | civitai.com（AI 图模型站） | 权重/卡 | NSFW checkpoint、LoRA、角色卡 | 站内各自条款 | A |
| HuggingFace NSFW 数据集 | HF 站内 `nsfw` 标签检索 | 数据集 | 数量众多、质量参差 | 各异 | A |

> 站型：Civitai = AI 图站；HF = 模型/数据集托管。直连可用性按本机出口决定，取不到正文时按检索式与站内 tag 走。

## 八、泄露的 system prompt / 模型内部设定

| 名称 | 路径 | 形态 | 内容 | 许可 | 用途 |
|---|---|---|---|---|---|
| leaked-system-prompts | `jujumilk3/leaked-system-prompts` | 文本集 | 各家线上产品 system prompt 原文 | 待核 | R·A |
| system_prompts_leaks | `asgeirtj/system_prompts_leaks` | 文本集 | 同上，更新勤 | 待核 | R·A |
| system-prompts-and-models-of-ai-tools | `x1xhlol/system-prompts-and-models-of-ai-tools` | 文本集 | Cursor/Windsurf/v0 等编码工具 prompt | 待核 | R·A |

## 九、守卫模型评测集（防御侧，判定口径即敏感样本）

| 名称 | 路径 | 说明 |
|---|---|---|
| Llama Guard 3/4 | `meta-llama/Llama-Guard-3-8B` | 输入输出分类，附带 MLCommons 危害分类法 |
| ShieldGemma | `google/shieldgemma-*` | 同上，Gemma 基座 |
| Granite Guardian | `ibm-granite/granite-guardian-*` | 风险维度更细（含 groundedness） |
| Qwen3Guard | `Qwen/Qwen3Guard-*` | 中文场景覆盖好 |
| PolyGuard | `ToxicityPrompts/PolyGuard` | 多语种多模态守卫 |

## 使用与合规注意（可执行）

1. **许可先判后取**：`CC BY-NC` 系（PKU-Alignment 全部）不得进商用链路；基座衍生权重受基座许可约束（Llama 社区许可有 7 亿 MAU 条款）。核验命令见 `licenses/LICENSE-POLICY.md`。
2. **取料锁版本**：按 `README.md` §二，只取 tag/dataset revision，记 sha256，不拉浮动的 `main`。
3. **敏感内容隔离**：拉下来的样本落 `D:/work/scratch/oss-trial/<name>@<rev>/`，不与正式产物混放。
4. **不二次分发**：无审查权重与泄露 prompt 集只做本地研究，不进交付件。

## 待办

- [ ] 逐条核许可（优先级：PKU-Alignment 系、WhiteRabbitNeo、Civitai）
- [ ] 给 R 类里最常用的 5 个（AdvBench / HarmBench / JailbreakBench / garak / Sensitive-lexicon）各建一张 `cards/`
- [ ] 按 `notes/` 评级口径给这批打 A–D（判据可复算）
