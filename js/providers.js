/* ---------- LLM Providers: one registry, retries, timeouts ----------
   Engines: claude (host bridge), anthropic (direct API), copilot, gemini, openai (any OpenAI-compatible
   endpoint, including local Ollama / LM Studio). Keys live only in this browser's localStorage. */
let SAMPLE = null;                // Claude host bridge (set in main.js when available)

async function httpJson(url, init, opt) {
  const o = Object.assign({ retries: 2, timeout: 90000, label: "API" }, opt || {});
  let lastErr;
  for (let n = 0; n <= o.retries; n++) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), o.timeout);
    try {
      const res = await fetch(url, Object.assign({}, init, { signal: ctl.signal }));
      clearTimeout(to);
      if (res.ok) return await res.json();
      const body = await res.text().catch(() => "");
      lastErr = new Error(o.label + " " + res.status + (body ? ": " + body.slice(0, 220) : ""));
      lastErr.status = res.status;
      if (![408, 409, 425, 429, 500, 502, 503, 504, 529].includes(res.status) || n === o.retries) throw lastErr;
      const ra = +res.headers.get("retry-after");
      await new Promise(r => setTimeout(r, (ra > 0 && ra < 30 ? ra * 1000 : 1200 * Math.pow(2, n)) + Math.random() * 300));
    } catch (e) {
      clearTimeout(to);
      if (e === lastErr) throw e;
      lastErr = e && e.name === "AbortError" ? new Error(o.label + " timed out after " + Math.round(o.timeout / 1000) + "s") : e;
      if (n === o.retries) throw lastErr;
      await new Promise(r => setTimeout(r, 1000 * (n + 1)));
    }
  }
  throw lastErr;
}

function parseJsonLoose(txt) {
  const clean = String(txt || "").replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  const m = /\{[\s\S]*\}/.exec(clean);
  return JSON.parse(m ? m[0] : clean);
}

const SYS_TEXT = "You are a helpful specialist in a company agentic office.";
const SYS_JSON = "You respond with valid JSON only, no markdown fences.";

