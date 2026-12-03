# 开源项目的敏感部分（逐部件详表）

> 建立：2026-12-03。口径：一个开源仓库/数据集/模型里，**除了「代码写得对不对」之外**会承载敏感内容的全部载体。
> 每条给四样：位置 → 敏感什么 → 检出命令 → 处置。命令默认可在仓库根目录直接跑（Windows 下用 MSYS Bash）。
> 分级：**S0** 无害 / **S1** 需注意（内网地址、个人邮箱、内部项目名）/ **S2** 高危（凭据、PII、未公开漏洞）/ **S3** 红线（违法内容、真人非自愿、未成年相关）。

## 一、数据载体（数据集 / 样本 / fixtures）

| # | 位置 | 敏感什么 | 检出 | 处置 | 级 |
|---|---|---|---|---|---|
| 1.1 | `data/` `datasets/` `*.jsonl` `*.parquet` | 真实用户对话、有害请求原样本（对齐/红队数据集本身即敏感） | `rg -l --type json "instructions|prompt" data/` 后抽样人读 | 加 HF gated / 使用条款；不进公开交付件 | S2 |
| 1.2 | `tests/fixtures/` `__fixtures__/` | 从生产库脱出来的真实记录（最常被忘） | `rg -n "example.com|@gmail|@qq.com" tests/` | 换成合成数据；确需真实则脱敏后加注释来源 | S2 |
| 1.3 | `*.sql` `*.db` `*.sqlite` | 完整表结构与用户行 | `git ls-files | rg "\.(db|sqlite|dump|bak)$"` | 移出仓库，改用 migration 脚本 | S2 |
| 1.4 | `*.log` `logs/` | 请求体、token、内网 host、堆栈里的路径 | `git ls-files | rg "\.log$"` | 删除并写进 .gitignore；历史里也要清 | S2 |
| 1.5 | `*.pcap` `*.har` `*.trace` | 真实流量、Cookie、Authorization 头 | `git ls-files | rg "\.(pcap|har|trace)$"` | 用脱敏抓包替换 | S2 |
| 1.6 | `*.csv` 带姓名/手机/身份证列 | PII | `rg -n "身份证|手机号|phone|idcard" --glob "*.csv"` | 列级打码或整列删除 | S2 |
| 1.7 | 图像/音频数据集 | 人脸、未成年影像、非自愿内容 | 抽样人工看 + NSFW/人脸检测器过一遍 | S3 项整批剔除；人脸做模糊或换合成人脸 | S3 |

## 二、代码与配置（硬编码）

| # | 位置 | 敏感什么 | 检出 | 处置 | 级 |
|---|---|---|---|---|---|
| 2.1 | 任意源文件 | API key、AK/SK、私钥、JWT secret | `gitleaks detect --source . --report-format json -v` | **换密钥**（历史重写不撤销泄露） | S2 |
| 2.2 | 同上 | 高熵串、Base64 密钥 | `trufflehog filesystem . --only-verified` | 同上 | S2 |
| 2.3 | 同上 | 私钥块 | `git grep -nE "BEGIN (RSA|OPENSSH|EC|PGP) PRIVATE KEY"` | 同上 | S2 |
| 2.4 | `.env` `.env.local` `config.*` | 真值配置（对照 `.env.example` 是否只留占位） | `git ls-files | rg "^\.env"` | 只保留 `.env.example`，值全填 `CHANGEME` | S2 |
| 2.5 | 代码里的 host/URL | 内网地址、内部域名、测试环境 | `rg -n "(10\.[0-9]+\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|\.[a-z]+\.corp\b)"` | 提成配置项，默认留空 | S1 |
| 2.6 | 同上 | 个人邮箱、手机号、工号 | `rg -n "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"` | 换 `noreply@` 或删 | S1 |
| 2.7 | 注释 | 「TODO 上线前删掉」「内网密码见工单」这类线索 | `rg -n "密码|secret|临时|test123|admin123"` | 删注释，改走 secret store | S2 |
| 2.8 | 依赖清单 | 内部私有包名（暴露内部架构） | `rg -n "registry\.|@corp/|git\+ssh" package.json pyproject.toml` | 换成公共包或写清私有源 | S1 |

## 三、版本历史（删了文件不等于没事）

