# CHG-20261209-GAME01-SCORE-LASTTRICK-TO-TABLE-SPACING — Brian visual review

Owner instruction: `بدون ما تغير اي شيئ نسق ابعاد الطاوله مع اخر لمه مع النتائج لاني شايفهم بعاد عن بعد مع مركز الطاوله بس خليهم في اماكنهم بس قربهم عن بعض بتنسيق حلو`.

**GAME 01 Tarneeb remains LOCKED/accepted. Only this explicitly requested spatial adjustment is eligible for review; do not approve or merge without the owner's acceptance.**

## Scope and rationale
The prior review shrank felt table to **80%** and centered it, but scoreboard and last-trick panels were still positioned near the original parent edges (left/right 7..28px), making the panels appear disconnected from the felt.
- Desktop/tablet: retain **scoreboard top-left and last trick (or empty last trick) top-right**; move each inward with a responsive CSS corner inset clamped for safe separation: `max(12px,min(calc(50% - 295px),max(calc(10% + 12px),calc(50% - 380px))))`. This follows the centered 80%-width table on wide monitors, but caps the inset at `50% - 295px` for narrower desktop screens to prevent panels overlapping.
- Phones 361..650px: original two-column panel widths and 7px lateral offsets stay unchanged (their gap is already only ~8px); reduce the excessive empty panel-to-felt spacing by setting table-area `padding-top:278px` (old: 320px).
- Phones up to 360px: use conservative `padding-top:300px` to leave room for two-line scoreboard labels and avoid colliding with the upper player's name.

**Untouched:** 20%-smaller felt size; nameplates/opponent backs/hand/card art; original scoreboard and last trick panel dimensions, internals and data; colors and direct 1↔2 theme toggle; 30-second clock; engine/rules; other games. No JavaScript or main branch changes.

## Evidence
- Base: `feature/game01-table-20-percent-smaller-20261209`
- Review branch: `feature/game01-score-last-trick-table-spacing-20261209`
- Only source path appended: `src/game01-owner-layout.css` (latest commit `faac64ac5737f80484986627787b49a472ec6f69`).
- Only added GitHub Pages preview `gh-pages/preview/Tarneeb-Table-Score-LastTrick-Aligned-20261209.html` (latest commit `5f89dca016cb778a031caa4ce8c86a4e202430c3`).
- Preview URL: https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Table-Score-LastTrick-Aligned-20261209.html
- Static diff: deleting the single new style from preview reproduces the previous preview **byte-for-byte**. Source CSS also append-only and equal to the preview style. No updates to JavaScript.
- Desktop layout arithmetic tested across widths 651, 700, 768, 900, 1000, 1100, 1200, 1440, 1600, 1920 CSS pixels; no computed horizontal overlap using existing max panel widths. Mobile two-panel gap stays 8px on widths 320..650px.
- GH Pages run `48297745777` (check successful conclusion before claiming published); real browser visual owner approval **PENDING_OWNER_VISUAL_REVIEW**.

Do not change acceptance or merge to `main` until owner explicitly approves.
