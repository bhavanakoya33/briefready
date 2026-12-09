"use strict";
// Gemini REST caller. Finds a working model automatically (model names change often).
const BASE = "https://generativelanguage.googleapis.com/v1beta";
const FALLBACKS = ["gemini-2.5-flash", "gemini-3.7-flash", "gemini-3.8-flash"];
let cache = { at: 0, list: [] };

async function discover(key, fetchFn) {
  if (Date.now() - cache.at < 600000 && cache.list.length) return cache.list;
  try {
    const r = await fetchFn(BASE + "/models?pageSize=200", { headers: { "x-goog-api-key": key } });
    if (!r.ok) return [];
    const data = await r.json();
    const list = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => String(m.name).replace(/^models\//, ""))
      .filter((n) => /^gemini-[\d.]+-flash/.test(n) && !/(image|tts|live|audio|embedding|robotics|computer|lite)/.test(n))
      .sort((a, b) => parseFloat(b.match(/gemini-([\d.]+)/)[1]) - parseFloat(a.match(/gemini-([\d.]+)/)[1]) || (/preview|exp/.test(a) ? 1 : 0) - (/preview|exp/.test(b) ? 1 : 0))
      .slice(0, 4);
    cache = { at: Date.now(), list };
    return list;
  } catch (e) { return []; }
}

function makeGeminiCaller(env, fetchFn) {
  const key = env.GEMINI_API_KEY;
  if (!key) return null;
  const f = fetchFn || fetch;
  const fixed = env.GEMINI_MODEL ? env.GEMINI_MODEL.split(",").map((s) => s.trim()).filter(Boolean) : null;

  async function tryModel(model, prompt) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await f(BASE + "/models/" + encodeURIComponent(model) + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.1, responseMimeType: "application/json" } }),
        signal: ctl.signal,
      });
      if (r.status === 429) throw Object.assign(new Error("AI rate limit reached"), { fatal: true });
      if (r.status === 401 || r.status === 403) throw Object.assign(new Error("The API key was rejected (HTTP " + r.status + ")"), { fatal: true });
      if (!r.ok) return { err: model + " returned HTTP " + r.status };
      const data = await r.json();
      const parts = (((data.candidates || [])[0] || {}).content || {}).parts;
      const text = Array.isArray(parts) ? parts.map((p) => p.text || "").join("") : "";
      return text ? { text } : { err: model + " returned no text" };
    } catch (e) {
      if (e.fatal) throw e;
      return { err: e.name === "AbortError" ? "AI request timed out" : e.message };
    } finally { clearTimeout(timer); }
  }

  return async function call(prompt) {
    const pending = fixed ? fixed.slice() : ["gemini-flash-latest"];
    const tried = new Set();
    let discovered = false, lastErr = "no model worked";
    while (pending.length) {
      const model = pending.shift();
      if (tried.has(model)) continue;
      tried.add(model);
      const res = await tryModel(model, prompt);
      if (res.text) return res.text;
      lastErr = res.err;
      if (!pending.length && !fixed && !discovered) { discovered = true; pending.push(...(await discover(key, f)), ...FALLBACKS); }
    }
    throw new Error(lastErr);
  };
}
module.exports = { makeGeminiCaller };