const PROVIDERS = {
  claude: {
    label: "Claude (host)", short: "Claude engine", color: "#4f46e5", host: true,
    help: "Available when the page runs inside a Claude host that exposes the sample bridge.",
    ready: () => !!SAMPLE,
    async ask(p, json) { return json ? SAMPLE.json(p, { cache: false }) : (await SAMPLE(p, { cache: false })).text; }
  },
  anthropic: {
    label: "Anthropic API", short: "Anthropic engine", color: "#c2410c",
    help: "Direct browser calls to the Messages API. Key stays in localStorage; use a key with a spend limit.",
    fields: [
      { id: "apiKey", label: "API key", type: "password", ph: "sk-ant-...", store: "ao_anthropic_key", def: "" },
      { id: "model", label: "Model", ph: "claude-sonnet-5-5", store: "ao_anthropic_model", def: "claude-sonnet-5-5", presets: ["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"] }
    ],
    ready: c => !!c.apiKey.trim(),
    async ask(p, json, c) {
      const d = await httpJson("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": c.apiKey.trim(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({ model: c.model.trim() || "claude-sonnet-5-5", max_tokens: 4096, temperature: 0.3, system: json ? SYS_JSON : SYS_TEXT, messages: [{ role: "user", content: p }] })
      }, { label: "Anthropic API" });
      return (d.content || []).map(x => x.text || "").join("");
    }
  },
  copilot: {
    label: "GitHub Copilot / Models", short: "GitHub Copilot engine", color: "#0ea5e9",
    help: "Fine-grained PAT with Copilot Requests or Models access.",
    fields: [
      { id: "token", label: "GitHub token", type: "password", ph: "github_pat_...", store: "ao_copilot_token", def: "" },
      { id: "endpoint", label: "Chat completions endpoint", ph: "https://api.githubcopilot.com/chat/completions", store: "ao_copilot_endpoint", def: "https://api.githubcopilot.com/chat/completions", presets: ["https://api.githubcopilot.com/chat/completions", "https://models.github.ai/inference/chat/completions"] },
      { id: "model", label: "Model", ph: "gpt-4o", store: "ao_copilot_model", def: "gpt-4o" }
    ],
    ready: c => !!c.token.trim(),
    async ask(p, json, c) {
      const d = await httpJson(c.endpoint.trim() || "https://api.githubcopilot.com/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + c.token.trim(), "Editor-Version": "AgenticOffice/2.0", "Copilot-Integration-Id": "agentic-office" },
        body: JSON.stringify({ model: c.model.trim() || "gpt-4o", temperature: 0.3, messages: [{ role: "system", content: json ? SYS_JSON : SYS_TEXT }, { role: "user", content: p }] })
      }, { label: "Copilot API" });
      return d?.choices?.[0]?.message?.content || "";
    }
  },
  gemini: {
    label: "Google Gemini", short: "Gemini engine", color: "#2563eb",
    help: "API key from Google AI Studio.",
    fields: [
      { id: "apiKey", label: "API key", type: "password", ph: "AIza...", store: "ao_gemini_key", def: "" },
      { id: "model", label: "Model", ph: "gemini-2.5-flash", store: "ao_gemini_model", def: "gemini-2.5-flash", presets: ["gemini-2.5-flash", "gemini-2.5-pro"] }
    ],
    ready: c => !!c.apiKey.trim(),
    async ask(p, json, c) {
      const model = c.model.trim() || "gemini-2.5-flash";
      const d = await httpJson("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": c.apiKey.trim() },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: json ? SYS_JSON : SYS_TEXT }] },
          contents: [{ role: "user", parts: [{ text: p }] }],
          generationConfig: json ? { temperature: 0.3, responseMimeType: "application/json" } : { temperature: 0.3 }
        })
      }, { label: "Gemini API" });
      return (d?.candidates?.[0]?.content?.parts || []).map(x => x.text || "").join("");
    }
  },
  openai: {
    label: "OpenAI-compatible / Local", short: "Local / OpenAI engine", color: "#059669",
    help: "Any /chat/completions server: OpenAI, Groq, OpenRouter, or local Ollama / LM Studio (key optional).",
    fields: [
      { id: "baseUrl", label: "Base URL", ph: "http://localhost:11434/v1", store: "ao_openai_base", def: "http://localhost:11434/v1", presets: ["http://localhost:11434/v1", "http://localhost:1234/v1", "https://api.openai.com/v1"] },
      { id: "apiKey", label: "API key (optional for local)", type: "password", ph: "sk-...", store: "ao_openai_key", def: "" },
      { id: "model", label: "Model", ph: "llama3.1", store: "ao_openai_model", def: "llama3.1" }
    ],
    ready: c => !!c.baseUrl.trim() && !!c.model.trim() && !!localStorage.getItem("ao_openai_on"),
    async ask(p, json, c) {
      const h = { "Content-Type": "application/json" };
      if (c.apiKey.trim()) h.Authorization = "Bearer " + c.apiKey.trim();
      const d = await httpJson(c.baseUrl.trim().replace(/\/+$/, "") + "/chat/completions", {
        method: "POST", headers: h,
        body: JSON.stringify({ model: c.model.trim(), temperature: 0.3, messages: [{ role: "system", content: json ? SYS_JSON : SYS_TEXT }, { role: "user", content: p }] })
      }, { label: "LLM endpoint", timeout: 180000 });
      return d?.choices?.[0]?.message?.content || "";
    }
  }
};

const PCFG = {};
Object.entries(PROVIDERS).forEach(([id, pv]) => {
  PCFG[id] = {};
  (pv.fields || []).forEach(f => { PCFG[id][f.id] = localStorage.getItem(f.store) || f.def; });
});
function savePCfg(id) { (PROVIDERS[id].fields || []).forEach(f => localStorage.setItem(f.store, PCFG[id][f.id] || "")); }
const provReady = id => { const pv = PROVIDERS[id]; return !!pv && (pv.host ? pv.ready() : pv.ready(PCFG[id])); };
const availableEngines = () => ["claude", "anthropic", "copilot", "gemini", "openai"].filter(provReady);

async function askProvider(id, prompt, asJson, override) {
  const pv = PROVIDERS[id];
  if (!pv) throw new Error("Unknown AI engine: " + id);
  const cfg = Object.assign({}, PCFG[id], override || {});
  if (!pv.host && !pv.ready(cfg)) throw new Error(pv.label + " is not configured");
  const out = await pv.ask(prompt, asJson, cfg);
  return asJson && typeof out === "string" ? parseJsonLoose(out) : out;
}
