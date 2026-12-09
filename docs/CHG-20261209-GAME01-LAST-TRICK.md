# CHG-20261209-GAME01-LAST-TRICK — Brian change record

- **Game:** GAME-01 Tarneeb (already owner-approved/LOCKED).
- **Direct owner instruction (Arabic, exact):** `اخر لمه نسقها منيح`.
- **Authorized scope:** polish ONLY the four-card last-completed-trick visual panel; preserve card-to-seat mapping, show true played cards and names, mark the winning card subtly, keep upper-right location; use a responsive design and both approved themes.
- **Forbidden scope:** no changes to Tarneeb rules, score, bidding, 30-second ring, opponent hands, position of real seats, other game modules, active trick, approved card art, or existing Pages previews.
- **Baseline source branch:** `preview/game01-backs-by-player-review-20261209`.
- **Baseline source file SHA:** `08026b525ab2a0ebc1305b6616fc035385984f9a`.
- **Patch branch:** `feature/game01-last-trick-polish-20261209`.
- **Patch source commit:** `305dd0ce5fc33fce4b743d2974c6f63e3f5b72fc`.
- **Changed source file:** `src/game01-owner-layout.css` (Tarneeb-only selectors).
- **Review URL:** https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Last-Trick-Polished-20261209.html
- **Review preview-only Pages commit:** `b384f6fec33b8014db1d252ebc86d9708e5bb327` in `gh-pages`, new path only; previous preview retained.
- **Static verification:** new CSS has 24 scoped rules, all selectors limited to `data-active-game="tarneeb"`; HTML is the original preview plus only injected CSS and two whitespace newlines, keeping engine and render script unchanged.
- **Visual/interactive test:** **NOT YET COMPLETED** by owner; do not claim actual browser screenshot tests or owner acceptance.
- **Status:** `PENDING_OWNER_VISUAL_REVIEW`; original Tarneeb acceptance stays LOCKED and this proposed visual adjustment is not automatically approved.
- **Merge to main:** prohibited unless directly approved by owner.
