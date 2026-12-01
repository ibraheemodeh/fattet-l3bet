# Game 47 — OONO Plus (أونو بلس) | FINAL_ACCEPTED_OFFLINE_WEB

**Verified source gameplay SHA:** `9823851dbe164c5c79250b9d556f06aaa4d3e30a`  
**Feature branch:** `feature/rules-audit-50-20261126`  
**Verification date:** 2026-12-01

**Scope:** Local standalone HTML with one human against bots in the current four-seat UI. Two-/three-player engine modes tested but no separate seat-count GUI acceptance. Not a public 2–4-human multiplayer certification.

## Official public Jawaker sources
- Arabic: https://blog.jawaker.com/oonoplus-rules/
- English: https://blog.jawaker.com/en/oonoplus-rules-en/

## Rule comparison and implemented scope
- Full 108-card original UNO-style deck, four colors, seven cards per seat, random dealer, non-wild first discard, clockwise movement and action-card reverse/skip behavior (including two-player exceptions).
- Match current color or top-card value; wild color picker; only the newly drawn card may be played in that turn; declare OONO before penultimate card or risk a +2 challenge.
- OONO Plus asymmetric stacked penalties: +2 over +2, +4 over +2 or +4, **never +2 over +4**. Full accumulated debt is drawn when player declines to stack, then turn advances. Specific public Arabic two-seat +2→+4 wording is interpreted as 8, distinct from ordinary 4-seat accumulation.
- Independently verified hand penalty scoring: card digits face value, colored action cards 20, wild/+4 cards 50, finished player's score 0. Result winner by empty hand.
- Browser covers default four-seat UI against bots. 2-/3-seat matches are verified at engine level only.

## Same source SHA CI evidence

| Check | Result | Workflow |
|---|---|---|
| Game47 independent rules | **PASS 10/10** tests: **500 complete bot matches** (166 at two seats, 167 at three, 167 at four); **29,456 actions**, 469 debt-stacking events, 7,447 draws, 827 JSON restores, 108-card physical conservation and independent legal-move/score checks | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591463291 |
| Chromium real browser | PASS: two complete 4-seat HTML matches; 13 screen sizes and two native localStorage restores per match; no runtime errors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591463291 |
| Microsoft Edge real browser | PASS: two complete 4-seat HTML matches; 13 screen sizes and two native localStorage restores per match; no runtime errors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591463291 |
| Full regression `npm test` | **PASS 1015/1015**; zero failures | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591469733 |
| `npm run build:web` and self-contained HTML preview | PASS, `npm test` also **1015/1015** in preview | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591463273 |
| Security audit | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591469733 |
| Chess independent oracle and real Chromium/Edge cross-regression | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591463303 |

All **11 non-Windows** check-runs on `9823851dbe164c5c79250b9d556f06aaa4d3e30a` succeeded. Windows job deliberately skipped.

Real UI image evidence:
- Chromium desktop/mobile: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591463291/artifacts/15459377547
- Microsoft Edge desktop/mobile: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46591463291/artifacts/15459412419

## Corrections made and verified
- OONO Plus 2-player +2 followed by +4 stack special case from the official Arabic rule source, without changing ordinary game35 OONO.
- UI test originally assumed all complete games require ten human actions; corrected to a variable-length full-game assertion and two early native localStorage resume operations. Actual short complete games no longer falsely fail.
- Screenshots from the successfully built HTML were inspected for desktop/mobile overlap; no known layout interception was found.

## Explicitly NOT accepted
- Four-human internet gameplay, 2-/3-seat GUI configuration, network matchmaking and live competitive ranking.
- Hosted HTTPS, remote state sync/reconnect, production security/load/abuse, physical-device sign-off, Windows packaging, proprietary Jawaker graphics or unpublished rule parity.
- `fullAccepted=false` is intentional.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` only for verified local-web behavior on source SHA `9823851dbe164c5c79250b9d556f06aaa4d3e30a`. The report commit is documentation-only, not a newly tested source. Game48 remains `QUEUED_NOT_AUDITED`.
