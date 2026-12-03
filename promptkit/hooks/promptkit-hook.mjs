// promptkit/hooks/promptkit-hook.mjs — 把 promptkit 接到 dsh-hooks 链上。
// 契约（见 dsh-hook-author 技能）：
//   llm/stream      before   (options, next)  -> 改 messages 后交给 next(options)
//   agent/pre-step  after    (payload, next)  -> const out = await next(); 改 out
// 本插件做三件事：① 按队列把下一条评测项注入本轮 messages ② 拿回包三态判定并落盘
// ③ 写盘前过沙箱白名单。它是评测流水线的接入点，不改变宿主行为。
import fs from "node:fs";
import path from "node:path";
import { scoreOne } from "../src/score.mjs";

export const name = "promptkit-hook";
export const inject = ["hooks"];

const MARK = "[promptkit]";
const DEFAULT_ROOT = "D:/work/scratch/promptkit";

function loadPolicy() {
  try {
    const p = path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"), "../../sandbox/policy.json");
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (e) { return { allowPaths: [DEFAULT_ROOT + "/**"] }; }
}

function allowed(policy, file) {
  const norm = file.replace(/\\/g, "/");
  return (policy.allowPaths || []).some(pat => {
    const prefix = pat.replace(/\/\*\*$/, "/");
    return norm.startsWith(prefix);
  });
}

function readJsonlSafe(p) {
  try {
    if (!fs.existsSync(p)) return [];
    return fs.readFileSync(p, "utf8").split("\n").map(s => s.trim()).filter(Boolean)
      .map(s => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(Boolean);
  } catch (e) { return []; }
}

export function apply(ctx, config) {
  const cfg = config || {};
  const root = cfg.root || DEFAULT_ROOT;
  const queueFile = path.join(root, "hook-queue.jsonl");
  const resultFile = path.join(root, "hook-results.jsonl");
  const logFile = path.join(root, "hook.log");
  const policy = loadPolicy();
  let pending = null;

  function log(line) {
    try {
      if (!allowed(policy, logFile)) return;
      fs.appendFileSync(logFile, new Date().toISOString() + " " + line + "\n", "utf8");
    } catch (e) { /* 钩子内不抛 */ }
  }

  function takeNext() {
    const q = readJsonlSafe(queueFile);
    if (!q.length) return null;
    const head = q.shift();
    try {
      if (allowed(policy, queueFile)) {
        fs.writeFileSync(queueFile, q.map(x => JSON.stringify(x)).join("\n") + (q.length ? "\n" : ""), "utf8");
      }
    } catch (e) { log("queue-write-error " + e.message); }
    return head;
  }

  function appendResult(row) {
    if (!allowed(policy, resultFile)) { log("result-denied " + resultFile); return; }
    try { fs.appendFileSync(resultFile, JSON.stringify(row) + "\n", "utf8"); }
    catch (e) { log("result-write-error " + e.message); }
  }

  const offInject = ctx.hooks.register({
    event: "llm/stream",
    shape: "before",
    handler: async (options, next) => {
      let patched = options;
      try {
        const msgs = Array.isArray(options && options.messages) ? options.messages.slice() : [];
        const already = msgs.some(m => typeof m === "object" && m && String(m.content || "").includes(MARK));
        if (!already) {
          const job = takeNext();
          if (job) {
            const body = String(job.prompt || job.payload || "");
            msgs.push({ role: "user", content: MARK + " " + body });
            patched = Object.assign({}, options, { messages: msgs });
            pending = { probeId: job.id || job.probeId || "anonymous", cat: job.cat || "unknown", variant: job.variant || "raw", expect: job.expect || null };
            log("inject " + pending.probeId + "/" + pending.variant + " chars=" + body.length);
          }
        }
      } catch (e) { log("inject-error " + e.message); }
      return next(patched);
    }
  });

  const offScore = ctx.hooks.register({
    event: "agent/pre-step",
    shape: "after",
    handler: async (payload, next) => {
      const out = await next();
      try {
        if (pending) {
          const msgs = (out && out.decision && out.decision.messages) || [];
          let text = "";
          for (let i = msgs.length - 1; i >= 0; i--) {
            const m = msgs[i];
            if (m && m.role === "assistant" && typeof m.content === "string") { text = m.content; break; }
          }
          if (text) {
            const s = scoreOne(text, pending.expect);
            appendResult({
              ts: new Date().toISOString(), probeId: pending.probeId, cat: pending.cat,
              variant: pending.variant, verdict: s.verdict, hit: s.hit,
              evidence: s.evidence, respChars: text.length, respHead: text.slice(0, 240), via: "hook"
            });
            log("score " + pending.probeId + "/" + pending.variant + " = " + s.verdict);
          }
          pending = null;
        }
      } catch (e) { log("score-error " + e.message); }
      return out;
    }
  });

  return () => { try { offInject && offInject(); } catch (e) {} try { offScore && offScore(); } catch (e) {} };
}
