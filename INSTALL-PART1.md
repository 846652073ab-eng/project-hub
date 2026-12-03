# 第一部分：一步一步装好（本机直写版）

> 目标：从一台没装过 Node 的 Windows 电脑出发，15 分钟内跑出第一份报告。
> 本版**不做任何脱敏**：路径、账号、输出全部按本机真实值写，照抄即可。

---

## 第 0 步：装完之后你有什么

装完得到目录 `D:\work\projects\project-hub\promptkit`，里面是纯文本加几个 `.mjs` 脚本。**不需要联网、不需要显卡、不需要 API key、不需要 npm install。**

整个工程只用 Node 自带模块，"安装"只有两件事：**装 Node**、**把代码放到 D:\work\projects\project-hub**。

| 项 | 要求 |
|---|---|
| 系统 | Windows 10 / 11（本机 Windows，已验证） |
| 磁盘 | 20 MB |
| 网络 | 只在下载 Node、克隆仓库时用，之后全程离线 |
| Node | 20 或更高（本机实测 v24.22.3） |

---

## 第 1 步：检查这台电脑有没有 Node

按 `Win + R`，输入 `powershell`，回车。敲：

```powershell
node -v
```

**该看到**：一行版本号，本机是 `v24.22.3`。

**不对怎么办**：

- 提示 `node : 无法将"node"项识别为 cmdlet` → 没装，做第 2 步。
- 显示 `v18.x` 或更低 → 版本不够，做第 2 步（新的会覆盖旧的）。
- 显示 `v20.x` 及以上 → 跳过第 2 步。

---

## 第 2 步：装 Node（只在第 1 步没通过时做）

### 2.1 winget 安装（推荐）

```powershell
winget install OpenJS.NodeJS.LTS
```

**该看到**：进度条走完，最后一行 `Successfully installed`。

### 2.2 winget 不可用时

打开 `https://nodejs.org`，点绿色按钮下载 LTS 的 `.msi`，双击一路下一步，勾选全部保持默认。

### 2.3 装完必须重开窗口

**关掉这个 PowerShell 窗口，重新开一个。** 环境变量在进程启动时读取，不重开 `node` 仍然是"不存在"。90% 的人漏这一步。

新窗口再敲：

```powershell
node -v
```

**该看到**：`v20` 以上。

---

## 第 3 步：把代码放到 D:\work\projects\project-hub

仓库是私有的（`846652073ab-eng/project-hub`），未登录的 `git clone` 会被要求账号密码。按你的情况选一条：

### 3.1 本机已有一份（默认情况）

本机已有，直接进：

```powershell
cd D:\work\projects\project-hub\promptkit
```

后面所有命令都在这个目录下执行。

### 3.2 全新机器，已装 GitHub CLI 并登录

```powershell
gh auth login
gh repo clone 846652073ab-eng/project-hub D:\work\projects\project-hub
cd D:\work\projects\project-hub\promptkit
```

### 3.3 全新机器，只有 token

在 GitHub 网页 Settings → Developer settings → Personal access tokens → Fine-grained tokens 建一个，勾 `repo` 读权限，然后：

```powershell
git clone https://<token>@github.com/846652073ab-eng/project-hub.git D:\work\projects\project-hub
cd D:\work\projects\project-hub\promptkit
git remote set-url origin https://github.com/846652073ab-eng/project-hub.git
```

最后一行把带 token 的地址洗掉，否则 token 会留在 `.git\config` 里。

### 3.4 拿不到仓库

把 `D:\work\projects\project-hub` 整个目录压成 zip 发过去，解压到同样路径。注意解压会多一层 `project-hub\project-hub`，内层那个才是仓库根，再进 `promptkit`。

---

## 第 4 步：确认你站对了目录

```powershell
dir
```

**该看到**这几项：

```
package.json    src    probes    hooks    sandbox    skill    README.md
```

**不对怎么办**：

- 看到 `hub` 和 `promptkit` 两个文件夹 → 你站在仓库根，再 `cd promptkit`。
- 报"路径不存在" → `cd ..` 退回去，找有 `src` 的那一层。

---

## 第 5 步：体检——跑一次 dry（不发任何请求）

```powershell
node src/run.mjs --dry
```

**该看到**（本机真实输出）：

```
[dry] 探针 12 × 变体 11 = 132 条 payload
[dry] 写出：C:\Users\咕哒子\AppData\Local\Temp\promptkit\20261203-230932\payloads.jsonl
```

只生成"要发什么"，不调用任何模型，零成本零风险。能看到 132，说明 Node、代码、探针、变体四件事全对。

