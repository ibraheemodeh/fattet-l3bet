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
