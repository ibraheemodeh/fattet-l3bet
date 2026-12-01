# Game 47 — OONO Plus (أونو بلس) | FINAL_ACCEPTED_OFFLINE_WEB

**Original four-seat gameplay baseline SHA:** `9823851dbe164c5c79250b9d556f06aaa4d3e30a`
**Updated 2/3/4-seat player-selector SHA:** `21e88ba7321150708f22379dca751eb8e198a076`  
**Feature branch:** `feature/rules-audit-50-20261126`  
**Verification date:** 2026-12-01

**Scope:** Local standalone HTML with one human against bots and visible **2/3/4-player modes**. All three seat counts now have full-match Chromium/Edge evidence. Not a public 2–4-human multiplayer certification.

## Official public Jawaker sources
- Arabic: https://blog.jawaker.com/oonoplus-rules/
- English: https://blog.jawaker.com/en/oonoplus-rules-en/

## Rule comparison and implemented scope
- Full 108-card original UNO-style deck, four colors, seven cards per seat, random dealer, non-wild first discard, clockwise movement and action-card reverse/skip behavior (including two-player exceptions).
- Match current color or top-card value; wild color picker; only the newly drawn card may be played in that turn; declare OONO before penultimate card or risk a +2 challenge.
- OONO Plus asymmetric stacked penalties: +2 over +2, +4 over +2 or +4, **never +2 over +4**. Full accumulated debt is drawn when player declines to stack, then turn advances. Specific public Arabic two-seat +2→+4 wording is interpreted as 8, distinct from ordinary 4-seat accumulation.
- Independently verified hand penalty scoring: card digits face value, colored action cards 20, wild/+4 cards 50, finished player's score 0. Result winner by empty hand.
- Updated Chromium and Microsoft Edge browser runs each complete one actual-UI match at **4, 2, and 3 seats** using the visible selector, plus independent 2–4-seat engine checks.

## 2026-12-01: verified 2/3/4-seat local UI upgrade

**Official Jawaker rules explicitly support 2–4 players** and a 108-card deck with seven cards per participant: [Arabic](https://blog.jawaker.com/oonoplus-rules/) / [English](https://blog.jawaker.com/en/oonoplus-rules-en/).

**[Focused upgraded CI 46711092771](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46711092771) — SUCCESS, 3/3 jobs.** Verified code/test SHA **`21e88ba7321150708f22379dca751eb8e198a076`**. This closes the previously noted 2/3-seat *UI* gap, **not** general online-multiplayer parity.

- `src/app.js`: visible 2/3/4-seat buttons, `aria-pressed`, confirmation before overwriting the active saved game, and correct `players` option passed to the original `Oono.create` engine. The original four-player default is unchanged.
- `test/game47-oono-plus-player-selector-ui.test.cjs`: 3/3 PASS verifying selector buttons, cancellation without losing saved data, a real 2-seat saved/reloaded session, sequential 4→3→2→4 switches, 108 unique physical cards and seven cards per player.
- Existing 500-seeded independent game-oracle and rule regressions: PASS in the same focused workflow's independent-rules job.
- Chromium browser: **3/3 full matches PASS**, one each at four, two and three seats, 13 screen widths checked, genuine DOM input, native state reloads and game-end score validation.
- Microsoft Edge: **3/3 full matches PASS**, same configurations and checks; the real Edge job log independently confirms each 4-, 2- and 3-seat match.
- Browser screenshots remain evidence of the default 4-seat responsive table. The 2/3-seat flows are verified through actual DOM clicks and completed games; new screenshots of those modes have not been independently reviewed on physical devices.
- The [latest all-50 web preview gate](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46711092696) is **separate** from this successful focused acceptance. It must finish successfully before claiming that SHA has been republished to the tested download branch.

## Original four-seat acceptance evidence (historical source SHA)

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
- Real two-to-four HUMAN internet gameplay, network matchmaking and live competitive ranking.
- Hosted HTTPS, remote state sync/reconnect, production security/load/abuse, physical-device sign-off, Windows packaging, proprietary Jawaker graphics or unpublished rule parity.
- `fullAccepted=false` is intentional.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for the verified local 2/3/4-seat OONO Plus behavior on source SHA `21e88ba7321150708f22379dca751eb8e198a076`, with the historical four-seat baseline retained above. This remains **not** full Jawaker or network acceptance; `fullAccepted=false`. The report update is documentation-only and does not assert all-50 latest-build preview success.
