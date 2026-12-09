# REJECTED BY OWNER — 2026-12-09

The owner directly ordered `لا رجعها زي ما كانت` (“No, return it to how it was”). This change request is **REJECTED_AND_REVERTED**. Brian MUST NOT reapply this design or treat it as an approved improvement. Approved game-01 baseline is the original `preview/Tarneeb-Cardbacks-By-Player-20261209.html`, unchanged. Both later review preview URLs now contain **identical bytes** to the original after rollback, and trial source CSS/JS files were restored to original blob SHAs. No main merge was made.

---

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
- **Status:** `REJECTED_AND_REVERTED`; original Tarneeb acceptance stays LOCKED and this proposed visual adjustment is not automatically approved.
- **Merge to main:** prohibited unless directly approved by owner.


## Follow-up owner feedback and correction

- Direct owner feedback: `لسى ما تعدلت` — previous v1 design **not accepted**.
- `REJECTED_AND_REVERTED` for v1 is superseded by the distinct v2 redesign below; do not count v1 as successful user acceptance.
- Owner change scope remains only last trick layout; all other original game approvals remain protected.
- **Current preview V2:** https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Last-Trick-Actual-Fix-V2-20261209.html
- **Current v2 source branch:** `fix/game01-last-trick-true-layout-v2-20261209`
- **Source change commit:** `ff85fe55bc72c85ff86d37586ade4ad53980dfc6`
- **V2 Pages new-file commit:** `d7c197652049b32b0191659e93df5a3eca86d459`
- **What changed:** truly separate four pale seat tiles inside a dark mini-table, compass-mapped true last-trick cards, gold winner, 2 themes, compact 320px mobile, unchanged actual HTML card data.
- **Status:** `V2_REJECTED_AND_REVERTED`. Pages publication succeeded in GitHub Actions (run `48291586021`). Automated browser screenshot test has been added on the development branch, but do not claim it passed unless there is a successful run.
- Neither V1 nor V2 changes may be merged to `main` or replace the approved Tarneeb baseline without owner acceptance.
