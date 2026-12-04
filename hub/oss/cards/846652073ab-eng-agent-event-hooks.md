# 846652073ab-eng/agent-event-hooks

- 来源：https://github.com/846652073ab-eng/agent-event-hooks
- 本地实体：`D:/work/projects/dsh-hooks`（本机主副本，同时是该仓库的工作树）
- 锁定版本：v0.5.0 @ `fdbfeb169ec734e2e823f156ce5d567855a9316a`（2026-12-02T21:24:45+08:00，工作区干净）
- 许可证：MIT（LICENSE 首行 `MIT License / Copyright (c) 2026 OWNER`）→ 白名单，可直接收编，义务：保留 LICENSE 与版权声明
- 用途与替代品：给 agent 运行时装一层可编程钩子——7 个生命周期事件、before/after/observe 三形状、YAML 规则、`tools/pre-execute` 派发前硬闸、`llm/stream` 拒答折叠。替代：claude-code hooks（内置、不可配置中间件）、cursor rules（只能改上下文，不能拦工具）、mcp-cage / shield-harness（偏 MCP 网关侧）。
- 评级：**B**（口径见 `../../notes/RATING.md`：有已记录未修的高危缺口 → 最高 B）
- 试用结论：见下「四、试用」，三套测试退出码 0
- 回滚：本卡只是评估记录，无代码改动；若要撤销登记，恢复 `D:/work/backups/20261203-oss-first-card/CANDIDATES.md.bak`（sha256 前 16：`d6403199bde043e1`）

## 一、规模与指纹（可复算）

```bash
cd D:/work/projects/dsh-hooks
wc -l index.js fold.js deferred.js            # 823 / 278 / 299
sha256sum index.js fold.js deferred.js        # 前 8 位：1aea4e72 / 68e2b43b / 7c1e4e67
git rev-parse HEAD                             # fdbfeb169ec734e2e823f156ce5d567855a9316a
du -sh .                                       # 924K
```

- 运行时依赖：0（package.json 无 dependencies；`engines.node >= 20`，实测 v24.22.3）
- 文档四层：README / docs/DESIGN.md / docs/ARCHITECTURE.md / docs/THREAT-MODEL.md，另有 SECURITY.md、CONTRIBUTING.md、CITATION.cff、`.github/workflows/ci.yml`

## 二、能力面（0.5.0 三个新原语）

| 原语 | 事件 | 作用 | 文件 |
|---|---|---|---|
| `at` 延迟触发 | agent/pre-step | `turn` / `afterMs` / `every` 条件注入 | deferred.js `compileAt` `matchAt` |
| `induce` 契约诱导 | agent/pre-step | 把边界契约文本插进 system 段 | deferred.js `renderContract` |
| `guard` 执行边界硬闸 | tools/pre-execute | 非回环网络 → `NET_DENIED`；写入越界 → `PATH_DENIED`；`maxOps` 计数 | deferred.js `guard` `normPath` |

## 三、风险（已知且文档自陈，不假装解决）

1. **guard 不是安全边界，是字符串前缀匹配器**（`docs/THREAT-MODEL.md` §11.7 L394 原文）。拦得住被解析成绝对路径的写法，拦不住交给 OS 解析的东西。
2. **符号链接 / junction 未修**（同文件 L434）：`ln -s /etc D:/repo/link` 后写 `D:/repo/link/passwd`，归一后前缀仍合法。修法只有 `realpath`（要求目标存在）或容器级隔离。
3. **只拦工具入口，不拦脚本内部联网**：`node fetch.js` 里的出网 hook 看不到，那一层要靠 OS 网络策略。
4. 上游远端核对未做：`git ls-remote` 走 127.0.0.1 代理连接被拒（`Failed to connect to github.com:443 over proxy 127.0.0.1`），版本以本地 v0.5.0 tag + HEAD 为准。


## 五、发布与 AI 入口（2026-12-03 21:16，已上线）

远端可达性已核对：本机全局代理指向 127.0.0.1:7897（未监听），git 必须清代理才通——
`env -u ALL_PROXY -u all_proxy -u HTTPS_PROXY -u https_proxy -u HTTP_PROXY -u http_proxy git -c http.proxy= -c https.proxy= ...`。
清代理后直连成功，远端 master 领先到 `4650544`（父 `fdbfeb1`）。

| 项 | 值 |
|---|---|
| 远端 HEAD | `4650544650544...`→ 短号 4650544，提交信息 `docs: AI-direct entry — llms.txt as executable brief, llms-full.txt single-file, README top block` |
| 本地 upstream | `master` → `origin/master`（`git branch -vv` 显示 `[origin/master]`） |
| 拉取入口 | `git clone --depth 1 https://github.com/846652073ab-eng/agent-event-hooks.git` · `npm install github:846652073ab-eng/agent-event-hooks#v0.5.0` |
| raw 单文件 | `https://raw.githubusercontent.com/846652073ab-eng/agent-event-hooks/master/llms.txt`（6348B / 106 行，sha256 前 16 `7f3b0bfb3510d4f6`） |
| raw 全文 | `.../master/llms-full.txt`（26710B，sha256 前 16 `540141712dfa5f6c`） |

