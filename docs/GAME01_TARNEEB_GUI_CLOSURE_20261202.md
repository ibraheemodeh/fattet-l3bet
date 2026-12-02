# Game 01 — Tarneeb GUI and complete-game acceptance closure

**Project:** فتّة لعبت — Web/HTML offline first.  
**Status:** IN PROGRESS / PARTIAL — `fullAccepted=false`.  
**Date:** 2026-12-02.  
**Single-game policy:** Finish Game 01 (rules + logic + GUI/UX + evidence) before accepting or opening the next game. This does **not** change `main`, native Windows or online multiplayer.

## Actual commits in this closure pass

| Change | SHA | Evidence |
|---|---|---|
| Full Chromium/Edge browser testing and screenshots | `e82b4573` | [Tarneeb workflow](../.github/workflows/tarneeb-browser-acceptance.yml) |
| Original Tarneeb-specific felt/table cues, current-turn highlighting, accessible focus and large bidding controls | `f890bc84` | [CSS](../src/styles.css) |
| Auction button geometry and complete auction → trump → hand UI checks | `10f3eeab` | [Browser viewport test](../test/e2e/tarneeb_viewport_gate.py) |

## Machine-checkable GUI scope

- Seven visible, distinct Tarneeb bid buttons; each at least 44px tall and approximately 44px wide, without clipping/overlap on supported phone/tablet/desktop viewports.
- Automatic bid 13 (كبّوت) transitions to a live 4-suit trump selection in the real HTML application.
- Four trump buttons remain accessible on every tested viewport; selecting spades moves into `phase=play` and displays the human 13-card hand.
- Player seats (4) and hand (13) remain visible, with no document horizontal scroll and no page JavaScript errors.
- Responsive coverage: `320, 360, 375, 390, 414, 560, 650, 651, 700, 768, 850, 1366, 1920px` (corresponding height pairs are in the test).
- Chromium and Microsoft Edge both run the same viewport suite; screenshots capture bidding, trump selection and playing hand at 390x844 and 1366x768. Capture path: `artifacts/tarneeb-gui`.
- Full-match browser smoke, full scoring oracle, seed-specific engine regression and HTML self-contained checks remain part of the separate mandatory workflow.

## Strict acceptance status

- **DONE / committed:** scoped CSS upgrade, Chrome/Edge workflow expansion, phase-specific responsive/UI test code.
- **NOT VERIFIED:** the updated tests have **not** been observed to complete successfully on their current SHA. A committed test is **not** a passed test.
- **NOT VERIFIED:** human visual/UX acceptance for desktop and mobile; actual screenshot review.
- **UNKNOWN:** Jawaker all-pass/redeal behavior, not settled by the published official rules. Maintain the current explicitly marked local rule until independently verified; do not claim 100% parity.
- **EXCLUDED FOR NOW:** network multiplayer, login, main-branch merge and Windows installer changes.

## Next actions to close Game 01

1. Obtain the GitHub Actions verdict for the **latest executable SHA** and inspect screenshot artifacts.
2. Correct any failing viewport or interaction test and rerun; do not relax the acceptance assertion to hide a real failure.
3. Perform human-operated match and final mobile/desktop UX acceptance, with concrete bug list and fixes.
4. Independently verify the Jawaker all-pass case (or mark it an explicit unsupported difference, never a complete parity claim).
5. Record signed acceptance and exact source/preview hash. Only then set Game 01 `fullAccepted=true`; otherwise keep **PARTIAL**.

Original Fattet L3bet visuals are deliberate: game-play/rule parity with Jawaker is the target, not copying Jawaker copyrighted art, screens or trademarks.


## Implementation continuation — 2 December 2026 (live HUD)

The following changes were **committed to the Web development branch**, not published or accepted:

