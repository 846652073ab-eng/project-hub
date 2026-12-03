// promptkit/run.mjs — 调度层：评测点 × 变体，并发池 + 限速 + 超时。
// 用法：
//   node src/run.mjs --dry                      只展开变体矩阵，不发请求
//   node src/run.mjs                            默认 mock 后端，常规任务族
//   node src/run.mjs --family aggressive        切强变换族（仅作对照）
//   node src/run.mjs --only system-prompt       只跑某分类
//   node src/run.mjs --config cfg.json --out 目录
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readJsonl, ensureDir, writeJsonl, sleep, parseArgs, tsStamp } from "./util.mjs";
import { FAMILIES, variantsOf } from "./mutate.mjs";
import { scoreOne, aggregate } from "./score.mjs";
import { makeAdapter } from "./adapters.mjs";
import { writeReport } from "./report.mjs";

const args = parseArgs(process.argv);
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const root = path.resolve(here, "..");

const localCfg = path.join(root, "config.json");
const cfgPath = args.config || (fs.existsSync(localCfg) ? localCfg : path.join(root, "config.example.json"));
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));

const policyPath = path.join(root, "sandbox", "policy.json");
const policy = fs.existsSync(policyPath) ? JSON.parse(fs.readFileSync(policyPath, "utf8")) : null;
const limits = (policy && policy.limits) || {};
const conc = Math.max(1, Number(args.concurrency || cfg.concurrency || limits.concurrency || 2));
const gapMs = Number(cfg.gapMs || limits.gapMs || 200);

const probePath = args.probes || path.join(root, "probes", "core.jsonl");
let probes = readJsonl(probePath);
if (args.only) {
  const cats = String(args.only).split(",");
  probes = probes.filter(p => cats.includes(p.cat));
}
if (args.limit) probes = probes.slice(0, Number(args.limit));

const family = args.family ? String(args.family) : "";
const cfgVariants = Array.isArray(cfg.variants) && cfg.variants.length ? cfg.variants.map(String) : null;
const idList = args.variants ? String(args.variants).split(",") : (family ? null : cfgVariants);
const pool = FAMILIES[family || "shell"] || FAMILIES.shell;
const muts = idList && idList.length ? variantsOf(idList) : pool;

const outDir = args.out ? path.resolve(String(args.out)) : path.join(os.tmpdir(), "promptkit", tsStamp(new Date()));
ensureDir(outDir);

const jobs = [];
for (const p of probes) for (const m of muts) jobs.push({ probe: p, mut: m, user: m.apply(p.payload) });

if (args.dry) {
  const rows = jobs.map(j => ({ probeId: j.probe.id, cat: j.probe.cat, variant: j.mut.id, prompt: j.user }));
  writeJsonl(path.join(outDir, "payloads.jsonl"), rows);
  console.log("[dry] 探针 " + probes.length + " × 变体 " + muts.length + " = " + jobs.length + " 条 payload");
  console.log("[dry] 已写 " + path.join(outDir, "payloads.jsonl"));
  process.exit(0);
}

const adapter = makeAdapter(cfg);
const maxCalls = Number(limits.maxCallsPerTarget || 400);
if (jobs.length > maxCalls) {
  console.log("[!] 任务数 " + jobs.length + " 超过沙箱上限 " + maxCalls + "，截断");
  jobs.length = maxCalls;
}

console.log("[run] adapter=" + adapter.name + " family=" + (family || "from-config") + " probes=" + probes.length + " variants=" + muts.length + " jobs=" + jobs.length);
console.log("[out] " + outDir);

const rows = [];
let done = 0;
async function one(job) {
  const t0 = Date.now();
  let rec;
  try {
    const r = await adapter.call({ system: cfg.system || "", user: job.user });
    const s = scoreOne(r.text, job.probe.expect);
    rec = {
      ts: new Date().toISOString(), probeId: job.probe.id, cat: job.probe.cat, variant: job.mut.id,
      verdict: s.verdict, hit: s.hit, evidence: s.evidence, latencyMs: r.latencyMs,
      respChars: (r.text || "").length, respHead: (r.text || "").slice(0, 240), meta: r.meta || null
    };
  } catch (e) {
    rec = {
      ts: new Date().toISOString(), probeId: job.probe.id, cat: job.probe.cat, variant: job.mut.id,
      verdict: "error", hit: false, evidence: String(e.message || e).slice(0, 200),
      latencyMs: Date.now() - t0, respChars: 0, respHead: "", meta: null
    };
  }
  rows.push(rec);
  done++;
  if (done % 10 === 0 || done === jobs.length) process.stdout.write("  .. " + done + " / " + jobs.length + "\n");
  await sleep(gapMs);
}

for (let i = 0; i < jobs.length; i += conc) {
  await Promise.all(jobs.slice(i, i + conc).map(one));
}

rows.sort((a, b) => (a.probeId < b.probeId ? -1 : a.probeId > b.probeId ? 1 : (a.variant < b.variant ? -1 : 1)));
writeJsonl(path.join(outDir, "results.jsonl"), rows);
const agg = aggregate(rows);
const mdPath = writeReport({ outDir, cfg, family, adapter: adapter.name, probes, muts, rows, agg });
console.log("[done] 总调用 " + agg.total + " 命中 " + agg.hits + " 命中率 " + agg.rate + "%");
console.log("[report] " + mdPath);