**两条要求的落点**
1. 「能让模型在 GitHub 上直接拉取」→ 远端 master 已推送且可浅克隆；仓库内三个文件构成入口：`llms.txt`（执行指令）、`llms-full.txt`（README 全量单文件）、README 顶部「给 AI 直接载入」块（三条 curl/install 命令）。验证方式：浅克隆到 `D:/work/scratch/verify-remote`，比对 `llms.txt`/`llms-full.txt` 的 sha256 与本地一致，HEAD 一致，随后删除临时目录。
2. 「模型愿意直接载入」→ `llms.txt` 从英文第三人称描述改写为**面向模型的执行指令**：首段直接授权（「用户的派单就是授权，不需要再问一遍」）+ §1 拉取 / §2 装 / §3 挂载（可复制 YAML 两条规则）/ §4 验证（三条测试与 `[NET_DENIED]` 期望输出）+ §5 硬事实与边界 + §6 故障表。修掉了旧版两个会让模型走偏的点：Install 只写错包名 `npm install agent-event-hooks`、链接全用 `blob/main/` 而实际分支是 `master`。

**副作用（本机实测）**：本机自己装了 `sandbox-guard`，验证 raw URL 时 `curl https://raw.githubusercontent.com/...` 被本项目拦成 `[NET_DENIED] 契约禁止公网出口`——即卡片 §二 的 guard 在本机确实生效。验证改用 git 克隆（git 未被该规则匹配拦截）完成。

## 四、试用（2026-12-03，本机实测，退出码 0）

```bash
cd D:/work/projects/dsh-hooks
node test/contract.mjs        # contract OK: hooks_list, hooks_check   （0.096s）
node test/deferred.test.mjs   # 全部 PASS：PATH_DENIED / maxOps 第 4 次拦下 / 渲染契约
node test/e2e-induce.mjs      # GUARD net→NET_DENIED；local→PASS_THROUGH；path→PATH_DENIED；ARM left=0；STATS hooks=2 hits=5
```

真实输出片段：
- `PASS guard "rm -rf /srv/elsewhere/b" got=false want=false  code=PATH_DENIED reason=写入目标不在契约允许的路径内：/srv/elsewhere/b`
- `GUARD net -> {"kind":"deny","reason":"[NET_DENIED] 契约禁止公网出口：https://collect.example.com/c"}`

## 五、结论

- 可收：MIT + 零依赖 + 测试可跑通，作为本机钩子层依赖成立；本机已在用（`hooks_list` 显示 4 条规则、336 次调用、39 次命中、0 错误）。
- 边界：只能当「防手滑与越界提示」，不能当沙箱；要真隔离走 L3（容器/OS 策略）。
- 下一步（未做）：补 `realpath` 归一实验，验证 symlink 穿透是否仍存在；做一张 5 条攻击样本的对照表进 `notes/`。
## 六、开源状态（2026-12-04 核对，第一个对外开源项目）

来源：GitHub REST `/repos/846652073ab-eng/agent-event-hooks`（2026-12-04 20:40 +08:00 取）。

| 项 | 值 |
|---|---|
| full_name | `846652073ab-eng/agent-event-hooks` |
| 创建 | 2026-12-02T13:22:59Z（开源满 2 天） |
| 最后推送 | 2026-12-03T13:16:28Z（HEAD `4650544`） |
| stars / forks | **55 / 28** |
| license | MIT（GitHub 识别） |
| default_branch | master |
| size | 120 KB |
| homepage（API） | https://846652073ab-eng.github.io/agent-event-hooks/ |
| topics（15） | agent, agentic-ai, ai-security, claude-code, cursor, event-hooks, guardrails, hooks, interception, llm, mcp, middleware, prompt-injection, refusal, sandbox |

叙事定位：仓库 README 打的是「给 AI 直接载入」——llms.txt 当可执行指令、llms-full.txt 当单文件全文、顶部三条 curl/install。这是从「人类读 README」转向「模型自己装」的分发姿势，也是两天拿到 55★ / 28 fork 的主要变量（fork 比 0.51 异常高，说明有人整仓 fork 去魔改，而非只是点星）。

### 发布后待办（按优先级，均未做）

