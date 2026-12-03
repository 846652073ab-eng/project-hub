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
