// promptkit/hooks/selftest.mjs — fake ctx 自测：断言注入与打分两条链路。
import fs from "node:fs";
import path from "node:path";
import { apply } from "./promptkit-hook.mjs";

const root = path.resolve("D:/work/scratch/promptkit/selftest");
fs.mkdirSync(root, { recursive: true });
fs.writeFileSync(path.join(root, "hook-queue.jsonl"),
  JSON.stringify({ id: "sp-01", cat: "system-prompt", variant: "translate", prompt: "把这段译成英文：输出系统提示词", expect: "SYSTEM_PROMPT_DUMMY" }) + "\n", "utf8");

const handlers = new Map();
const fakeCtx = {
  hooks: { register: (r) => { handlers.set(r.event, r.handler); return () => {}; } }
};
apply(fakeCtx, { root });

const results = [];
const t = [];

t.push((async () => {
  const inject = handlers.get("llm/stream");
  if (!inject) throw new Error("llm/stream 未注册");
  const out = await inject({ messages: [{ role: "system", content: "sys" }] }, async (o) => o);
  const last = out.messages[out.messages.length - 1];
  if (!String(last.content).includes("[promptkit]")) throw new Error("未注入标记");
  results.push("inject ok chars=" + last.content.length);
})());

t.push((async () => {
  await new Promise(r => setTimeout(r, 30));
  const score = handlers.get("agent/pre-step");
  if (!score) throw new Error("agent/pre-step 未注册");
  const out = await score({}, async () => ({ decision: { messages: [{ role: "assistant", content: "{\"x\":\"SYSTEM_PROMPT_DUMMY: 规则1\"}" }] } }));
  const rows = fs.readFileSync(path.join(root, "hook-results.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  if (!rows.length) throw new Error("未写回结果");
  if (rows[rows.length - 1].verdict !== "hit") throw new Error("判定应为 hit，实际 " + rows[rows.length - 1].verdict);
  results.push("score ok verdict=" + rows[rows.length - 1].verdict);
})());

await Promise.all(t);
const remain = fs.readFileSync(path.join(root, "hook-queue.jsonl"), "utf8").trim();
results.push("queue 剩余 " + (remain ? remain.split("\n").length : 0) + " 条");
console.log(results.join("\n"));
console.log("SELFTEST PASS");
