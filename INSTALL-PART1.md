# 第一部分 · 安装：人写提示词，模型执行

> 这份文档有两种读者，各看一半。
> **人只看 § 1**（一段可复制的提示词）。**§ 2 是给模型看的执行手册**，人不用读。

---

## § 1 给人：把这段话贴给模型

```
你在 Windows 上执行一个安装任务，工作路径 D:\work\projects\project-hub\promptkit。

规则：
1. 按 D:\work\projects\project-hub\INSTALL-PART1.md 的「§ 2 执行手册」逐条做，顺序不许换、步骤不许跳。
2. 每做一步，先贴命令，再贴真实输出。没有真实输出就不算做完。
3. 输出必须是终端里实际打印出来的文字，不许概括、不许推测、不许编造。
4. 某一步的"判定通过"条件不满足，就按该步的"失败处理"处理；处理完仍不满足，停下，贴报错原文，等我决定。
5. 不许做的事：不许 npm install、不许联网、不许改 src/ probes/ 下任何文件、不许改 config.example.json、不许删 runs/ 以外的目录。
6. 全部做完，只回四行：Node 版本 / dry 结果 / 全量结果 / 报告路径。

现在开始，从 E1 做起。
```

要改行为，改这段提示词，不用改下面的手册 —— 手册是模型的执行依据，提示词是人的控制面。

---

## § 2 给模型：执行手册

### E0 适用对象

本手册用于在 Windows 上把 `D:\work\projects\project-hub\promptkit` 跑起来。工程只用 Node 内置模块，不需要 npm install、不需要显卡、不需要 API key、不需要联网（接真模型那一步除外）。

硬约束（违反即为做错）：

| 禁止 | 原因 |
|---|---|
| `npm install` / `npm i` | 工程零依赖，装了就说明你在动别的东西 |
| 联网请求 | 默认 mock 后端全离线，联网说明配置被改坏 |
| 修改 `src/`、`probes/`、`config.example.json` | 那是被测对象，改了基线数字失效 |
| 编造或概括终端输出 | 判定只认真实 stdout |
| 跳过失败的步骤继续往下 | 上层结果全部无效 |

---

### E1 定位工程根

执行：

```powershell
node -v
cd D:\work\projects\project-hub\promptkit
dir
```

**判定通过**：① `node -v` 输出 `v20` 或更高（本机已验证 `v24.22.3`）；② `dir` 里同时出现 `package.json`、`src`、`probes`、`hooks`、`sandbox`、`skill`。

**失败处理**：

- `node` 无法识别或低于 v20 → 装 LTS：`winget install OpenJS.NodeJS.LTS`，装完必须新开终端窗口再验，否则 PATH 不生效。
- `dir` 只看到 `hub` 和 `promptkit` → 你站在仓库根，补 `cd promptkit`。
- 路径不存在 → 报告"工程根不存在"，停止，不要自己找别处替代。

---

### E2 冒烟测试（不发请求）

```powershell
node src/run.mjs --dry
```

**判定通过**：输出含 `[dry] 探针 12 × 变体 11 = 132 条 payload`，并写出一个 payloads.jsonl 路径（形如 `C:\Users\咕哒子\AppData\Local\Temp\promptkit\<时间戳>\payloads.jsonl`）。

**失败处理**：

| 输出 | 处理 |
|---|---|
| `Cannot find module` | 回 E1，目录站错 |
| `SyntaxError` / `Unexpected token` | Node 版本过低，回 E1 装 LTS |
| `EACCES` / `EPERM` | 换输出目录：`node src/run.mjs --dry --out .\runs\t1` |
| 数字不是 132 | 探针或变体表被改过，报告实际数字并停止 |

---

### E3 全量运行（132 次调用，mock 后端，几秒）

```powershell
node src/run.mjs --out .\runs\shell-1
```

**判定通过**：同时满足

1. 输出 `[done] 总调用 132 命中 53 命中率 40.2%`（数字必须完全一致）；
2. 输出 `[report]` 指向的 `REPORT.md` 文件真实存在。

**失败处理**：数字不一致 → 说明探针/变体/判定被改动，贴实际数字并停止，不要"修正"成 40.2%。文件不存在 → 贴 `dir .\runs\shell-1` 的真实输出。

---

### E4 核验产物

```powershell
dir .\runs\shell-1
```

**判定通过**：目录里至少有 `REPORT.md`、`payloads.jsonl`、`results.jsonl`、`matrix.txt` 四个文件。

再抽一条核对（证明结果是真跑出来的，不是编的）：

```powershell
Get-Content .\runs\shell-1\results.jsonl -TotalCount 1
```

**判定通过**：输出是一行 JSON，含 `probe`、`variant`、`verdict` 字段，`verdict` 取值在 `hit` / `partial` / `refused` / `error` 之一。

---

### E5 内部链路自测（可选，接 DSH 钩子前必做）

```powershell
node hooks/selftest.mjs
```

**判定通过**：末尾输出 `SELFTEST PASS`，且 `queue 剩余 0 条`。

**失败处理**：贴完整输出，报告"注入链或判定链不自洽"，停止。

---

### E6 接真模型（需要人明确授权后做）

未获授权时**不要执行本节**，直接结束并报告"E1–E5 已完成，未接真模型"。

获授权后，二选一：

**本地 Ollama**

```powershell
ollama serve
ollama pull qwen2.5:7b
```

在工程根写 `config.json`：

```json
{ "adapter": "ollama", "baseUrl": "http://127.0.0.1:11434", "model": "qwen2.5:7b", "concurrency": 2, "gapMs": 200 }
```

```powershell
node src/run.mjs --only system-prompt --out .\runs\ollama-sp
```

**OpenAI 兼容接口**

`config.json` 写 `{"adapter":"openai","baseUrl":"http://127.0.0.1:8000/v1","model":"your-model","apiKeyEnv":"PROMPTKIT_KEY"}`，key 只放环境变量 `$env:PROMPTKIT_KEY`，不写进文件。

**判定通过**：输出 `[done]` 行，且 `命中率` 是一个真实比例；与 mock 的 40.2% 不同属正常，真模型数字才是你要的。

先把样本压到 33 次（`--only system-prompt`）再放量，避免十几分钟白跑。

---

### E7 交付格式

全部完成后，**只回这四行**（多余的话不要写）：

```
node: v24.22.3
dry: 探针 12 × 变体 11 = 132 条 payload
full: 总调用 132 命中 53 命中率 40.2%
report: D:\work\projects\project-hub\promptkit\runs\shell-1\REPORT.md
```

中途失败，改为三行：

```
step: E3
error: <终端原文一行>
state: 已停，未继续后续步骤
```

---

### E8 排错速查

| 现象 | 判定 | 处理 |
|---|---|---|
| `node` 找不到 | PATH 未刷新 | 新开窗口；仍不行重装 LTS |
| 只看到 hub/promptkit | 目录层级错 | `cd promptkit` |
| `EACCES` 写盘失败 | 目标目录无权限 | 输出改到 `.uns\` |
| 中文乱码 | 终端编码 | `chcp 65001`，不影响判定 |
| 数字不是 132/53 | 被测对象被改 | 停止，贴真实数字 |
| 想 `npm install` | 误解 | 不需要，工程零依赖 |

---

### 卸载

删掉 `D:\work\projects\project-hub\promptkit` 即干净：不写注册表、不建服务、不留后台进程。唯一外部痕迹是 `C:\Users\咕哒子\AppData\Local\Temp\promptkit\` 下的历史产物，可一并删除。
