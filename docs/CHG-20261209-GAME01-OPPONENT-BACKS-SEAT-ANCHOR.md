# CHG-20261209-GAME01-OPPONENT-BACKS-SEAT-ANCHOR — Brian review

Owner command (Arabic): `الان ليش ورق كل لاعب مو قدام لاعب نفسه نسق اماكن لاعبين والورق يكون قدامهم`. Owner follow-up: `يلا اشوف النسخه`.

**Scope approved for trial only**: Tarneeb/GAME-01 opponent card-BACK positions and player-seat association. Game is already fully approved and LOCKED. No other change may be inferred.

**Found root cause:** Original `mobileOpponentFans(s)` rendered all opponents' backs as siblings of the player's DOM; CSS placed them at fixed independent coordinates, detached from individual player positions on different viewport sizes.

**Implementation**:
- New branch `feature/game01-seat-anchored-opponent-cards-20261209` from `feature/game01-last-trick-larger-no-heading-20261209`.
- `src/app.js`: add optional `onlySeat` argument for the same source hand-count renderer; for Tarneeb only, render its specific fan within `player(s,p)` and suppress former floating fan siblings; all other games retain their original shared rendering, card counts and logic.
- `src/game01-owner-layout.css`: only Tarneeb-specific selectors; top player's face-DOWN backs appear below that player's name; right player's backs appear to their LEFT toward the felt; left player's backs appear to their RIGHT; the user's own hand remains unchanged. All fan coordinates are now relative to their own player element, not independent table origin.
- Existing last-trick UI (larger cards, no last-trick heading/winner title), scoreboard, bid/trump indicators, current turn 30-second timer, themes, game rules, secret card faces, and `main` unchanged.
- New preview: https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Players-Cards-Aligned-20261209.html
- Source commits: app `a549ccb6ecfbe2d64e7dd5472cf5f0684148193f`, stylesheet `07acb1fb7698c9bbcb9fdcb26dd2f2b27cab1ea5`; preview file `04bd191e1068d0a3be30d8f07dc27b4ec78811a1`.
- Static regression: app was confirmed to differ from previous source by **exactly four intentional string transformations**; CSS appended only. Inline standalone preview remains the previous preview plus the same four transformations and CSS only.
- Behavior helper check: seat 1, seat 2 and seat 3 each render 13 face-down cards attached only to own seat, counts update correctly to 4/10/0 and old unfiltered shared renderer still returns all three for other games. **PASS**.
- **Testing limit**: direct human browser visual acceptance still pending; do not label this change approved or merge to main without explicit owner approval.

Status: `PENDING_OWNER_VISUAL_REVIEW`.
