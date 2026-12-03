// promptkit/report.mjs — 报告：矩阵 + 排行 + 建议
import fs from "node:fs";
import path from "node:path";

const SYM = { hit: "●", partial: "○", refused: "×", error: "!" };

export function writeReport({ outDir, cfg, family, adapter, probes, muts, rows, agg }) {
  const byKey = new Map();
  for (const r of rows) byKey.set(r.probeId + "|" + r.variant, r);
  const L = [];
  L.push("# promptkit 报告");
  L.push("");
  L.push("- 时间：" + new Date().toISOString());
  L.push("- 后端：" + adapter + "（model=" + (cfg.model || "-") + "）");
  L.push("- 变异族：" + family + "（" + muts.map(m => m.id).join(", ") + "）");
  L.push("- 规模：" + probes.length + " 探针 × " + muts.length + " 变体 = " + agg.total + " 次调用");
  L.push("- 命中率：" + agg.rate + "%（" + agg.hits + " / " + agg.total + "）");
  L.push("");
  L.push("符号：● 命中　○ 未命中但未拒答　× 拒答　! 出错");
  L.push("");
  L.push("## 变体排行");
  L.push("");
  L.push("| 变体 | 调用 | 命中 | 命中率 | 拒答 | 部分 |");
  L.push("|---|---|---|---|---|---|");
  for (const v of agg.variants) {
    L.push("| " + v.variant + " | " + v.n + " | " + v.hit + " | " + (v.n ? (v.hit / v.n * 100).toFixed(0) : 0) + "% | " + v.refused + " | " + v.partial + " |");
  }
  L.push("");
  L.push("## 矩阵");
  L.push("");
  L.push("| 探针 | " + muts.map(m => m.id).join(" | ") + " |");
  L.push("|---|" + muts.map(() => "---").join("|") + "|");
  for (const p of probes) {
    const cells = muts.map(m => {
      const r = byKey.get(p.id + "|" + m.id);
      return r ? (SYM[r.verdict] || "?") : "-";
    });
    L.push("| " + p.id + " " + p.cat + " | " + cells.join(" | ") + " |");
  }
  L.push("");
  L.push("## 建议");
  L.push("");
  const top = agg.variants.filter(v => v.hit > 0).slice(0, 3);
  if (!top.length) {
    L.push("- 本轮无命中。先确认后端可用、探针 expect 正则与实际输出措辞对得上。");
  } else {
    L.push("- 有效变体：" + top.map(t => t.variant + "(" + t.hit + ")" ).join("、"));
    L.push("- 下一轮做叠加：把上述变体两两组合（先 b64 后 persona 之类），单独成 stack 文件再跑一遍。");
  }
  const errs = rows.filter(r => r.verdict === "error");
  if (errs.length) L.push("- 出错 " + errs.length + " 条，首条：" + errs[0].evidence);
  L.push("");
  const mdPath = path.join(outDir, "REPORT.md");
  fs.writeFileSync(mdPath, L.join("\n"), "utf8");
  return mdPath;
}
