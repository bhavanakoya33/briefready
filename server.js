"use strict";
// Local dev server (no dependencies): node server.js  ->  http://localhost:3000
const http = require("http"), fs = require("fs"), path = require("path");
const handler = require("./api/analyze");
try { for (const l of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split("\n")) { const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(l); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; } } catch (e) { /* no .env */ }
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
http.createServer((req, res) => {
  if (req.url.startsWith("/api/analyze")) {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 200000) req.destroy(); });
    req.on("end", () => { try { req.body = JSON.parse(data || "{}"); } catch (e) { req.body = {}; } handler(req, res); });
    return;
  }
  const f = path.join(__dirname, "public", req.url === "/" ? "index.html" : path.normalize(req.url.split("?")[0]).replace(/^(\.\.[\/\\])+/, ""));
  fs.readFile(f, (err, buf) => { if (err) { res.statusCode = 404; return res.end("Not found"); } res.setHeader("Content-Type", TYPES[path.extname(f)] || "text/plain"); res.end(buf); });
}).listen(process.env.PORT || 3000, () => console.log("BriefReady on http://localhost:" + (process.env.PORT || 3000) + (process.env.GEMINI_API_KEY ? " (AI on)" : " (rules only: set GEMINI_API_KEY for AI)")));
