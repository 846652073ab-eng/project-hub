# 许可证判定表（licenses/）

> 判据来源：`../AGENTS.md` §8.1。本表给可执行结论，不做法律解释。

## 白名单（可直接收进产物）

| SPDX | 义务 | 动作 |
|---|---|---|
| MIT | 保留版权声明与许可文本 | 产物附 LICENSE + NOTICE |
| Apache-2.0 | 保留 LICENSE、NOTICE、标注修改文件 | 同上 + 改动文件头写「Modified by …」 |
| BSD-2-Clause / BSD-3-Clause | 保留版权与免责声明 | 产物附 LICENSE |
| ISC | 保留版权与许可 | 产物附 LICENSE |
| MPL-2.0 | 改动的文件需公开 | 只引用不改；改了就公开该文件 |

## 灰名单（可用但隔离）

| SPDX | 限制 | 动作 |
|---|---|---|
| LGPL-2.1 / LGPL-3.0 | 允许动态链接，静态链接有传染风险 | 只做独立进程 / 动态库调用，卡片标灰区 |
| EPL-2.0 | 文件级传染 | 只读参考或独立进程 |

## 黑名单（不引入带外发布的产物）

| SPDX | 原因 | 动作 |
|---|---|---|
| GPL-2.0 / GPL-3.0 | 整链传染 | 只在 D:/work 内部隔离试用，卡片标「传染性」 |
| AGPL-3.0 | 网络使用也传染 | 同上，且不得部署为服务 |
| 无 LICENSE / 「All rights reserved」 | 未授权 | 不收（除非作者书面许可，卡片附原文） |

## 检查命令

```bash
# 单仓库
ls LIC{ENSE,ENCE.md,ENCE.txt} COPYING 2>/dev/null && head -20 LICENSE

# Node 依赖树
npx license-checker --summary --production

# Python 环境
pip-licenses --format=markdown --with-urls

# 已收项目的许可证齐备性（产物侧自查）
for f in $(find . -name '*.js' -o -name '*.ts' | head -50); do head -5 "$f" | grep -qi copyright || echo "缺版权头: $f"; done
```