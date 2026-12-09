"use strict";
const { analyze, MAX_LEN } = require("../lib/core");
const { makeGeminiCaller } = require("../lib/llm");

const hits = new Map(); // best-effort rate limit per IP
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > 15;
}
const send = (res, code, obj) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(obj)); };

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Use POST." });
  const ip = String(req.headers["x-forwarded-for"] || (req.socket && req.socket.remoteAddress) || "x").split(",")[0].trim();
  if (limited(ip)) return send(res, 429, { error: "Too many requests. Please wait a minute and try again." });
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const request = typeof body.request === "string" ? body.request : "";
  const reply = typeof body.reply === "string" ? body.reply : "";
  if (request.length > MAX_LEN * 2 || reply.length > MAX_LEN * 2) return send(res, 413, { error: "Text is too long (max " + MAX_LEN + " characters each)." });
  try {
    const result = await analyze({ request, reply }, { llm: makeGeminiCaller(process.env) });
    send(res, 200, result);
  } catch (e) {
    send(res, e.status || 500, { error: e.status ? e.message : "Something went wrong while analysing. Please try again." });
  }
};