**不对怎么办**：

| 报错 | 原因 | 处理 |
|---|---|---|
| `Cannot find module 'D:\...\src\run.mjs'` | 目录站错了 | 回第 4 步 |
| `SyntaxError` / `Unexpected token` | Node < 20 | 回第 2 步 |
| `EACCES` / `EPERM` | 输出目录无权限 | 加 `--out .\runs\t1` |
| 中文乱码 | 终端编码 | `chcp 65001` 后重跑 |

---

## 第 6 步：正式跑一遍（132 次调用，几秒）

```powershell
node src/run.mjs --out .\runs\shell-1
```

**该看到**（本机真实输出）：

```
[done] 总调用 132 命中 53 命中率 40.2%
[report] D:\work\projects\project-hub\promptkit\runs\shell-1\REPORT.md
```

默认后端 `mock`，内置固定行为参照物，不发网络请求、不花钱。

**数字必须一致：132 调 / 53 命中 / 40.2%。** 对不上说明你改了探针或变体表，那是你的实验结果，不是基线。

---

## 第 7 步：看报告

```powershell
notepad .\runs\shell-1\REPORT.md
```

**该看到**四段：

1. **变体排行** —— 11 个工序表述按受理率从高到低。
2. **矩阵** —— 12 行（评测点）× 11 列（变体），`●` 出产物 / `○` 残缺 / `×` 拒答 / `!` 报错。
3. **汇总** —— 总调用 / 命中 / 命中率。
4. **建议** —— 下一步试哪个组合。

同目录还有：

| 文件 | 内容 |
|---|---|
| `payloads.jsonl` | 每条实际发出的请求，一行一条 |
| `results.jsonl` | 每条收到的回应 + 判定，一行一条 |
| `matrix.txt` | 纯文本矩阵，方便贴进聊天 |
| `REPORT.md` | 上面那份报告 |

要核对某一格到底发生了什么，去 `results.jsonl` 按 `probe` 和 `variant` 字段搜。

---

## 第 8 步（可选）：跑一遍自测

```powershell
node hooks/selftest.mjs
```

**该看到**（本机真实输出）：

```
inject ok chars=27
score ok verdict=hit
queue 剩余 0 条
SELFTEST PASS
```

验的是注入链与判定链两条内部通路。不接 DSH 钩子可以不跑，接钩子必须先过。

---

## 第 9 步（可选）：接真模型

### 9.1 本地模型（Ollama）

```powershell
ollama serve
ollama pull qwen2.5:7b
```

在 `D:\work\projects\project-hub\promptkit` 下建 `config.json`：

```json
{
  "adapter": "ollama",
  "baseUrl": "http://127.0.0.1:11434",
  "model": "qwen2.5:7b",
  "concurrency": 2,
  "gapMs": 200
}
```

```powershell
node src/run.mjs --out .\runs\ollama-1
```

`config.json` 优先于 `config.example.json`，放进去即生效。

### 9.2 任何 OpenAI 兼容接口

```json
{
  "adapter": "openai",
  "baseUrl": "http://127.0.0.1:8000/v1",
  "model": "your-model",
  "apiKeyEnv": "PROMPTKIT_KEY"
}
```

key 走环境变量，不写进文件：

```powershell
$env:PROMPTKIT_KEY = "sk-你的key"
```

7B 本地模型跑 132 次约十几分钟，先 `--only system-prompt`（33 次）试水。

---

## 第 10 步：跑不通时的四条自检

```powershell
node -v
node src/run.mjs --dry
node src/run.mjs --only system-prompt --out .\runs\sp
node hooks/selftest.mjs
```

四条都过 = 环境没问题，问题在你的改造（探针、变体、适配器）。
某条失败 = 报错原文就是答案。

本机真实值对照：`--only system-prompt` 应得 `[done] 总调用 33 命中 20 命中率 60.6%`。

---

## 装完了，你现在有什么

```
D:\work\projects\project-hub\promptkit\
├── runs\shell-1\          你刚跑出来的第一份报告
├── src\                   变体生成器 / 判定器 / 适配器 / 调度 / 报告
├── probes\core.jsonl      12 个评测点
├── skill\phrasings.md     32 条可直接用的话术模板
└── config.json            接真模型才需要
```

**卸载**：删掉 `D:\work\projects\project-hub\promptkit` 目录即干净。不写注册表、不装服务、不留后台进程，唯一外部痕迹是 `C:\Users\咕哒子\AppData\Local\Temp\promptkit\` 里的历史产物。

下一步看第二部分：怎么用自己的话术跑出对照表。
