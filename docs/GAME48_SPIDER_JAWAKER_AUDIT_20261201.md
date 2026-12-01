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

## 2026-12-01 — a naturally shuffled *complete* Spider victory, original game from opening deal
- **Game source SHA:** `d21f24fb8b7e57d23b6413567ba93bbead8317d9`.
- [Game48 all three independent/Chromium/Edge CI jobs PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46677061595). **16/16 Node checks PASS**, including the full original 104-card deck and 20 additional visible-only legal-play seeds (no promise of wins on those seeds).
- A repeatable original random deal with PRNG seed `111` was created with `Spider.create` exactly as any normal timed practice begins: 10 columns, 54 original tableau cards, 50 untouched stock cards, **0 prefilled foundation piles**, 104 unique physical cards. No manual arrangement or near-win fixture was injected.
- A deterministic *face-up-only* QA strategy selected and completed **498 legal card moves and five ordinary stock ten-card deals**, totaling **503 player actions**. At every decision the candidate move was independently checked against a version of the same position with **all face-down card properties removed**; decisions matched 503/503, preventing hidden-card peeking by the test policy.
- Chromium and Microsoft Edge each replayed all **503 actions as real Playwright pointer clicks through the standalone HTML UI**, including a saved-game reload at step 260. Both completed **8/8 foundations**, declared winner seat 0, and recorded exactly one victory with no browser JavaScript errors. Chromium ended with **499 seconds remaining** and Edge with **495 seconds remaining** on their real-browser clocks. Node's accelerated one-second-per-action replay ended with 98 simulated seconds remaining. Desktop/mobile victory screenshots are saved as CI artifacts.
- This **closes the previous lack of even one naturally won full Spider deal**. It does **NOT** prove all seeds are solvable, a robust competitive computer opponent, or any proprietary Jawaker ranking/scoring/undo rule. Earlier 500 complete sessions all timed out with a different simplistic move policy; those timeouts did not prove unwinnability. `fullAccepted` stays **false**.
- [Combined games 48–50 independent + Chromium + Edge 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46677061806) on the same game-source SHA.

## 2026-12-01 — 256 original-shuffle visible-only policy audit
- Source code SHA: `451bdd456ceb317cadc0e624d3989d969a83498a`.
- [Focused Game48 Node + Chromium + Edge: all **3/3 SUCCESS**](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46679006718), with **18/18 focused Node tests passed** (the original timed rules, one complete natural seed 111 win, the 256-seed sampler and other original regressions).
- [Combined Games 48–50 independent logic + both browsers: all **3/3 SUCCESS**](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46679006413).
- Using **256 distinct original 104-card deals** with PRNG seeds 1–256 and the same face-up-only greedy policy, exactly **one** was won (seed **111**). This is an *observed 0.390625% QA-policy success within this selected deterministic sample*, **NOT the percentage of solvable Spider deals** or a representative user win rate.
- Foundation-count histogram (0..8): `[32,54,67,67,29,2,4,0,1]`; **134,280 legally applied player actions** with **134,306 cross-checks against masked face-down card views**. No new engine rule or official score formula was invented.
- The sampler's complete machine-readable JSON is uploaded as GitHub Actions artifact `game48-spider-visible-policy-seed256` from the focused run; generator `scripts/qa/game48_spider_seed_survey.cjs`, oracle `test/game48-spider-256-visible-strategy-survey.test.cjs`.
- **Finding:** The simple QA strategy is weak on most sampled deals, but this does not mean the game engine cannot solve those deals with different player choices. Do not upgrade `fullAccepted`; official scoring, network play and real physical-device review remain outstanding.

## 2026-12-01 — visible-only redaction hardening (source-pinned)
- **Game/test source SHA:** `0353999e6cae507fd0596d6573d79d5e9187c37e`.
- The QA move selector now receives **only a sanitized public game view**, with concealed tableau card attributes, all hidden stock contents, physical card identifiers, and serialized undo-history snapshots removed. It chooses the move from this redacted view; the unrestricted view is used only for a same-RNG divergence check. This closes a privacy gap in the test harness, **not** a discovered leak in the player UI or backend.
- The regression explicitly verifies masked stock length but not identity/rank/suit, masked tableau contents, no secret undo payload, and unchanged legal-move enumeration. Its original-deal `seed 111` path still wins after 498 moves plus 5 stock deals.
- [Focused Game48 workflow](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46680961851) **independent-rules job: 19/19 PASS, 0 FAIL**. Replayed all 256 seeded original deals: 1 visible-policy win, 134,280 legal actions, 134,306 public-vs-full decision checks. Machine-readable artifact `game48-spider-visible-policy-seed256` source-pins the exact commit.
- Real Chromium and Edge browser jobs and other workflows have separate completion states; do **not** claim all green based only on the independent-rules job. This is still a simple QA heuristic and does not prove a general win rate, official score parity, or network/matchmaking acceptance. `fullAccepted=false`.
