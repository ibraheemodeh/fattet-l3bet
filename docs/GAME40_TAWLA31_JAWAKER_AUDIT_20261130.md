# Game 40 — Tawla 31 (طاولة ٣١) | Official Jawaker audit — FINAL_ACCEPTED_OFFLINE_WEB
**Official Arabic:** https://blog.jawaker.com/31-rules/
**Official English:** https://blog.jawaker.com/en/31-rules-en/
**Scope:** Original offline standalone HTML, 2-player human-vs-computer, published Jawaker rules. No online multiplayer/HTTPS/Windows.

## Verified published-rule mapping
1. 24 points; 15 checkers each, two opposite corners, travel in same board direction, no hitting; single enemy checker closes destination.
2. At beginning of the match, each player rolls one die, higher starts, tie triggers repeated simultaneous roll pairs. State persists `openingRolls` and `startTurn`.
3. Head checker alone may leave while none has reached opponent's side; a progress-12 point is opposing side and unlocks the rest.
4. Remove local 4-point opponent quarter limit carried over from another long-backgammon variant, not contained in Jawaker's public Tawla31 rules. Five occupied points in enemy half must be legal.
5. Two dice, doubles provide four moves, consume maximum dice; higher die mandatory when only one usable, bear off from last quarter with exact or oversized (farthest) dice.
6. Win by bearing all 15 checkers; one-game offline scope. Local JSON persistence for game state and opening contest.

## Not yet implemented / not independently verifiable
- Official article notes rare closure of first six points causes the game to end, but gives no precise score/outcome or enough detail to implement without guessing. This branch remains unverified; **do not claim full rules parity**.
- Site-specific tournament scoring to 31, undocumented bot behavior, online play, multi-client real-time clock/reconnect, exact commercial layout/art, Windows and production signoff are **not accepted**.
- Existing fallback draw after 200 consecutive no-move rolls is a local implementation safety rule, not an official Jawaker scoring provision.

## Source-pinned CI gates
- 9/9 focused Node goldens PASS, 500 complete seeded matches, 151,978 actions, 4,352 simulated reload checkpoints on source `3e707042d6bf3b558d075e7c04f4f432fa8c1ea6`.
- Two actual original HTML browser games on Chromium and two on Edge, 13 screen sizes and original localStorage; focused run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269059.
- Full regression and dependency audit: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498287910.
- Standalone HTML publication and full regression: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269190.
- [Full offline evidence report](GAME40_TAWLA31_FINAL_OFFLINE_ACCEPTANCE_20261130.md).

## Required acceptance
- 500 full deterministic seeded matches and independent edge-state fixtures in `test/game40-tawla31-500-seeded-independent-oracle.test.cjs`.
- Two full actual original HTML matches each in Chromium and Edge, 13 viewport checks and native localStorage reloads.
- Full repository `npm test`, standalone `npm run build:web`, web preview publication and dependency checks on source SHA.
- **Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` after all source-pinned gates PASS; `fullAccepted=false` due rare ambiguous closure rule, remote networking and Windows. **Never merge main**.
