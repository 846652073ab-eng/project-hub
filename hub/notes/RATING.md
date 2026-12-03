# 评级口径（A / B / C / D）

> 本口径服务于 `inventory/INDEX.md` 与 `oss/cards/`。判据必须可复算：每条评级要给得出命令或文件证据。

| 级别 | 定义 | 判据（全中） | 动作 |
|---|---|---|---|
| **A** | 可直接收编的依赖 | ① 许可证白名单（见 `../licenses/LICENSE-POLICY.md`）② 全部自带测试在本机跑通、退出码 0 ③ 运行时依赖为 0 或可锁 ④ 无已记录的未修高危缺口 ⑤ 上游可锁定（tag/commit） | 可进产物，附 LICENSE |
| **B** | 可直接用，带已知边界 | ①–③⑤ 同 A ④ 有已记录未修的高危缺口或需要本地补丁 | 可用；卡片必须列风险与触发条件 |
| **C** | 只读参考 | 许可证灰区（LGPL/EPL），或测试跑不通，或核心能力不可独立验证 | 只读代码，不进依赖 |
| **D** | 不收 | 无 LICENSE / All rights reserved / GPL·AGPL 进入交付链 / 无法构建 | 不引入 |

## 可复算检查

```bash
# 许可证
head -3 <repo>/LICENSE
# 测试
cd <repo> && npm test; echo exit=$?
# 依赖
node -e "const p=require('./package.json');console.log(Object.keys(p.dependencies||{}).length)"
# 规模与指纹
wc -l *.js && git rev-parse HEAD
```

## 反证条件

- 判 A 的前提「无未修高危」被推翻 → 降 B；例：guard 只做字符串前缀比对，symlink 可穿透（agent-event-hooks THREAT-MODEL §11.7）。
- 判 B 的前提「测试全过」被推翻（换 Node 版本或宿主后失败）→ 降 C。
