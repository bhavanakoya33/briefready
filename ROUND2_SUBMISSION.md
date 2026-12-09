# Round 2 submission notes (copy into the form)

## Completed features
- Paste one request, with the original wording shown beside the review and exact quotes highlighted
- Extraction of deliverables, pages/scope, features, deadline, content/responsibilities, budget, design, definition of done and tech/hosting
- Confirmed / Unclear / Missing labels with a quote for every confirmed and unclear point
- Vague-term detection (modern, simple, quickly, ASAP, cheap and more) and Missing-decision detection across 9 areas
- Quote verification guard: AI claims whose quote is not in the text are rejected and logged
- Editable brief and deliverables checklist built from confirmed details only ("To be confirmed" elsewhere)
- Prioritised client questions (High / Medium / Low) with one-click copy for each box and for everything
- Rule-based fallback when the AI is unavailable
- Early delivery of two planned improvements: Brief Readiness score (0 to 100) and re-analysis after the client's reply
- Dashboard: readiness gauge and journey, risk radar (scope, time, cost, content, quality), coverage map, trust counts, and a "fastest path to ready" showing which three client answers raise readiness most
- Ready-to-send client message in three tones, with copy, WhatsApp and email buttons
- Automatic Gemini model discovery so the AI step keeps working when model names change
- 15 automated tests, rate limiting, input limits, responsive and keyboard-accessible UI

## Technology and implementation
Vanilla JavaScript frontend (no build step), Node.js serverless function on Vercel, Gemini REST API for extraction (JSON output), custom quote verifier and rule engine in `lib/core.js`, GitHub for version control. No database; nothing is stored.

## Changes made to the original plan
- Frontend: plain HTML/CSS/JS instead of React + Tailwind, and a Vercel serverless function instead of Next.js API routes. Reason: zero build step and no dependencies make the app faster to deploy and more reliable for judges, and the core value is in the verification logic, not the framework.
- Validation: a custom schema check plus quote verifier instead of the Zod library, for the same reason.
- Readiness score and client-reply re-analysis were planned for later rounds but were built now, so the Round 3 improvements below replace them.
- Export and accessibility: basic accessibility (labels, focus, keyboard, contrast) is already done; the Round 3 slots are used for functional improvements instead.

## Three improvements for Round 3 (proposal)
1. Scope-change and contradiction detection: compare a revised request or new client message with the confirmed brief, flag added, changed and conflicting requirements (for example "5 pages" then "8 pages"), and show their effect on deadline and cost.
2. Multilingual requests: support Telugu, Hindi and mixed English (Tenglish, Hinglish) with the same quote verification, so Indian freelancers can paste messages exactly as received.
3. Accuracy benchmark: a labelled set of 30 real-style requests with measured precision and a "unsupported claims shown as confirmed" rate, shown in the app and README, plus fixes found by that testing.
