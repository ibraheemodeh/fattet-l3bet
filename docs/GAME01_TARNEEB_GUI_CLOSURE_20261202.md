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