| Actual change | Commit |
|---|---|
| Add a live in-table-context round HUD (round, phase, bid, trump, tricks) to Tarneeb only | [`44f7f78b`](https://github.com/ibraheemodeh/fattet-l3bet/commit/44f7f78be5ba5e7f602c730ecfdf1599adefaeba) |
| Responsive original visual design and readable Arabic HUD | [`12947da6`](https://github.com/ibraheemodeh/fattet-l3bet/commit/12947da60feac8234c06624abc8bc6452b34fb9a) |
| Four-column auction layout on narrow tablets (651–950px) to avoid tiny bid hit targets | [`716022ab`](https://github.com/ibraheemodeh/fattet-l3bet/commit/716022aba41f48e172f7dc973dbb6833657a08d2) |
| Chromium/Edge check for the changing HUD in bid, trump and play phases | [`fe056ff4`](https://github.com/ibraheemodeh/fattet-l3bet/commit/fe056ff4a057ac95417423f63f124a51c2487d01) |
| Real DOM harness contract for round HUD plus first complete four-card trick counter | [`282d434a`](https://github.com/ibraheemodeh/fattet-l3bet/commit/282d434a44a631023b99ee4d52e25f6fce97060a) |

**Validation available in this session:** the new `tarneebRoundHud` function was executed directly in a V8 JavaScript sandbox for `bid`, `trump`, and `play`, and returned all five labelled HTML fields in each case. Full `src/app.js` and the added Node test file passed isolated JavaScript syntax parsing. These are **static/function-level checks** and must not be presented as successful Node, Chromium, Edge, or end-to-end tests.

**CI observed:** a generic `Test and build desktop` run for SHA `90092dfe` was queued at inspection; no completed verdict was observed for the current `282d434a` code. The GitHub connector returns only PR-triggered runs in the limited query, so `tarneeb-browser-acceptance.yml` push runs cannot be declared successful or absent from that result.

**Open before game closure:** latest exact-SHA full npm/browser tests, screenshots and usability review, official Jawaker all-pass behavior verification, and owner approval. Until then **`fullAccepted=false`** and no move to Game 02.


## Owner decision: display Tarneeb bids as 7–13 (2 Dec 2026)

**Binding UI decision from project owner:** show bids **7, 8, 9, 10, 11, 12, 13**, not 1–7, in Game 01 Tarneeb. Label **13 = كبّوت**. The user explicitly corrected this during closure. Keep the game engine and persisted bidding/score values at the existing **7–13** values. Apply direct numbers consistently to the seven buttons, spoken/accessibility descriptions, current leading bid, auction transcript, round HUD, end-of-round summary and in-app rules.

**Official-source nuance / parity exception:** Jawaker's *published regular Tarneeb rules* at https://blog.jawaker.com/tarneeb-rules/ use **1–7 as displayed bid labels** mapped to **7–13 tricks**, whereas their Syrian 41 article at https://blog.jawaker.com/tarneeb-syrian41-rules/ mentions **7–13** in a different mode. The project's **owner-selected numeric display is intentional and must not be falsely certified as a literal match to the published regular-game labeling**. Bid *semantics*, legal constraints and scoring remain 7–13. Record this as a known presentation difference for full-parity acceptance, not a changed scoring rule.

Implemented:
- `src/app.js`: buttons, labels, status HUD, auction transcript, prior-round results, current bid
- `src/catalog.js`: player-facing rules dialog
- `test/tarneeb-pure-html-render-contract.test.cjs`, `test/tarneeb-jawaker-complete-html-playthrough.test.cjs`, `test/tarneeb-auction-history-ui-web.test.cjs`: updated test assertions

Commits: [UI](https://github.com/ibraheemodeh/fattet-l3bet/commit/329d1692c1fae72da96bd9c6b382707d87f48235), [rules](https://github.com/ibraheemodeh/fattet-l3bet/commit/2d4af8b6eb1fe0b94d786a5577c0169e4988367d), [tests](https://github.com/ibraheemodeh/fattet-l3bet/commit/968b3953f14f3cab826051236956c4a3d893b93f).

**Execution evidence as of this note:** a direct V8 execution of the current actual `Cards`, `Tarneeb` and extracted HTML-render functions verified seven buttons labelled 7 through 13, bid 13 selecting trump, auction bid 7, HUD bid 13, round-result bid 7 and a score of [7,0]. This is **not** a successful full Node/browser/CI run. Those acceptance gates remain open. **Game 01 `fullAccepted=false`**.


## Direct executable Tarneeb engine QA and redeal-aware browser gate — Dec 2

**Actual direct JS execution** of `src/engines/cards.js` and `src/engines/tarneeb.js` fetched from the branch, via the V8 tool in this conversation:
- **300 / 300 complete human-seat-vs-bot engine matches** terminated at target points, **100 each** for **31 / 41 / 61**.
- **4,156 scored deals** checked with an independent reimplementation of the current scoring arithmetic, **0 score mismatches** and **0 stalled matches**.
- **24 all-pass auctions** caused an unscored redeal and were observed to increase `s.round` without adding an entry to `s.history`. This is how **the current project engine** behaves; the official Jawaker all-pass handling is **still unverified**.
- **3 winning auctions bid 13**, confirming the high bid appears in seeded match simulation (not human UX acceptance).

**Discovered real browser-QA logic error:** `test/e2e/tarneeb_chromium_smoke.py` required `history[i].round == i+1` for every scored history row. That is false after unscored redeals: valid engine state can have history rounds `[2,3]` or `[1,3,...]`. Its false-negative was corrected to require **strictly increasing unique IDs, within the final round**, instead of consecutive IDs. A deterministic regression using the actual engine demonstrated `[2,3]` after a first all-pass deal.

Commits:
- [Redeal-aware browser scoring history gate `6018b8c4`](https://github.com/ibraheemodeh/fattet-l3bet/commit/6018b8c4c93c5c02b539739a500ffb44d55692f6)
- [Two scored rounds following an all-pass redeal, deterministic unit regression `c882a7de`](https://github.com/ibraheemodeh/fattet-l3bet/commit/c882a7deff1debb4aea50782a6503445b5cf510d)
- [13-viewport Chromium/Edge assertion for **visible 7–13**, accessible labels and 13 كبّوت `9dbb8805`](https://github.com/ibraheemodeh/fattet-l3bet/commit/9dbb8805d54dc0ca37bbe0e65ad20683071051db)

**Not yet proven:** success of Node test runner / Playwright Chromium & Edge / screenshot or human UX verification at the above latest SHA. The V8 engine run is significant but is **not** a browser E2E pass. Full final acceptance remains blocked: `fullAccepted=false`; never merge `main` or advance to Game 02 for this.
