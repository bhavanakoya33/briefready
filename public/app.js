"use strict";
(function () {
  const $ = (id) => document.getElementById(id);
  const EXAMPLES = [
    "Build a modern website quickly. We sell handmade candles and need it before Diwali.",
    "Hi, I run a small bakery in Guntur. I need a simple website with online ordering and payments. Around 5 pages (home, menu, about, contact, order). I will send the photos and menu text. Budget is ₹25,000. Need it live by 20 January. Should look clean and professional, something like Zomato's menu pages. Hosting on Hostinger if possible.",
    "Need an app for my gym. ASAP. Members should be able to book classes and pay. Make it user-friendly. Cheap if possible.",
  ];
  const state = { last: null, history: [], filter: "all", cat: null, tone: "friendly", edited: false };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const COL = { Low: "#17805a", Medium: "#e0a100", High: "#c73e36" };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  $("request").addEventListener("input", () => { $("count").textContent = $("request").value.length + " / 6000"; });
  document.querySelectorAll(".ex").forEach((b) => b.addEventListener("click", () => { $("request").value = EXAMPLES[+b.dataset.ex]; $("request").dispatchEvent(new Event("input")); $("request").focus(); }));
  ["brief", "checklist", "questions"].forEach((id) => $(id).addEventListener("input", () => { state.edited = true; }));
  const setStatus = (m, err) => { $("status").textContent = m || ""; $("status").className = "status" + (err ? " err" : ""); };

  async function run(withReply) {
    const request = $("request").value.trim();
    if (request.length < 10) { setStatus("Please paste a project request first (at least a sentence).", true); $("request").focus(); return; }
    if (state.edited && !window.confirm("Re-analysing will replace the edits you made in the draft boxes. Continue?")) return;
    const btns = [$("analyse"), $("reanalyse")]; btns.forEach((b) => (b.disabled = true));
    setStatus(withReply ? "Re-analysing with the client's reply…" : "Analysing… this takes a few seconds.");
    try {
      const r = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ request, reply: withReply ? $("reply").value.trim() : "" }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "The server returned an error (" + r.status + ").");
      if (!withReply) { state.history = []; $("reply").value = ""; }
      state.history.push(data.readiness);
      state.last = data; state.edited = false; state.cat = null; state.filter = "all";
      document.querySelectorAll(".tab[data-f]").forEach((x) => x.classList.toggle("on", x.dataset.f === "all"));
      render(data); setStatus("");
      $("results").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) { setStatus(e.message || "Could not reach the server. Check your connection and try again.", true); }
    finally { btns.forEach((b) => (b.disabled = false)); }
  }
  $("analyse").addEventListener("click", () => run(false));
  $("reanalyse").addEventListener("click", () => { if (!$("reply").value.trim()) { setStatus("Paste the client's reply first.", true); $("reply").focus(); return; } run(true); });

  function markup(text, items, part) {
    const spans = items.filter((i) => i.part === part && i.start != null).map((i) => ({ s: i.start, e: i.end, id: i.id, st: i.status })).sort((a, b) => a.s - b.s || (a.e - a.s) - (b.e - b.s));
    let out = "", pos = 0;
    for (const sp of spans) { if (sp.s < pos) continue; out += esc(text.slice(pos, sp.s)) + '<mark class="m-' + sp.st + '" data-id="' + sp.id + '" tabindex="0">' + esc(text.slice(sp.s, sp.e)) + "</mark>"; pos = sp.e; }
    return out + esc(text.slice(pos));
  }

  function countUp(el, to) {
    const t0 = performance.now();
    (function tick(t) { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); })(t0);
  }

  function radar(risk) {
    const cx = 130, cy = 118, R = 80, n = risk.length;
    const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + (R * v / 100) * Math.cos(a), cy + (R * v / 100) * Math.sin(a)]; };
    const poly = (v) => risk.map((r, i) => pt(i, v == null ? r.value : v).map((x) => x.toFixed(1)).join(",")).join(" ");
    let s = '<svg viewBox="0 0 260 240" role="img" aria-label="Risk radar: ' + risk.map((r) => r.name + " " + r.level).join(", ") + '">';
    [25, 50, 75, 100].forEach((v) => (s += '<polygon points="' + poly(v) + '" fill="none" stroke="#dfe5ee"/>'));
    risk.forEach((r, i) => { const p = pt(i, 100); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#dfe5ee"/>'; });
    s += '<polygon points="' + poly() + '" fill="rgba(199,62,54,.16)" stroke="#c73e36" stroke-width="2"/>';
    risk.forEach((r, i) => {
      const p = pt(i, r.value), l = pt(i, 128);
      s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5" fill="' + COL[r.level] + '" stroke="#fff" stroke-width="1.5"/>';
      s += '<text x="' + l[0].toFixed(1) + '" y="' + (l[1] + 4).toFixed(1) + '" text-anchor="middle">' + r.name + "</text>";
    });
    return s + "</svg>";
  }

  function journey(h) {
    if (h.length < 2) return "Re-analyse with the client's reply to track progress here.";
    const W = 220, H = 56, pad = 10, xs = (i) => pad + (i * (W - 2 * pad)) / (h.length - 1), ys = (v) => H - pad - ((H - 2 * pad) * v) / 100;
    const pts = h.map((v, i) => xs(i).toFixed(1) + "," + ys(v).toFixed(1)).join(" ");
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Readiness journey: ' + h.join(" to ") + '"><polyline points="' + pts + '" fill="none" stroke="#5b5bf0" stroke-width="2.5"/>' +
      h.map((v, i) => '<circle cx="' + xs(i).toFixed(1) + '" cy="' + ys(v).toFixed(1) + '" r="4" fill="#5b5bf0"/>').join("") + "</svg>Readiness journey: " + h.join(" → ");
  }

  function render(d) {
    $("results").hidden = false;
    $("ring").style.setProperty("--p", d.readiness);
    $("ring").setAttribute("aria-label", "Readiness score " + d.readiness + " out of 100");
    countUp($("scoreNum"), d.readiness);
    $("scoreLabel").textContent = d.readiness >= 70 ? "Ready to start" : d.readiness >= 40 ? "Getting there" : "Not ready yet";
    const prev = state.history.length > 1 ? state.history[state.history.length - 2] : null, dl = $("scoreDelta");
    if (prev != null) { const diff = d.readiness - prev; dl.textContent = (diff >= 0 ? "▲ " : "▼ ") + Math.abs(diff) + " points (" + prev + " → " + d.readiness + ")"; dl.style.color = diff >= 0 ? "#0b6b4a" : "#a3261f"; } else dl.textContent = "";
    $("journey").innerHTML = journey(state.history);
    $("radar").innerHTML = radar(d.risk);
    $("riskList").innerHTML = d.risk.map((r) => '<li><span class="dot" style="background:' + COL[r.level] + '"></span>' + r.name + ": " + r.level + " (" + r.value + "%)</li>").join("");
    $("counts").innerHTML = ["confirmed", "unclear", "missing"].map((k) => '<span class="chip ' + k + '">' + d.counts[k] + " " + cap(k) + "</span>").join("");
    const v = d.verification, ai = d.engine === "ai+rules";
    $("stats").innerHTML = [[ai ? v.aiProposed : "–", "AI proposed"], [ai ? v.aiVerified : "–", "Verified"], [ai ? v.aiRejected : "–", "Rejected"]].map((x) => '<div class="stat"><b>' + x[0] + "</b><span>" + x[1] + "</span></div>").join("");
    $("trust").innerHTML = ai ? "Every AI point needs a quote that exists in the text. <strong>Unsupported claims in the brief: 0.</strong>" : "Rule-based review: every point is tied to an exact quote. <strong>Unsupported claims in the brief: 0.</strong>";
    const w = $("warn"); w.hidden = !d.warnings.length; w.textContent = d.warnings.join(" ");
    $("pathNote").textContent = d.path.length ? "Get these answers from the client to move from " + d.readiness + "% to " + d.path[d.path.length - 1].after + "%." : "Every key area is confirmed. You are ready to start.";
    $("path").innerHTML = d.path.map((p) => '<div class="step"><span class="n">' + p.n + '</span><span class="cat">' + esc(p.category) + "</span><p>" + esc(p.question) + '</p><div class="bar"><i style="width:' + p.after + '%"></i></div><div class="gain">+' + p.gain + " points → " + p.after + "% ready</div></div>").join("");
    $("orig").innerHTML = markup(d.texts.request, d.items, "request");
    $("replyShown").hidden = !d.texts.reply; if (d.texts.reply) $("replyOrig").innerHTML = markup(d.texts.reply, d.items, "reply");
    $("cov").innerHTML = d.coverage.map((c) => '<button class="tile ' + c.status + '" data-cat="' + c.id + '" type="button"><b>' + esc(c.name) + "</b><span>" + cap(c.status) + "</span></button>").join("");
    renderItems();
    $("brief").value = d.brief; $("checklist").value = d.checklist; $("questions").value = d.questionsText;
    setTone(state.tone);
    $("logCard").hidden = !v.aiRejected;
    $("log").innerHTML = v.rejected.map((r) => "<li><strong>" + esc(r.reason) + ".</strong> Claimed: “" + esc(r.statement) + "” with quote “" + esc(r.quote) + "”</li>").join("");
  }

  function renderItems() {
    const d = state.last; if (!d) return;
    const list = d.items.filter((i) => (state.filter === "all" || i.status === state.filter) && (!state.cat || i.category === state.cat));
    document.querySelectorAll(".tile").forEach((t) => t.classList.toggle("on", t.dataset.cat === state.cat));
    const cn = state.cat ? (d.coverage.find((c) => c.id === state.cat) || {}).name : "";
    $("catNote").textContent = cn ? "Area: " + cn + " (click the tile again to clear)" : "";
    $("items").innerHTML = list.length ? list.map((i) =>
      '<li class="item" data-id="' + i.id + '" tabindex="0"><span class="chip ' + i.status + '">' + cap(i.status) + "</span><div>" +
      '<div class="cat">' + esc(i.categoryName) + '</div><div class="st">' + esc(i.statement) + "</div>" +
      (i.quote ? '<div class="q">“' + esc(i.quote) + "”</div>" : '<div class="q">No mention in the request</div>') +
      '<div class="tagline">' + (i.part === "reply" ? "From client reply" : i.origin === "ai" ? "Found by AI, quote verified" : i.origin === "rules" ? "Found by rule check" : "Gap check") + (i.downgraded ? " · downgraded to Unclear (no exact date or vague wording)" : "") + "</div></div></li>").join("")
      : '<li class="muted">Nothing in this group.</li>';
  }
  document.querySelectorAll(".tab[data-f]").forEach((t) => t.addEventListener("click", () => { state.filter = t.dataset.f; document.querySelectorAll(".tab[data-f]").forEach((x) => x.classList.toggle("on", x === t)); renderItems(); }));
  $("cov").addEventListener("click", (e) => { const t = e.target.closest(".tile"); if (!t) return; state.cat = state.cat === t.dataset.cat ? null : t.dataset.cat; renderItems(); });

  function setTone(tone) {
    state.tone = tone;
    document.querySelectorAll(".tab[data-tone]").forEach((x) => x.classList.toggle("on", x.dataset.tone === tone));
    const m = state.last ? state.last.messages[tone] : ""; $("msg").value = m; syncMsg();
  }
  function syncMsg() { const m = $("msg").value; $("wa").href = "https://wa.me/?text=" + encodeURIComponent(m); $("mail").href = "mailto:?subject=" + encodeURIComponent("A few questions about your project") + "&body=" + encodeURIComponent(m); }
  document.querySelectorAll(".tab[data-tone]").forEach((t) => t.addEventListener("click", () => setTone(t.dataset.tone)));
  $("msg").addEventListener("input", syncMsg);

  const pulse = (el) => { if (!el) return; el.classList.add("pulse"); setTimeout(() => el.classList.remove("pulse"), 1600); };
  function jump(id, from) {
    if (from === "item") { const m = document.querySelector('mark[data-id="' + id + '"]'); if (m) { m.scrollIntoView({ behavior: "smooth", block: "center" }); pulse(m); } }
    else { let e = document.querySelector('.item[data-id="' + id + '"]'); if (!e) { state.filter = "all"; state.cat = null; renderItems(); e = document.querySelector('.item[data-id="' + id + '"]'); } if (e) { e.scrollIntoView({ behavior: "smooth", block: "nearest" }); pulse(e); } }
  }
  document.addEventListener("click", (e) => { const it = e.target.closest(".item"); if (it) return jump(it.dataset.id, "item"); const m = e.target.closest("mark"); if (m) jump(m.dataset.id, "mark"); });
  document.addEventListener("keydown", (e) => { if (e.key !== "Enter") return; const t = e.target; if (t.classList && (t.classList.contains("item") || t.tagName === "MARK")) t.click(); });

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch (e) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    $("copied").textContent = "Copied to clipboard"; setTimeout(() => ($("copied").textContent = ""), 2000);
  }
  document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", () => copy($(b.dataset.copy).value)));
  $("copyAll").addEventListener("click", () => copy([$("brief").value, $("checklist").value, $("questions").value].join("\n\n")));
  $("copyMsg").addEventListener("click", () => copy($("msg").value));
})();
