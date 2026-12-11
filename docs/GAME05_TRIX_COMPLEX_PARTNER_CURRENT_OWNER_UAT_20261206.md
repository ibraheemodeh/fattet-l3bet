# Game05 — تركس كمبلكس شراكة: فحص النسخة الحالية بانتظار اعتماد المالك

**Date:** 2026-12-06  
**State:** TECHNICALLY_VERIFIED_WEB_OFFLINE / OWNER_UX_SIGNOFF_PENDING  
**Owner-approved count:** 4/50, unchanged.  
**Next game:** Game05 only. Do not advance to Game06 until explicit owner UX acceptance.

## Scope
Four local participants (one human versus three Bots), two teams with players in opposite seats (0+2 and 1+3), one 52-card deck with 13 cards per player; four kingdoms with two contracts, Complex and Trix, each. No internet multiplayer, public matchmaking, native Windows, app-store submission, or general launch included.

## Rules source
Jawaker official [Trix Complex rules](https://blog.jawaker.com/trix-complex-rules/): same core play as solo Complex, but victory determined by summed points of partners. Complex penalties: K♥ −75, each queen −25, each diamond −10, each trick −15. Trix placement begins from Jack and ends with points +200/+150/+100/+50 according to finishing position. Bonus transfers for publicly doubled K♥ and Queens are retained. The existing owner's closed-doubling privacy stage is tested without making unsupported 100%-parity claims for the current Jawaker app.

## Current verified evidence
- [PR #137](https://github.com/ibraheemodeh/fattet-l3bet/pull/137) merged into Web development at `cfb634ccd7cf7498895458f010b26ea3f438d9ca`; source `c4ee01c9c1470356b07859b22adbffcccede2953`. `main` untouched.
- [Game05 current-source rules / browsers](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47701051016): PASS 3/3 jobs — 500 complete independent partner matches, 4 complete matches per browser, 13 responsive widths, real save/reload, secret nonzero K♥ doubling, 13 independently scored tricks and team deltas; additionally checks four accurate public hand counts and three private anonymous opponent card fans on all widths.
- [All card-table Chromium privacy regression](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47701050935): PASS.
- [General Node 4 shards and dependency audit](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47701051028): PASS.
- All executable source under `src/**` and `scripts/bundle.cjs` remains unchanged relative to tested Pages preview source `9551cb923f36c18923d2a3435e2401aa5a595a41`; the later changes are tests, QA, workflow and documentation only.
- [Existing approved Web trial](https://ibraheemodeh.github.io/fattet-l3bet/preview/all-card-tables-approved-20261206.html?play=trix-complex-partner) is published on the `gh-pages` branch. The browser/CDN public URL may need owner-side verification.

## Owner-specific UAT: still open
Owner should open Game05 against Bots, try both table themes and both a phone-sized and a desktop viewport, verify team identities (partner opposite), per-seat hand counts, only publicly revealed doubled cards at their owner's seat, correct trick/sequence moves, and the match-end team result.

**Do not set `humanUXSignoff=true` for Game05 before the owner explicitly approves.** The 50-game tracker stays at 4 owner approvals. Track final decision in [issue #138](https://github.com/ibraheemodeh/fattet-l3bet/issues/138).
