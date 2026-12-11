# Game 39 — Mahbooseh (محبوسة) | FINAL_ACCEPTED_OFFLINE_WEB
**Scope:** Offline original HTML/web versus a computer opponent, limited to Jawaker's published Mahbooseh mechanics. Not public human multiplayer, Windows, or claimed exact commercial visual parity.
**Verified gameplay source SHA:** `e278178c747058118a345522fbf3caaaa3cf0c64`
**Latest test-corrected HEAD:** `fab1b7631327c6b67228d13de5476ed69fd56264` (legacy artificial test fixture only; game code identical)
**Branch:** `feature/rules-audit-50-20261126`
**Acceptance date:** 2026-11-30

## Official published references
- Arabic rules: https://blog.jawaker.com/mahboseh-rules/
- English rules: https://blog.jawaker.com/en/mahboseh-rules-en/
- Official larger-die correction: https://blog.jawaker.com/tawla-fix/

## Implemented/fixed mechanics
- 24-point backgammon board; 15 checkers each; opposing travel direction; no hits to the bar.
- Player with larger one-die opening roll starts; on ties reroll both until different; opening contest preserved in game state and shown in local UI.
- Two dice per turn; doubles grant four moves. Legal move order maximizes consumed dice, then larger die if only one can be used (including the published correction).
- Traps are stacked and opponent stays underneath, unable to move until all covering checkers leave. Two opposing checkers are a safe blocked destination.
- Bearing off all 15 checkers wins. Accurate/oversize bearing only from appropriate points; moving within home is optional.
- Bearing off forbidden while any player's own final-home checker remains pinned below an opponent's checker.
- Holding the opponent's **last remaining checker on the original start point** instantly wins, even if the captor still has checkers at their own start.
- Game state safely survives original localStorage reload. Different local variants Shesh-Besh and Tawla31 are not modified by this Mahbooseh-only rules patch.

## Source-pinned CI evidence (gameplay code unchanged after test-only correction)
| Gate | Result | Source |
|---|---|---|
| Independent published-rule golden + full seeded-match suite | 8/8 PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46493001949 |
| Full Mahbooseh matches from seeded random | 500 complete games, 120414 actions, 4127 JSON replays, 500 winners | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46493001949 |
| Chromium original browser DOM | 2 complete matches, 13 viewports, original localStorage, 0 runtime JS errors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46493001949 |
| Microsoft Edge original browser DOM | 2 complete matches, 13 viewports, original localStorage, 0 runtime JS errors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46493001949 |
| Full regression and dependency audit on test-only corrected HEAD | SUCCESS; 970/970 npm tests PASS; audit success; Windows skipped | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46495171173 |
| Standalone web HTML build/test/preview publication | SUCCESS; 970/970 npm tests; 457,951-byte standalone HTML published | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46495156217 |

Browser artifacts:
- Chromium: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46493001949/artifacts/15413112652
- Edge: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46493001949/artifacts/15413421174

## Limits and deferred checks
- Original 200-consecutive-stalled-turn emergency draw is a local nonofficial fallback and is not claimed as Jawaker policy.
- Exact Jawaker bot strategy and UI, proprietary artwork/assets, online clock and server interactions, hosted HTTPS, external-network four-player multiplayer, production security/load and Windows packaging remain outside this offline acceptance.
- Physical touchscreen UX signoff not completed. 13 viewport sizes do not prove real-device touch ergonomics.
- `fullAccepted=false` — no absolute claim of 100% parity with undisclosed Jawaker rules.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for game code `e278178c747058118a345522fbf3caaaa3cf0c64` ONLY, after independent verification that the linked full `npm test` and HTML preview workflows on the test-corrected HEAD both completed SUCCESS (970/970 each), with no gameplay source changed. Games 40–50 remain queued. Do not merge `main` or build Windows based on this offline acceptance.

**Source distinction:** Focused Game39 rules/real browsers tested source SHA `e278178c747058118a345522fbf3caaaa3cf0c64`. The full-regression and preview workflows use later test-only commit `fab1b7631327c6b67228d13de5476ed69fd56264`; Git comparison confirms no gameplay source change. Do not label every workflow as tested on identical HEAD.

**Preview publication:** `rules-audit-preview` commit `46737f703aac2c3047cb243da954f60ee8a09f0f` contains `Fattet-L3bet.html` (457,951 bytes) with no external runtime JS/CSS requests, published via workflow 46495156217.
