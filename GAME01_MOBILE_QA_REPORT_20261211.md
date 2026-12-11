# Game01 Tarneeb — Mobile QA report (11 Dec 2026)

**Status:** candidate for owner testing only. The game is NOT finally approved or locked. Do not delete historical previews or move to Game02.

## Immutable references
- Original Game01 V1 Git blob: `238adcc617a8b3d0519f7d146e87a2281921d968`, `gh-pages/tarneeb-approved-20261210.html`.
- Game01 V2 Git blob: `efabebf451aee0a183099a4e7268ff1ed64bf2dc`, `gh-pages/tarneeb-approved-v2-20261211.html`.
- **Mobile candidate** Git blob: `bb87b673eca72835e7dc7443c3a8ed78dac1401c`, `gh-pages/tarneeb-mobile-tested.html`.

Neither V1 nor V2 was modified.

## Exactly what changed
1. Theme 3/4 scoreboard lifted beside the approved last-trick panel on phones, instead of covering the bid buttons.
2. Theme 3/4 hand has safe left/right/bottom scroll padding; card sizes, ordering and angles stay as before.
3. Theme 3/4 hand is responsively repositioned below the bid controls and side-seat labels, above the bottom player name. No game engine, rules, scores, turn clock, game 02 or other themes edited.
4. Theme 1/2 preserve original vertically scrollable game layout.

## Evidence
- **Real Chrome mobile test: 28/28 PASSED** over 7 widths 320/360/375/390/430/480/600 px × 4 themes, via https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/48777578923
- Scoreboard is four directional scores [12,7,12,7] linked to actual two team totals; center win target 41.
- Four real last-trick cards fixture; scoreboard not overlapping last trick, bidding controls, toolbar.
- Hand remains horizontally scrollable; first and last card reachable without cropped tips; hand does not cover other players' names or bid buttons.
- Zero JavaScript page errors. Physical Chrome clicks for bid 8 and bid 13 Kaboot worked.
- Clock ring advanced visibly during ~1.2s on theme 1 and theme 3 at width 390.
- Screenshots and measurements saved in workflow artifacts (7-day retention).
- Actual mobile candidate: https://ibraheemodeh.github.io/fattet-l3bet/tarneeb-mobile-tested.html#game
- Desktop phone simulator: https://ibraheemodeh.github.io/fattet-l3bet/tarneeb-mobile-tested-preview.html

**Test limitations:** Real device touch behavior and complete matches were not tested; winning rules and every bot turn were not exhaustively revalidated in this mobile-only change. Further owner inspection required. Do not claim full final acceptance from this QA pass.


---

## Latest follow-up: all 13 cards, one phone screen (2026-12-11)

**This section supersedes the earlier horizontally scrollable mobile candidate for the new owner request.**

- Request scope: Game01 Tarneeb on phone only, no page scrolling, all 13 dealt hand cards visible simultaneously, while retaining the table, four player badges, approved four-seat scorecard, win target, last trick, bidding controls and 30-second ring.
- Isolated tested file: `preview/tarneeb-game01-single-screen-20261211.html` on `qa/tarneeb-mobile-deep-audit-20261211`.
- Published review-only snapshot (do not replace V1/V2): `gh-pages/tarneeb-mobile-one-screen-20261211.html`, publication commit `ba794fcdcfd0e39e953be217dff1bd2846144cdc`.
- Phone URL: https://ibraheemodeh.github.io/fattet-l3bet/tarneeb-mobile-one-screen-20261211.html#game
- Geometry QA: **28/28 PASSED**, 7 simulated phone sizes (320×740, 360×800, 375×812, 390×844, 430×932, 480×900, 600×1024) × themes 1–4. GitHub Actions run https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/48780280824, conclusion success.
- New hard fail assertions: entire document fits phone height; no horizontal page overflow; exactly 13 hand card elements rendered; none off the phone viewport; hand has no sideways scroll; table, score, last-trick, toolbar and all four seat names within screen; score doesn't overlap bidding header or last trick; hand doesn't cover bidding touch targets/opponents; bid 8/13 click smoke checks; no JavaScript page errors in tested states.
- Preserved: unchanged V1 and V2 approved file contents; game engine and scoring logic unmodified; no changes to other 49 games. No merge into main.
- Remaining acceptance boundary: browser automation is not a real physical phone or exhaustive full-match playthrough, so this build **remains a candidate pending the owner's hands-on check and explicit approval**. Do not delete historic approved versions.


---

## Four-theme full phone visual audit — 11 December 2026

**Owner instruction:** Audit and fix all four Tarneeb phone themes, with game UI fully visible in one screen and all 13 hand cards displayed together. This is a new, *isolated review candidate* and does not unlock the immutable Game01 V1/V2 approved snapshots or authorize edits to any other game.

**Files:** `preview/tarneeb-game01-single-screen-20261211.html` on branch `qa/tarneeb-mobile-four-themes-full-review-20261211`; published separate QA version `gh-pages/tarneeb-mobile-four-themes-fixed-20261211.html`. Desktop-as-phone viewer `gh-pages/tarneeb-mobile-four-themes-laptop-review-20261211.html`. Neither original Game01 V1/V2 nor the earlier phone preview was overwritten.

**Changes limited to mobile presentation:**
1. Classic green Theme 1 and burgundy Theme 2: moved side-seat chips fully inside the phone viewport instead of letting them extend beyond the edge.
2. Restored the original sort-hand button (previous single-screen CSS hid its parent), without changing the sorting logic or the 13-card layout.
3. All four themes: moved the trump-suit choice panel clear of the top player's decorative fan, so the heading and four suit buttons stay readable and clickable.
4. For fresh profile data in this isolated preview, use owner-preferred Theme 3 as the default; retain any valid previously selected theme.
5. Kept the scoreboard with actual seat names and team totals, compact last completed trick, bidding, ring clock, and fixed one-screen layout intact.

**Strict automated test:** GitHub Actions [140/140 success](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/48784037591), 7 phone sizes (320×740, 360×800, 375×812, 390×844, 430×932, 480×900, 600×1024), 4 themes, 5 states (bidding, choosing trump, playing hand, 3 face-up center trick cards, match finished). Assertions covered no page scrolling or missing cards, all 13 cards simultaneously in screen, chips/names/score/last-trick/table within viewport, no hidden trump buttons or top-fan/title collisions, no overlap of hand and controls, valid card clicks, mobile sort availability, full 3→4→1→2→3 theme cycle preserving match identity/hands/score, and zero page JavaScript exceptions. Screenshots and report are retained in workflow artifact with 7-day retention.

**Acceptance boundary:** CI is a real Chrome browser on a simulated phone viewport, not manual testing on a physical Android/iOS handset. Phases are deterministic browser fixtures (not exhaustive complete matches), so rule correctness, final performance and real-device touch gestures still need user acceptance. **Do not mark the game finally approved or delete old snapshots without explicit owner sign-off.**
