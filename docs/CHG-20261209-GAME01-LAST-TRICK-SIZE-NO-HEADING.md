# CHG-20261209-GAME01-LAST-TRICK-SIZE-NO-HEADING — Brian owner review

**Direct owner command (2026-12-09):** `كبر شكل الورق شوي باخر لمه واحذف كلمه اخر لمه من مربع اخر لمه واسم الي اخذ اللمه و زخلي المربع متناسق مع الورق`.
**Execution command:** `يلا`.

## Scope / approval safety
- GAME-01 Tarneeb remains **LOCKED** as a game; this is a directly requested, narrow, provisional visual edit awaiting owner approval.
- Source base `feature/game01-last-trick-card-face-20261209`; **retain original last-trick compass layout** (self bottom, player 1 right, player 2 top, player 3 left), true cards, names below each card, panel top right, approved scoreboard on left.
- Improve only the last-trick card dimensions (desktop 40x53 -> 44x59, mobile 35x49 -> 38x54), typography to fit, and outer panel spacing. Hide the last-trick title row that contained `آخر لمّة` and `أخذها [winner]`; also hide the visible `آخر لمّة` in the pre-first-trick placeholder.
- No changes to JavaScript, game logic, timers, bid, team scores, last-trick winner data, card art, seat mapping, other games, or `main`.

## GitHub evidence
- Review branch: `feature/game01-last-trick-larger-no-heading-20261209`.
- Changed source file ONLY: `src/game01-owner-layout.css`, commit `357e72bd1cb221531b2b9a90f74bd8be64b41d13`.
- Browser review HTML preview, added file ONLY: `gh-pages/preview/Tarneeb-Last-Trick-Larger-Cards-No-Heading-20261209.html`, commit `7288ef3562d70955ed26794f232175cc6d347c72`.
- Review page: https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Last-Trick-Larger-Cards-No-Heading-20261209.html
- Static diff verification: stripping the single appended style from the new review page yields **byte-for-byte identical** HTML to the prior approved review source. Source CSS likewise has an identical original prefix. New CSS contains 18 rules, all scoped to active Tarneeb only.
- GitHub Pages run: `48293963205` (verify successful conclusion before claiming deployed).
- **Not automatically accepted:** `PENDING_OWNER_VISUAL_REVIEW`. Do not merge the change or transfer it to other games without direct owner permission.