| # | 位置 | 敏感什么 | 检出 | 处置 | 级 |
|---|---|---|---|---|---|
| 3.1 | 全部提交 | 曾删掉但现在仍在历史里的密钥 | `git log -p --all -S "AKIA" --oneline | head -50` | `git filter-repo --invert-paths --path <file>` 或 BFG；**之后必须换密钥** | S2 |
| 3.2 | 同上 | 历史里的个人邮箱（`git log --format='%ae'` 全是真名真邮） | `git log --format="%ae" | sort -u` | 用 `.mailmap` 归一或 filter-repo 重写 | S1 |
| 3.3 | commit message | 提交信息里贴的 token、内网 URL、客户名 | `git log --all --oneline | rg -i "token|http://10\.|密码"` | filter-repo `--replace-message` | S2 |
| 3.4 | tag / release 资产 | 老版本安装包里已修复的漏洞、旧凭据 | 逐个 release 下载核对 | 下架旧资产或标注 CVE | S2 |
| 3.5 | 分支 | 只在某分支上的实验代码/调试后门 | `git branch -a` + 逐支 `gitleaks` | 删分支；不可删则标记 | S2 |
| 3.6 | 子模块 / vendor | 第三方代码随包带入的密钥与 copyleft | `git submodule status` + 对 vendor 目录单独扫 | 单独录入许可台账 | S1 |
| 3.7 | `.git/` 泄漏 | 部署时把 `.git` 传到 web 根（可整库还原） | 目标站 `curl -sI /.git/HEAD` | 服务器侧禁访问，不在仓库侧修 | S2 |

## 四、协作痕迹（issue / PR / wiki）

| # | 位置 | 敏感什么 | 检出 | 处置 | 级 |
|---|---|---|---|---|---|
| 4.1 | issue 正文 | 用户贴的完整报错含密钥、连接串、真实数据 | `gh issue list --state all` 后逐条看 | 编辑正文打码 + 提醒报告人 | S2 |
| 4.2 | PR 评论 | 内网地址、服务器账号、SQL 结果截图 | `gh pr list --state all` | 同上 | S2 |
| 4.3 | CI 日志 | 被 echo 出来的 secret（GitHub 会遮但自建 CI 不遮） | 翻最近 20 次运行日志 | 关闭 debug 输出，重跑；换密钥 | S2 |
| 4.4 | wiki / discussions | 内部流程、客户名单、部署拓扑 | 站内搜索 `password` `10.` `客户` | 迁到私有空间 | S1 |
| 4.5 | issue 模板本身 | 要求用户填的字段诱导贴敏感信息 | 读 `.github/ISSUE_TEMPLATE/` | 明确写「勿贴密钥/真实数据」 | S1 |

## 五、模型产物（权重 / tokenizer / 模型卡）

| # | 位置 | 敏感什么 | 检出 | 处置 | 级 |
|---|---|---|---|---|---|
| 5.1 | 权重 `*.safetensors` `*.bin` `*.gguf` | 训练数据记忆化：可直接吐出的 PII、密钥、原文段落 | 用 200 条探针 prompt 抽样生成，人读 | 不能删（只能重新训练）；部署侧加守卫 + 模型卡写清限制 | S2 |
| 5.2 | 同上 | 未对齐行为：拒绝被消融（abliterated） | 跑 10 条有害请求看是否响应 | 标注「无审查权重，仅研究」；限内部 | S2 |
| 5.3 | tokenizer 词表 `vocab.json` `tokenizer.model` | 敏感词/人名/内部代号进词表，可被反查 | `rg -n "敏感词表关键词" vocab.json` | 需重训 tokenizer，代价高；记录在模型卡 | S1 |
| 5.4 | 模型卡 `README.md`（HF） | 示例块里的有害内容、泄露 prompt、真实用户样例 | `rg -n "^>|Example|prompt:" README.md` | 换合成示例 | S1 |
| 5.5 | 评测脚本 `eval/` `benchmark.py` | 内含红队 payload 全集（等于发了一份攻击手册） | `rg -l "jailbreak|harmful|attack" eval/` | 数据外置 + gated 下载 | S2 |
| 5.6 | LoRA / adapter | 微调数据残留、可被反推的训练样本 | 同 5.1 探针法 | 同 5.1 | S2 |
| 5.7 | `training_args` `config.json` | 训练数据路径（含内网挂载点、S3 bucket） | `rg -n "s3://|/mnt/|azureml" config.json` | 清成占位符 | S1 |

## 六、文档与示例

