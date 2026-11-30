# Game 42 — Sheesh Besh (شيش بيش) | FINAL_ACCEPTED_OFFLINE_WEB
**Scope:** Original standalone HTML/web human against one computer opponent. This is a limited acceptance of Jawaker's published gameplay rules, not actual Jawaker multiplayer and not 100% proprietary behavior parity.
**Verified gameplay source SHA:** `de174ad873eabd62f9f580e5f693e2eb60d8cc09`
**Latest corrected-test HEAD:** `a8e15f5340f89c413ccc3242f094c1de44778fa0` (legacy test fixture only; gameplay code unchanged)
**Branch:** `feature/rules-audit-50-20261126`
**Date:** 2026-11-30

## Official rule sources
- Arabic: https://blog.jawaker.com/sheeshbeesh-rules/
- English: https://blog.jawaker.com/en/sheeshbeesh-rules-en/

## Verified game mechanics
- 24-point board, 15 checkers per player in standard opening stacks of 2/5/3/5 in opposite directions.
- **Fixed** opening rule: each player rolls exactly one die, ties reroll, higher starts, then starting player rolls two dice. Recorded `openingRolls` and `startTurn` visible in original web UI.
- Two dice may move separate checkers or one in sequence. Doubles grant four moves; use maximum number of legal dice and higher die if only one can be used.
- A single enemy checker may be hit into the central bar; points containing two or more opposing checkers block entry; a bar checker must be reintroduced before any other piece can be moved.
- Bearing off requires all 15 own checkers in final six points and no men on the bar. Removal by exact die or oversized die from the farthest checker. Internal legal home moves remain allowed; bearing off is optional.
- Winner has borne off all 15. No mixed checkers remain stacked on a Shesh point. Original localStorage persist/reload retains dice, initiative and checker state.

## Source-pinned acceptance tests (gameplay code unchanged by later test-only correction)
| Gate | Evidence | GitHub |
|---|---|---|
| Independent published rule goldens | 8/8 PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46506681696 |
| 500 seeded full legally terminated Shesh games | 177,318 actions, 5,131 JSON restores, 250/250 opening turn split, no draw | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46506681696 |
| Chromium original browser | 2 complete human-versus-bot matches, 13 viewports, native localStorage, 0 pageerrors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46506681696 |
| Microsoft Edge original browser | 2 complete matches, 13 viewports, native localStorage, 0 pageerrors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46506681696 |
| Full npm test/build and audit | SUCCESS; 993/993 full tests, dependency audit PASS, Windows skipped | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46507580553 |
| Standalone offline HTML preview/build and second regression | SUCCESS; 993/993 tests, 459,430-byte self-contained HTML | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46507571441 |

Browser QA screenshots:
- Chromium: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46506681696/artifacts/15420682701
- Edge: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46506681696/artifacts/15421685436

## Additional source-level validation (NOT CI)
The exact Shesh gameplay code was independently exercised in a V8 isolate for 500 additional complete seeded matches (seeds 501–1000), with 173,498 actions, 3,523 JSON roundtrip checkpoints and 20,511 mandatory bar-reentry checks; all PASS. Total 1,000 Shesh complete games when combined with 500 CI games. To check shared module regressions, 50 additional complete Mahbooseh matches and 50 Tawla31 matches also passed. These extra runs are **not GitHub CI or real browser UI**.

## Limitations and deferred acceptance
- Official article does not specify doubling cube, match stakes or tournament score; no unsupported doubling or series behavior is claimed.
- Other undisclosed local rules, bot strategy, original copyrighted graphics, real hosted HTTPS, 2 remote human synchronization, disconnect/reconnect, anti-abuse, performance/load, mobile-device physical UX, and Windows remain OUT OF SCOPE.
- `fullAccepted=false`. The 13 responsive viewport tests do not guarantee physical-device ergonomics.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for gameplay source SHA `de174ad873eabd62f9f580e5f693e2eb60d8cc09` after independently verifying the focused 3/3 Game42 jobs, full npm regression (993/993), dependency audit and standalone HTML preview all completed SUCCESS on their declared source/test-only SHAs. The docs-only acceptance commit does not imply gameplay CI was rerun on the docs commit SHA. Games 43–50 are still pending.

**Test-only source distinction:** Game42 focused rules + Chromium/Edge were verified on gameplay SHA `de174ad873eabd62f9f580e5f693e2eb60d8cc09`. A later one-file regression fixture correction `a8e15f5340f89c413ccc3242f094c1de44778fa0` changed only `test/fifty.test.cjs`; full npm regression and standalone HTML preview are run on this later HEAD. The diff was independently checked and contains **no engine or UI changes**.

## Tested standalone preview publication
- Test-only corrected HEAD: `a8e15f5340f89c413ccc3242f094c1de44778fa0`; gameplay code is identical to the focused Game42 source.
- Preview branch `rules-audit-preview`, commit `f0aff1cb5a9591cbf125a84340910b584679c5ac`, asset `Fattet-L3bet.html`, 459,430 bytes.
- Source-linked run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46507571441
- Export is offline self-contained with no runtime remote JS/CSS requests; 993/993 tests passed.
