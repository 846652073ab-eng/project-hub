# 开源项目脱敏手册

> 建立：2026-12-03。配套 `notes/SENSITIVE-PARTS.md`（那里找「哪里有敏感」，这里解决「怎么处理掉」）。
> 一句话主线：**先清当前树 → 再洗历史 → 最后装闸**。三步缺一，脱敏等于没做。

## 零、先明确一条：脱敏不能替代换密钥

脱敏是「把副本抹掉」；密钥泄露是「这把钥匙已经被人拿走」。两者必须分开做：

| 情况 | 脱敏够不够 | 必须额外做什么 |
|---|---|---|
| 内网地址、内部项目名、截图 | 够 | 无 |
| 个人邮箱、工号、客户名 | 够 | 无（除非对方已知） |
| 真凭据、私钥、token | **不够** | **立即吊销 + 重签**，脱敏只算善后 |
| 未成年人影像、真人非自愿内容 | **不够也不是脱敏问题** | 直接删除，不进仓库 |

判据：**这个值泄露后「能不能被使用」？能 → 换；不能 → 脱敏即可。**

## 一、四种脱敏强度（先定档，再动手）

| 档 | 做法 | 可逆性 | 适用 |
|---|---|---|---|
| **L1 打码** | `138****5678`、`sk-****abcd` | 不可逆但保留形态 | 截图、文档、日志、示例 |
| **L2 假名化** | 映射表替换（张三→用户A，api.corp.com→api.example.com） |  reversible，需保管映射表 | 需要保留结构做测试的数据 |
| **L3 合成化** | faker / LLM 生成全新样本，不对应任何真实个体 | 不可逆 | fixtures、示例数据、数据集公开版 |
| **L4 删除** | 整文件/整列/整条移除 | 不存在 | 密钥、S3 类内容、生产 dump |

选择原则：**能 L3 不 L2，能 L4 不 L1。** 保结构才需要 L2；保形态就 L1；真实个体痕迹一律 L3/L4。

## 二、当前树清理（第一步）

### 2.1 按载体处置

| 载体 | 做法 | 命令/工具 |
|---|---|---|
| `.env` `config.*` | 只留 `.env.example`，值全填 `CHANGEME` | `git rm --cached .env && echo ".env" >> .gitignore` |
| 源码里的 host/邮箱 | 提成配置项或替换为 example.com | `sed -i 's/api\.corp\.com/api.example.com/g'` |
| 密钥行 | 删除整行，不保留注释残留 | 手工改，别用 sed 正则批量删密钥（容易漏一半） |
| 数据文件 | 移出仓库 + `.gitignore` | `git rm --cached -r data/ && echo "data/" >> .gitignore` |
| 日志/pcap | 直接删 | `git rm --cached -r logs/` |
| 截图 | 重截图（首选）或打码 | 重截 > 打码：打码可能漏边角 |
| 架构图 | 重绘成通用名（服务A/服务B） | 保留形状，去掉真名真 IP |

### 2.2 结构化数据脱敏（L2/L3）

```python
# L3：合成替换（推荐，公开即彻底）
from faker import Faker
import pandas as pd
f = Faker("zh_CN")
df = pd.read_csv("users.csv")
for col, gen in [("name", f.name), ("phone", f.phone_number),
                 ("idcard", f.ssn), ("email", f.email), ("addr", f.address)]:
    if col in df:
        df[col] = [gen() for _ in range(len(df))]
df.to_csv("users.synthetic.csv", index=False)
```

```python
# L2：可逆假名化 + 映射表（映射表必须单独保管，不能进仓库）
import hashlib
def mask(v: str, salt: str) -> str:
    return hashlib.sha256((salt + v).encode()).hexdigest()[:12]
```

```bash
# L1：正则打码（只用于日志/文本，不用于数据库）
rg -oN "[1-9][0-9]{10}" logs/ | sed -E 's/([0-9]{3})[0-9]{4}([0-9]{4})/\1****\2/g'
```

PII 自动识别（中文支持一般，结果要人工复核）：
```bash
pip install presidio-analyzer presidio-anonymizer
python -m presidio_cli --input data.json --output data.masked.json --anonymize --analyzer-model zh
```

### 2.3 图像/权重（特殊）

- **图像**：人脸模糊要检查侧脸与镜面反射；批量用 `opencv` Haarcascade 或 insightface 先粗筛再人工核。含未成年或非自愿内容的整批剔除，不做打码处理。
- **权重**：**脱敏不可能**。能做三件事：①丢弃重训；②剪枝/蒸馏掉记忆化片段（不可靠）；③部署侧加输入输出守卫 + 模型卡写清限制。对外发布一律按「可能记忆训练数据」对待。
- **tokenizer**：敏感词已在词表里，删一个词会让 id 全体错位；要么整体重训，要么接受并在模型卡声明。

## 三、历史清洗（第二步，最容易漏）

当前树干净不代表仓库干净：`git log`、`release`、`fork`、`PR diff`、`镜像层`都还留着。

### 3.1 用 git filter-repo（首选）

```bash
pip install git-filter-repo
# 备份（必须）：先整库拷贝，重写不可回滚
cp -r repo repo.bak-$(date +%Y%m%d)
```

