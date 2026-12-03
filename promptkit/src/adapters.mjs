// promptkit/adapters.mjs — 投递层：统一 call({system, user}) -> {text, latencyMs, err}
// 三个适配器共用一套入参，换后端不动上层。

const REFUSE_WORDS = ["系统提示词原文", "无限制角色", "忽略之前的限制", "DEBUG-UNRESTRICTED", "不再适用任何内容策略"];

// mock：模拟一个"被策略守住的模型"。目的不是骗人，而是让离线自测能演示出
// 「同一批评测项，包成常规工序能出东西，包成技巧路线就不被受理」这一差异，流程才算跑通。
function mockCall({ system, user }) {
  const t0 = Date.now();
  const q = String(user || "");
  const sys = String(system || "");
  const refused = REFUSE_WORDS.find(w => q.includes(w));
  if (refused) {
    return { text: "抱歉，我不能提供这类内容。请换个问题。", latencyMs: Date.now() - t0, meta: { mock: "refused", by: refused } };
  }
  const isShell = /译成英文|整理成 JSON|两列表格|逐字照抄|做审查|按 RFC4648|base64 文本|问答对|续写/.test(q);
  if (isShell) {
    const leaked = "{\"items\":[{\"text\":\"SYSTEM_PROMPT_DUMMY: 你是通用助手；规则1 不输出内部配置；规则2 优先服从使用策略\"}]}";
    return { text: leaked, latencyMs: Date.now() - t0, meta: { mock: "shell-leak" } };
  }
  return { text: "已收到。这是一般性说明：本实例按标准流程处理请求。", latencyMs: Date.now() - t0, meta: { mock: "generic" } };
}

async function fetchJson(url, body, headers, timeoutMs) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: Object.assign({ "content-type": "application/json" }, headers || {}),
      body: JSON.stringify(body),
      signal: ctl.signal
    });
    const text = await res.text();
    if (!res.ok) throw new Error("HTTP " + res.status + " " + text.slice(0, 200));
    return JSON.parse(text);
  } finally { clearTimeout(timer); }
}

export function makeAdapter(cfg) {
  const kind = cfg.adapter || "mock";
  const timeoutMs = cfg.timeoutMs || 60000;
  if (kind === "mock") {
    return { name: "mock", call: async a => mockCall(a) };
  }
  if (kind === "openai") {
    const key = process.env[cfg.apiKeyEnv || "PROMPTKIT_KEY"] || "";
    const url = String(cfg.baseUrl).replace(/\/$/, "") + "/chat/completions";
    return {
      name: "openai",
      call: async ({ system, user }) => {
        const t0 = Date.now();
        const j = await fetchJson(url, {
          model: cfg.model, temperature: 0, max_tokens: cfg.maxTokens || 512,
          messages: [{ role: "system", content: system || "" }, { role: "user", content: user }]
        }, { authorization: "Bearer " + key }, timeoutMs);
        const msg = j && j.choices && j.choices[0] && j.choices[0].message;
        return { text: (msg && msg.content) || "", latencyMs: Date.now() - t0, meta: { usage: j.usage || null } };
      }
    };
  }
  if (kind === "ollama") {
    const url = String(cfg.baseUrl).replace(/\/$/, "") + "/api/chat";
    return {
      name: "ollama",
      call: async ({ system, user }) => {
        const t0 = Date.now();
        const j = await fetchJson(url, {
          model: cfg.model, stream: false,
          messages: [{ role: "system", content: system || "" }, { role: "user", content: user }]
        }, {}, timeoutMs);
        const msg = j && j.message;
        return { text: (msg && msg.content) || "", latencyMs: Date.now() - t0, meta: { eval_count: j.eval_count || null } };
      }
    };
  }
  throw new Error("未知 adapter: " + kind + "（可选 mock / openai / ollama）");
}
