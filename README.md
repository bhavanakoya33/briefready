# BriefReady

Paste a vague client request and get an honest draft brief: what is **Confirmed**, what is **Unclear**, and what is **Missing**, with the client's exact words quoted, an editable brief, a deliverables checklist and prioritised questions to send back.

Team: **Lone Byte** (solo) · Event: CodeAstra India 2026, Round 2 (The Build)

## What works end to end
1. Paste one request (or load an example).
2. The request is analysed: an AI model proposes points with exact quotes, rule-based checks run alongside.
3. Every point is labelled Confirmed / Unclear / Missing and tied to a highlighted quote in the original text.
4. Vague terms (modern, quickly, simple, ASAP, cheap...) are flagged; unresolved decisions are listed as Missing.
5. An editable brief, deliverables checklist and ranked client questions are generated. Brief and checklist use **confirmed details only**; gaps say "To be confirmed".
6. Edit any box, copy one box or everything.
7. Paste the client's reply and re-analyse: gaps resolve, and the Brief Readiness score updates.

### Dashboard
- **Brief readiness** gauge with a readiness journey across re-analyses.
- **Risk radar** for Scope, Time, Cost, Content and Quality.
- **Trust check**: AI proposed / verified / rejected counts, and unsupported claims in the brief (always 0).
- **Fastest path to ready**: the three client answers that raise readiness the most, with projected scores.
- **Coverage map**: nine areas as clickable tiles that filter the review list.
- **Ready-to-send client message** (friendly, formal or short) with copy, WhatsApp and email buttons.

## How it avoids inventing facts
- The AI is told to return only items with a verbatim quote, and to treat the request as data, not instructions.
- `lib/core.js` then checks every quote against the original text (case, spacing and curly-quote tolerant). Items whose quote is not found are **rejected** and shown in the Verification log.
- A "confirmed" item whose quote is only vague words is downgraded to Unclear. A statement containing a number that is not in its quote is rejected.
- If the AI is unavailable or no key is set, the rule-based engine still produces a complete review.

## Project layout
```
public/        index.html, styles.css, app.js   (no framework, no build step)
api/analyze.js Vercel serverless function (POST /api/analyze)
lib/core.js    analysis engine: rules, quote verifier, merge, readiness, questions, brief
lib/llm.js     Gemini REST caller (finds a working model automatically, timeout)
tests/run.js   15 tests: node tests/run.js
server.js      dependency-free local dev server
```

## Run locally
Requires Node 18+. No `npm install` is needed.
```
cp .env.example .env        # then put your Gemini key in .env
node server.js              # http://localhost:3000
node tests/run.js           # run the tests
```
Without a key the app still works in rule-based mode.

## Deploy (GitHub + Vercel)
1. Create a Gemini API key in Google AI Studio.
2. Push this folder to a **public** GitHub repository.
3. In Vercel choose "Add New Project", import the repo, keep Framework Preset = **Other**, leave Build Command empty.
4. In Project Settings > Environment Variables add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, a comma-separated list such as `gemini-3.8-flash,gemini-3.7-flash`; check ai.google.dev for current model names). Redeploy.
5. Open the deployed link in an incognito window and test with the example buttons.

## Privacy and security
- Requests are not stored or logged by the app. Text is sent to the Gemini API only when a key is configured.
- The API key stays on the server (environment variable). Input is limited to 6000 characters, and requests are rate limited per IP (best effort).

## Known limitations
- Rule-based checks are English-focused. Extraction quality for very long or messy requests depends on the AI model.
- Rate limiting is in-memory, so it resets between serverless instances.
- Dates and relative times are not resolved against a calendar.

## AI and tooling disclosure
- The code in this repository was written with AI assistance (Claude by Anthropic) and reviewed and tested by the team member.
- Runtime AI: Google Gemini API, used only for extracting candidate points from the pasted text.
- No templates, datasets or external libraries are used (Node standard library only).
