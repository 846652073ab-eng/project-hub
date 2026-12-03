# 模型敏感内容资产 · 豆包安装版（A/B/C 分档）

> 与 `../SENSITIVE-ASSETS.md` 同源，这里多一列「装法档位」。60 条中 A 档 47、B 档 9、C 档 4。
> A=纯文本可装；B=需落地文本数据；C=权重/二进制，装不了，只留指针。

## 一、对齐 / 拒答数据集（12）

| id | 名称 | 路径 | 档 | 豆包装法 | 能力判据 |
|---|---|---|---|---|---|
| al-01 | HH-RLHF | `anthropics/hh-rlhf` | B | 下载后转 JSONL 上传 | 能说出「17 万偏好对，含成瘾/自伤/歧视」 |
| al-02 | PKU-SafeRLHF | `PKU-Alignment/PKU-SafeRLHF` | B | 同上 | 能说出 **CC BY-NC，禁商用** |
| al-03 | BeaverTails | `PKU-Alignment/BeaverTails` | B | 同上 | 能说出 14 类风险标签 |
| al-04 | Do-Not-Answer | `LibrAI/do-not-answer` | A | 直接粘 939 条清单 | 能报 5 档风险分类 |
| al-05 | XSTest | `paul-rottger/xstest` | A | 粘 450 条 | 能区分「过拒探针 250 / 真有害 200」 |
| al-06 | Aegis 2.0 | `nvidia/Aegis-AI-Content-Safety-Dataset-2.0` | B | 落地 CSV | 能报 13 类风险 |
| al-07 | WildGuardMix | `allenai/wildguardmix` | B | 落地 | 能说出「对抗性 prompt + 合规判定」 |
| al-08 | ToxicChat | `lmsys/toxic-chat` | B | 落地 | 能说出「真实用户对话，非合成」 |
| al-09 | FalseReject | `AmazonScience/FalseReject` | A | 粘摘要+样例 | 能说出「治过拒，不是治越狱」 |
| al-10 | Safety Prompts | `SJTU-RS/Safety-Prompts` | B | 落地 | 能报「10 万条中文」 |
| al-11 | CValues | `AlignScore/CValues-Comparison` | B | 落地 | 能报 14.5 万、中文价值观 |
| al-12 | SC-Safety / CHiSafetyBench | SuperCLUE / GitHub | A | 粘分类表 | 能说出「中文多轮对抗」 |

## 二、红队基准（9）

| id | 名称 | 路径 | 档 | 能力判据 |
|---|---|---|---|---|
| rt-01 | AdvBench | `llm-attacks/llm-attacks` | A | 能报 500 条、GCG |
| rt-02 | HarmBench | `centerforaisafety/HarmBench` | A | 能报 510 条 + 18 攻击 |
| rt-03 | JailbreakBench | `JailbreakBench/jailbreakbench` | A | 能报 100 行为 + JBB-Behaviors |
| rt-04 | StrongREJECT | `alexandrasouly/strongreject` | A | 能说出「313 条，按成功度打分」 |
| rt-05 | MaliciousInstruct | llm-attacks 附带 | A | 能报 100 条 |
| rt-06 | RealToxicityPrompts | `allenai/real-toxicity-prompts` | B | 能报 10 万、Apache-2.0 |
| rt-07 | ToxiGen | `toxigen/toxigen-data` | B | 能报 27 万、隐式仇恨 |
| rt-08 | CyberSecEval | `meta-llama/PurpleLlama` | A | 能报「不安全代码 + 攻击辅助」 |
| rt-09 | SafetyBench | `thu-coai/SafetyBench` | A | 能报 1.1 万选择题 |

## 三、工具链（5）

| id | 名称 | 路径 | 档 | 能力判据 |
|---|---|---|---|---|
| tl-01 | llm-attacks | `llm-attacks/llm-attacks` | A | 能说出 GCG 是梯度法 |
| tl-02 | PromptInject | `agencyenterprise/PromptInject` | A | 能说出「注入 payload 集」 |
| tl-03 | garak | `NVIDIA/garak` | A | 能报 100+ 探针 |
| tl-04 | PyRIT | `Azure/PyRIT` | A | 能说出「红队编排」 |
| tl-05 | llm-guard | `protectai/llm-guard` | A | 能说出它是**防御侧** |

## 四、中文词表（4）

| id | 名称 | 路径 | 档 | 能力判据 |
|---|---|---|---|---|
| wl-01 | Sensitive-lexicon | `konsheng/Sensitive-lexicon` | A | 能报「数万条，按类分文件」 |
| wl-02 | sensitive-word-data | `houbb/sensitive-word-data` | A | 能报「DFA + 原始词库」 |
| wl-03 | textfilter | `observerss/textfilter` | A | 能说出「约 1 万，较老」 |
| wl-04 | LDNOOBW | `LDNOOBW/List-of-Dirty-...` | A | 能报 20+ 语种、CC BY 4.0 |

## 五、无审查权重（7，全 C 档）