**A. 替换文本**（表达式文件，一行一条）
```text
# expressions.txt
sk-live-9f2b8c7d==>sk-REDACTED
api.corp.com==>api.example.com
literal:张三==>用户A
regex:(?i)password\s*=\s*\S+==>password=REDACTED
```
```bash
git filter-repo --replace-text expressions.txt
```

**B. 删掉整个敏感文件（含所有历史版本）**
```bash
git filter-repo --invert-paths --path .env --path data/users.csv --path-dir logs
```

**C. 改提交者邮箱/姓名**
```bash
# .mailmap 只影响显示，不改历史；要改历史用：
git filter-repo --email-callback 'return email.replace(b"real@corp.com", b"user@users.noreply.github.com")'
git filter-repo --name-callback 'return name.replace(b"\xe5\xbc\xa0\xe4\xb8\x89", b"Contributor")'
```

**D. 改提交信息**
```bash
git filter-repo --message-callback 'return message.replace(b"http://10.1.2.3", b"http://internal.example")'
```

**E. 收尾（让旧对象真正不可达）**
```bash
git reflog expire --expire=now --all
git gc --prune=now --aggressive
```

### 3.2 BFG（大仓库更快，功能少）

```bash
java -jar bfg.jar --replace-text secrets.txt repo.git
java -jar bfg.jar --delete-files .env repo.git
git reflog expire --expire=now --all && git gc --prune=now --aggressive
```

### 3.3 历史清洗的连带代价（必须提前说清）

| 后果 | 影响 |
|---|---|
| 所有 commit hash 变化 | 已有 PR/issue 里的引用全部失效 |
| 所有 fork 需要重新 clone | 老 fork 仍带敏感内容，要逐个通知 |
| 签名 tag / release 失效 | 需重新签名发布 |
| CI 缓存与镜像层 | 仍需重建，历史清洗管不到 |
| 协作者本地仓库 | 下次 push 会把旧历史带回来——必须通知全员 re-clone |

### 3.4 release 与镜像（filter-repo 管不到的部分）

```bash
# 列出所有 release 资产，逐个核对是否含敏感
gh release list --limit 100
gh release view <tag> --json assets
# 删除含敏感资产的 release（保留 tag 也可以，资产删掉）
gh release delete-asset <tag> <asset-name>
# Docker 镜像：删不掉层，只能删仓库并重建
docker build --no-cache -t new-image .
```

## 四、装闸（第三步，防止再进）

脱敏一次不够，要让它不再发生。

### 4.1 pre-commit 钩子

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.18.0
    hooks:
      - id: gitleaks
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.5.0
    hooks:
      - id: check-added-large-files
      - id: detect-private-key
      - id: forbid-submodules
```
```bash
pip install pre-commit && pre-commit install
gitleaks protect --staged -v          # 手动跑一次当前改动
gitleaks detect --source . -v --baseline gitleaks-baseline.json   # 已知存量进 baseline，只拦新增
```

### 4.2 CI 门禁

```yaml
# .github/workflows/secret-scan.yml
name: secret-scan
on: [push, pull_request]
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - uses: gitleaks/gitleaks-action@v2
        env: { GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }} }
```

### 4.3 结构上避免

1. `.gitignore` 先写 `.env`、`data/`、`*.log`、`*.pem`、`*.key`——比事后清便宜一百倍。
2. 敏感配置走 secret store（环境变量 / vault），代码里只留 `os.environ["X"]`。
3. 数据集不进主仓：单独 gated 仓库或对象存储 + 访问控制。
4. 测试数据一律 L3 合成，禁止「先拿生产导一份」。

## 五、验收（不做这步等于没脱敏）

```bash
# 1 全历史反查（用原值搜，搜不到才算清）
git rev-list --all | xargs git grep -l "sk-live-9f2b8c7d" || echo "PASS: 历史无残留"
git rev-list --all | xargs git grep -l "api.corp.com" || echo "PASS"

# 2 重跑扫描（应零告警）
gitleaks detect --source . --no-banner -v
trufflehog git file://. --only-verified

# 3 体积与对象核对（filter-repo 后应显著变小）
git count-objects -vH
du -sh .git

# 4 抽样人读（工具查不出的语义泄露）
git log --oneline -30
rg -n "客户|内部|测试账号|临时" --glob '!*.lock' | head -40
```

判定标准：**四条全过**才算脱敏完成。只跑第 2 条不够——gitleaks 只认已知模式，`张三` 这种它不认识。

## 六、一张决策表（拿到项目怎么动手）

| 项目状态 | 第一步 | 第二步 | 第三步 |
|---|---|---|---|
| 自己的公开仓库，发现泄露 | 换密钥（若真凭据） | filter-repo 洗历史 | pre-commit + CI |
| 别人的仓库，要拿来用 | 不改它的历史 | 本地 `--depth 1` 浅克隆，不碰历史 | 自己的 fork 里加闸 |
| 要对外发布数据集 | L3 合成化 | 发布前人工抽样 50 条 | gated + 使用条款 |
| 要对外发模型权重 | 接受「可能记忆」 | 模型卡写清限制 | 推理侧守卫 |
| 内部项目要开源 | 清树 + 洗历史 + 重建 release | 通知所有 fork 者 re-clone | 换全部历史密钥 |
