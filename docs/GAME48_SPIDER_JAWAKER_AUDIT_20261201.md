# Game 48 — Spider Solitaire / سبايدر سوليتير — Independent Offline Audit

**Branch:** `feature/rules-audit-50-20261126`  
**Date:** 2026-12-01  
**Current scope:** standalone local HTML, one-human 10-minute Spider practice. This is **not** a certified reproduction of Jawaker competitive scoring or a multiplayer match. Do not claim 100% gameplay parity.

## Official Jawaker public sources
- Arabic: https://blog.jawaker.com/spidersolitaire-rules/
- English: https://blog.jawaker.com/en/spidersolitaire-rules-en/

## Implemented and tested
- Exactly 104 physical cards, eight copies of ranks A through K of one suit; no duplicated physical IDs.
- Ten tableau columns, dealt 6 to the first four and 5 to the remaining six; 50 stock cards for five 10-card deals.
- Only uncovered same-suit descending K to A sequences can be moved together; a destination accepts a descending sequence on a card one rank higher or into an empty column.
- Every completed K-to-A sequence is transferred to a foundation; eight foundations trigger victory. A dedicated synthetic terminal-win fixture checks that the winner is recorded once and remains immutable.
- Ten-minute solo training timer, timeout, early finish, save/reload, no time rewind through undo. Five deals are only permitted when no tableau column is empty.
- Terminal-state fix prevents `Spider.finish` from changing foundations after a timed game already ended.

## Official-source conflicts and gaps
1. Arabic text incorrectly/ambiguously says a stock deal requires an empty pile, whereas the English official article explicitly **prohibits** a deal if any tableau pile is empty. The app follows the English restriction (consistent with classic Spider).
2. The English article also mentions three-card waste, alternating red/black cards, and a king-only empty destination in passages that conflict with the same article's 104-card one-suit Spider setup. Do not blindly implement those classic-Solitaire-like paragraphs as Spider rules.
3. The official article describes a score, time bonus, and comparing against another player's performance, but does not expose a complete official scoring formula. **The app currently implements solo timed practice and no Jawaker official point/bonus competition**.
4. The standard untimed local mode is an extra practice mode, not a proven Jawaker setting. No public HTTPS, matchmaking, remote multiplayer, device-level certification, or exact proprietary presentation-parity is claimed.

## Test evidence and limits
- 500 deterministic independently audited time-limited practice sessions: **3,273 legal moves, 2,500 ten-card deals, 20 undo tests, 71 serialized restores; all 500 sessions timed out**. This is full timeout-path coverage, **not** proof that random games are all winnable or that 500 natural wins occurred.
- 12/12 focused Node tests also cover the eight-foundation terminal-win path, invalid movement and stock restrictions, timer, immutable finish, and unlimited undo.
- Browser gate: two completed ten-minute HTML sessions on Chromium and two on Microsoft Edge, each exercising native localStorage reload; checks 13 viewport sizes and captures desktop/mobile images. Individual workflow conclusions must be checked against the exact code SHA before marking the registry as accepted.
- Source review + initial 3/3 focused CI success: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46623225532
- Latest win regression / focused browser workflow: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46623489545
- Latest full native regression: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46623503507

## Decision gate
Accept **only local offline timed practice**, and only once the latest source-pinned focused CI, both real browsers, and full regression are green. `fullAccepted=false` must remain. Do not update game49 until this game48 gate is source-pinned.

## 2026-12-01 — actual browser-pointer eight-foundation completion
- **Source SHA:** `f04ffd7e7405251e583d4e0abb36357b008d6830`.
- [Focused Node + Chromium + Microsoft Edge 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46672256459).
- **14/14 Node tests PASS**: previous 500 full timed sessions (all timed out), plus 100 seeded *near-win* configurations, with an actual legal final move completing foundation eight and an immutable win. Conserves 104 distinct card IDs.
- **Chromium and Edge PASS**: each browser executed the final legal move with Playwright pointer clicks on real standalone HTML (2 independently constructed legal near-win sessions per browser, desktop/mobile), saw `8/8` foundation indicators, winner seat 0, exactly one saved result and no browser error. Previous per-browser timeout-path + 13-viewport regression also PASS within the same focused run.
- **Critical scope:** the near-win starting state was assembled by the test from the actual 104 deck cards and persisted before the pointer clicks. It **does not** establish that a human/bot naturally solves a random 104-card Spider deal from the start, nor Jawaker's undisclosed official competitive scoring. In the separately seeded 500 full sessions, **0 natural wins, 500 timeouts**. Keep `fullAccepted=false`.
