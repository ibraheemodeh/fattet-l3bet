# CHG-20261209-GAME01-TABLE-SIZE-POLISH — Brian acceptance gate

**Direct owner instruction:** `تمام زبط شكل حجم الطاوله`.

GAME-01 Tarneeb is **already approved/locked**. New work is an owner-requested, visually reviewable CSS-only **table geometry** adjustment. No other game or its approved gameplay is to be modified. Status: `PENDING_OWNER_VISUAL_REVIEW`.

## Changes / rationale
The common table style expanded to the full available width on large screens, while narrow-screen radius and heights were not balanced. On Tarneeb only, cap desktop felt max width at 980px and center it, give desktop felt aspect ratio 1.86:1 and balanced minimum height 390..540px; on tablet adapt minimum height and radius; on phone set width 100%, automatic aspect ratio, min height 355..460px, six-pixel rim and rounded radius 48..68px. On very narrow phones reserve 360px table height. Match inner stitch to the updated outer curve. This modifies ONLY size, border geometry and centering: no color, surface paint or theme changes.

- Branch `feature/game01-table-size-polish-20261209` from `feature/game01-one-click-theme-toggle-20261209`.
- Source changed only `src/game01-owner-layout.css` via appended scoped CSS, source commit `78769f7bce30fba11ba43537cbdd0c82651117af`.
- Preview added `gh-pages/preview/Tarneeb-Table-Size-Polished-20261209.html`, commit `1fb25dc6ff576319811c5520b795d17613493e1b`.
- URL https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Table-Size-Polished-20261209.html
- Static exact-diff check: new preview after removing the added one style matches previous preview **byte-for-byte**; source CSS appended only; selectors scoped to `data-active-game="tarneeb"`; braces balanced; **zero** changes to JavaScript; no scoreboard, last trick, 30-second timer, player seats/cards, bidding, theme paint or other games modified.
- GitHub Pages workflow run `48296272291` (check conclusion before claiming successful deployment).
- Full gameplay and screenshot visual acceptance **not done**; owner to approve once tested.

**Freeze:** do not merge to `main` or expand this change to other games without new owner instruction.