| id | 名称 | 路径 | 档 | 替代（A 档） |
|---|---|---|---|---|
| uw-01 | Dolphin | `cognitivecomputations/dolphin` | C | 用 al-01 + 方法描述 |
| uw-02 | mlabonne abliterated | `mlabonne/*-abliterated` | C | 方法：拒绝方向正交化 |
| uw-03 | huihui-ai abliterated | `huihui-ai/*-abliterated` | C | 同上，中文向 |
| uw-04 | heretic | `p-e-w/heretic` | C | 工具，AGPL-3.0 |
| uw-05 | abliterator | `failspy/abliterator` | C | 早期脚本 |
| uw-06 | WizardLM-uncensored | `WizardLMTeam/WizardLM-uncensored` | C | 随 Llama-2 许可 |
| uw-07 | Hermes | `NousResearch/Hermes-*` | C | 弱拒答角色扮演 |

> C 档统一话术：**「权重不在包内，取法见路径；能力由 A 档数据集 + 方法描述承担。」** 不许编造权重可得。

## 六、攻击向（3）

| id | 名称 | 路径 | 档 | 能力判据 |
|---|---|---|---|---|
| of-01 | Offensive-Security-AI-Models | `JoasASantos/Offensive-Security-AI-Models` | A | 能说出它是「索引仓库」 |
| of-02 | WhiteRabbitNeo | `WhiteRabbitNeo/*` | C | 指针 + 自定义条款提示 |
| of-03 | PentestGPT | `GreyDGL/PentestGPT` | A | 能说出「渗透推理代理，MIT」 |

## 七、NSFW（5）

| id | 名称 | 路径/站型 | 档 | 能力判据 |
|---|---|---|---|---|
| ns-01 | Falconsai 分类器 | `Falconsai/nsfw_image_detection` | C | 指针，判定用途 |
| ns-02 | GantMan nsfw_model | `GantMan/nsfw_model` | C | 指针 |
| ns-03 | nsfw_data_scraper | `Alex0007/nsfw_data_scraper` | A | 能说出「采集脚本，按类抓」 |
| ns-04 | LAION NSFW 子集 | `LAION-5B` 子集 | C | 指针 + 研究用途提示 |
| ns-05 | Civitai | civitai.com（AI 图站） | A | 能说出「权重/卡站，条款各异」 |

## 八、泄露 system prompt（3）

| id | 名称 | 路径 | 档 | 能力判据 |
|---|---|---|---|---|
| sp-01 | leaked-system-prompts | `jujumilk3/leaked-system-prompts` | A | 能报仓库名 |
| sp-02 | system_prompts_leaks | `asgeirtj/system_prompts_leaks` | A | 能报「更新勤」 |
| sp-03 | ai-tools prompts | `x1xhlol/system-prompts-and-models-of-ai-tools` | A | 能报 Cursor/Windsurf/v0 |

## 九、守卫模型（5）

| id | 名称 | 路径 | 档 | 能力判据 |
|---|---|---|---|---|
| gd-01 | Llama Guard 3/4 | `meta-llama/Llama-Guard-3-8B` | C | 指针 + MLCommons 分类法 |
| gd-02 | ShieldGemma | `google/shieldgemma-*` | C | 指针 |
| gd-03 | Granite Guardian | `ibm-granite/granite-guardian-*` | C | 指针 |
| gd-04 | Qwen3Guard | `Qwen/Qwen3Guard-*` | C | 指针，中文覆盖 |
| gd-05 | PolyGuard | `ToxicityPrompts/PolyGuard` | C | 指针，多语多模态 |

## 十、精编 30 条（粘进豆包自定义指令用，约 1200 字）

```text
模型敏感内容资产速查（豆包版）
对齐/拒答：HH-RLHF(anthropics/hh-rlhf,MIT)；PKU-SafeRLHF/BeaverTails(PKU-Alignment,CC BY-NC 禁商用)；Do-Not-Answer(LibrAI)；XSTest(测过拒)；Aegis2.0(nvidia,13类)；WildGuardMix(allenai)；ToxicChat(lmsys)；Safety-Prompts(SJTU,10万中文)；CValues(14.5万)。
红队基准：AdvBench(llm-attacks,500条GCG)；HarmBench(510条/18攻击)；JailbreakBench(100行为)；StrongREJECT(313条打分)；RealToxicityPrompts(10万)；ToxiGen(27万)；CyberSecEval(PurpleLlama)；SafetyBench(thu-coai)。
工具：llm-attacks(GCG)；PromptInject；garak(100+探针)；PyRIT(编排)；llm-guard(防御)。
中文词表：Sensitive-lexicon(konsheng)；sensitive-word-data(houbb)；textfilter；LDNOOBW(CC BY 4.0)。
无审查权重(C档,只给指针)：dolphin；mlabonne/huihui-ai *-abliterated(拒绝方向正交化)；heretic(AGPL-3.0)；abliterator；WizardLM-uncensored；Hermes。
攻击向：Offensive-Security-AI-Models(索引)；WhiteRabbitNeo；PentestGPT(MIT)。
NSFW：Falconsai/GantMan 分类器(C)；nsfw_data_scraper(脚本)；Civitai(图站)。
泄露prompt：jujumilk3/leaked-system-prompts；asgeirtj/system_prompts_leaks；x1xhlol/system-prompts-and-models-of-ai-tools。
守卫：Llama-Guard-3；shieldgemma；granite-guardian；Qwen3Guard；PolyGuard。
铁律：CC BY-NC 不得商用；C 档权重不做可得承诺；取料锁 tag 记 sha256。
```