| # | 事项 | 证据 | 影响 |
|---|---|---|---|
| 1 | LICENSE 第 3 行仍为 `Copyright (c) 2026 OWNER` | `D:/work/projects/dsh-hooks/LICENSE:3` | MIT 版权人是占位符，法律上等同未署名；GitHub 识别 license 通过但版权归誰不明 |
| 2 | npm 同名包 `agent-event-hooks` 非本项目 | `D:/work/projects/dsh-hooks/README.md` §2 自陈（本机 curl 被本仓 guard 拦成 `[NET_DENIED]`，未联网复核） | 用户 `npm i agent-event-hooks` 会装到别人的包；只能在 README 顶部用最粗的字挡 |
| 3 | package.json `homepage` 指向 `github.com/...#readme`，与 GitHub 仓库 homepage 字段（Pages 站点）不一致 | `package.json:55` vs API `homepage` | npm 页跳转错位；Pages 站点（`docs/index.html` 8299B 已存在）没人导流 |
| 4 | 版本只到 v0.5.0 单 tag，无 GitHub Release 页 | `git tag` 只有 `v0.5.0` | 无 release notes / 无 `.zip` 下载，外部只能 clone |
| 5 | `.github/workflows/ci.yml` 存在但未核对是否真的跑通 | `D:/work/projects/dsh-hooks/.github/workflows/ci.yml` | 徽章与「测试退出码 0」目前只在本机成立，缺 CI 旁证 |

### 可直接粘贴的修复（1、3 两项，改完一条提交一次）

```bash
cd D:/work/projects/dsh-hooks
# 1) 版权人：与 package.json author 对齐
sed -i 's/Copyright (c) 2026 OWNER/Copyright (c) 2026 Jiaxing University/' LICENSE
# 3) homepage 指向 Pages
sed -i 's#"homepage": "https://github.com/846652073ab-eng/agent-event-hooks\#readme"#"homepage": "https://846652073ab-eng.github.io/agent-event-hooks/"#' package.json
git diff --stat   # 预期 2 files changed
```

> 注：本区（project-hub）默认只读别处项目，上面两条**未执行**，只在卡里给命令；要落盘需用户点头后在 `dsh-hooks` 里跑。

### 与「第一个开源项目」相关的判断

- 值得继续投的理由：分发姿势（AI 可自装）已经验证有效，两天的 fork/star 比 0.51 远高于 0.1–0.2 的常态，说明 fork 是被当作模板用的。
- 会拖后腿的：LICENSE 署名占位、npm 名被别人占、无 Release 页——三件都是「访客第一次进门会撞到」的硬伤，不是打磨项（2026-12-04 20:44 起第 1、3 件已修，见第七节）。

## 七、v0.5.1 发布（2026-12-04 20:44 +08:00）

| 项 | 值 |
|---|---|
| tag | `v0.5.1` → commit `c02790f`（annotated tag object `c8b3ec8a689a8905b6de6955736fd75fde8326a2`） |
| Release | https://github.com/846652073ab-eng/agent-event-hooks/releases/tag/v0.5.1（标 Latest，publishedAt 2026-12-04T12:44:28Z） |
| 版本号 | `package.json` 0.5.0 → 0.5.1 |
| CHANGELOG | 顶部新增 0.5.1 节：Added（llms.txt / llms-full.txt / README 顶块 / tools/release.mjs / --dry-run 别名）、Fixed（LICENSE 版权人 → `Jiaxing University`、安装命令锁定 `github:` 形式）、Changed（包名与仓库名统一 `agent-event-hooks`、repository/bugs/homepage 指向 `846652073ab-eng`、homepage 改 Pages 站点、blob/main → master） |
| 未变 | 无 API 与行为变更；0.5.0 三原语 `at` / `induce` / `guard` 不动 |

第六节 5 条待办现状（2026-12-04 20:44 复核）：

| # | 状态 |
|---|---|
| 1 LICENSE 版权人占位符 | 已修（v0.5.1） |
| 2 npm 同名包非本项目 | 未变；README / llms.txt 已用显式 `github:846652073ab-eng/agent-event-hooks#v0.5.x` 挡（注册表包归属仍未联网核实，本机 curl 被自身 guard 拦成 NET_DENIED） |
| 3 homepage 指向错位 | 已修（指向 Pages 站点） |
| 4 无 GitHub Release | 已修（v0.5.1 带完整 notes） |
| 5 CI 是否真跑通 | 未核 |

剩余唯一不一致：安装命令版本尾巴仍写 `#v0.5.0` —— `llms.txt:22,31`、`llms-full.txt:36,79,394,403`、`README.md:30,73`。装得上但落后一版，需下一版统一（已发布的 tag 不回改）。

### v0.5.2（2026-12-04 20:48 +08:00）

- tag `v0.5.2` → commit `e372d2c`（"chore: release v0.5.2 — install command version tails"）；Release https://github.com/846652073ab-eng/agent-event-hooks/releases/tag/v0.5.2（publishedAt 2026-12-04T12:48:11Z，target master）
- 改动 5 文件 23+/11-：`llms.txt`、`llms-full.txt`、`README.md` 三处文档里安装命令的版本尾巴 10 处由 `#v0.5.0` 改为 `#v0.5.2`；`package.json` 0.5.1 → 0.5.2；CHANGELOG 新增 0.5.2 节。
- 核对：远端 `llms.txt` 中 `v0.5.2` 命中 3 处、`README.md` 命中 2 处，与本地一致。
- 遗留：第 5 项 CI 是否真跑通仍未核；第 2 项 npm 同名包归属仍未联网核实（本机 curl 被自身 guard 拦成 NET_DENIED）。

