# 开源业务操作卡（oss/）

> 判据与红线在 `../AGENTS.md` §8；本文件只放可执行动作。

## 一、候选登记

`CANDIDATES.md` 一行一个候选，格式：

| 名称 | 仓库 URL | 用途 | 提出人 | 日期 | 状态 |
|---|---|---|---|---|---|

状态取值：`候选` → `评估中` → `试用` → `收编` / `只读参考` / `不收`。

## 二、取料命令（锁版本，禁浮动）

```bash
# 只取指定 tag 的源码包（记 sha256）
curl -sL https://github.com/<owner>/<repo>/archive/refs/tags/<ver>.tar.gz -o /d/work/scratch/oss-trial/<name>@<ver>.tgz
sha256sum /d/work/scratch/oss-trial/<name>@<ver>.tgz

# 需要 git 历史时用浅克隆 + 指定 commit
git clone --depth 1 --branch <tag> https://github.com/<owner>/<repo>.git /d/work/scratch/oss-trial/<name>@<ver>
git -C /d/work/scratch/oss-trial/<name>@<ver> rev-parse HEAD
```

## 三、许可证检查

```bash
ls /d/work/scratch/oss-trial/<name>@<ver>/{LICENSE,LICENSE.md,LICENSE.txt,COPYING} 2>/dev/null
head -20 /d/work/scratch/oss-trial/<name>@<ver>/LICENSE
grep -riE "SPDX-License-Identifier" /d/work/scratch/oss-trial/<name>@<ver> --include=*.{js,ts,py,go,rs} -m1 | head
```

判定表见 `../licenses/LICENSE-POLICY.md`。

## 四、评估卡模板（cards/<owner>-<repo>.md）

```markdown
# <owner>/<repo>

- 来源：https://github.com/<owner>/<repo>
- 锁定版本：<tag> @ <commit sha>；资产 sha256：<hash>
- 许可证：<SPDX>（判定：可直接收 / 灰区 / 传染性 / 不可用）
- 用途与替代品：<一句话>；替代：<候选>
- 评级：A / B / C / D（口径见 AGENTS.md §8.4）
- 试用结论：<命令 + 真实输出摘要；失败写第几行报什么>
- 回滚：rm -rf /d/work/scratch/oss-trial/<name>@<ver>；收编后回滚见 reuse/ 对应条目
```

## 五、上游跟踪

每月一次 `../notes/oss-watch-YYYY-MM.md`：

```bash
for r in $(ls ../cards/*.md | xargs -n1 basename | sed 's/.md$//'); do
  echo "== $r"; curl -s https://api.github.com/repos/${r/-//}/releases/latest | grep -m1 tag_name
done
```

有安全公告（GitHub Security Advisory / NVD）的当轮处理：能升就升，不能升就记在卡片「风险」段并标 C 级。