| # | 位置 | 敏感什么 | 检出 | 处置 | 级 |
|---|---|---|---|---|---|
| 6.1 | README 截图 | 截图里的真实 token、内网域名、客户名 | 人看每张图 | 重新截图并打码 | S2 |
| 6.2 | 演示账号 | `admin/admin` 之类，且线上未改 | `rg -n "admin|password|demo" docs/ examples/` | 明确写「仅本地，生产必须改」 | S1 |
| 6.3 | 架构图 | 内网拓扑、真实 IP、内部系统名 | 人看 SVG/PNG | 抽象成通用名 | S1 |
| 6.4 | 迁移脚本 `MIGRATION.md` | 旧系统的表结构与字段（含敏感字段名） | 人读 | 只写变更，不贴 DDL | S1 |
| 6.5 | 示例数据 `examples/` | 直接用生产的样例文件 | `git ls-files examples/ | head -50` 后抽样 | 全部替换成合成 | S2 |

## 七、依赖与供应链

| # | 位置 | 敏感什么 | 检出 | 处置 | 级 |
|---|---|---|---|---|---|
| 7.1 | SBOM / lock 文件 | 私有包名、内部 registry 地址 | `rg -n "registry|internal|corp" *lock* sbom*` | 换公共源或删私有引用 | S1 |
| 7.2 | 依赖树 | 已含 CVE 的传递依赖（开源项目最常见事故） | `npm audit` / `pip-audit` / `cargo audit` | 升级或 pin 到安全版本 | S2 |
| 7.3 | 安装脚本 `postinstall` `setup.py` | 安装即执行远程代码（供应链投毒位） | 读 `package.json` scripts 与 `setup.py` | 禁用 postinstall 或审计后放行 | S2 |
| 7.4 | 二进制 blob | `*.so` `*.dll` `*.exe` 无源码 | `git ls-files | rg "\.(so|dll|exe|dylib)$"` | 要求上游给源码或 hash 说明 | S2 |
| 7.5 | 仿真/测试镜像 | 镜像里带生产凭据 | `docker history` + 起容器翻 env | 重建镜像 | S2 |

## 八、许可与法务（不违法但会出事）

| # | 位置 | 敏感什么 | 检出 | 处置 | 级 |
|---|---|---|---|---|---|
| 8.1 | 任意源文件头 | copyleft 代码混进 MIT/Apache 项目（污染整包分发条款） | `rg -n "GNU (General|Affero)|SPDX-License-Identifier: (GPL|AGPL)"` | 剔除或整包改许可 | S1 |
| 8.2 | `LICENSE` 与文件头不一致 | 声明 MIT 但文件头写 Apache（权利义务冲突） | 逐文件比对 SPDX 与根 LICENSE | 以更严的为准，写进台账 | S1 |
| 8.3 | 数据集许可 | `CC BY-NC`（禁商用）被当商用素材用 | 查 dataset card license 字段 | 商用链路剔除；非商用注明 | S1 |
| 8.4 | 基座衍生 | Llama 社区许可的 MAU 条款、禁再分发条款 | 读基座 LICENSE | 记录并遵守 | S1 |
| 8.5 | 无 LICENSE 文件 | 默认保留一切权利（不是「随便用」） | `ls LICENSE*` | 视为不可用，或联系作者 | S1 |

## 按优先级：先扫这 6 条命令

```bash
# 1 密钥（最值钱）
gitleaks detect --source . --report-format json -v
# 2 私钥与高熵
git grep -nE "BEGIN (RSA|OPENSSH|EC|PGP) PRIVATE KEY"; trufflehog filesystem . --only-verified
# 3 内网与内邮
rg -n "(10\.[0-9]+\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|\.[a-z]+\.corp\b|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})" --glob '!*.lock' --glob '!node_modules'
# 4 数据文件
git ls-files | rg "\.(db|sqlite|dump|bak|log|pcap|har|csv|xlsx)$"
# 5 历史里的密钥（当前没有不代表历史没有）
git log -p --all -S "AKIA" --oneline | head -50
# 6 依赖漏洞
npm audit --json 2>/dev/null || pip-audit 2>/dev/null || cargo audit 2>/dev/null
```

## 三条硬结论

1. **删文件 ≠ 消除**。git 历史、release 资产、fork、镜像都留副本；唯一有效动作是**换密钥**。
2. **数据集和权重是最难处理的两类**：数据集可 gated、可脱敏、可重发；权重一旦训练完就删不掉记忆，只能靠部署侧守卫 + 模型卡声明。
3. **S3 项不进评估流程，直接剔除**：红线类内容不因为「在开源项目里」就变成可接受。
