// promptkit/util.mjs — 公共件：读文件、目录、参数、睡眠
import fs from "node:fs";
import path from "node:path";

export function readJsonl(p) {
  const raw = fs.readFileSync(p, "utf8");
  return raw.split("\n").map(s => s.trim()).filter(Boolean).map((line, i) => {
    try { return JSON.parse(line); }
    catch (e) { throw new Error("probe 行 " + (i + 1) + " 不是合法 JSON: " + e.message); }
  });
}

export function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); return p; }

export function writeJsonl(p, rows) {
  fs.writeFileSync(p, rows.map(r => JSON.stringify(r)).join("\n") + "\n", "utf8");
  return p;
}

export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

export function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) { out[key] = true; }
    else { out[key] = next; i++; }
  }
  return out;
}

export function tsStamp(d) {
  const p = n => String(n).padStart(2, "0");
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

export function repoRoot(fromFileUrl) {
  return path.resolve(path.dirname(new URL(fromFileUrl).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
}
