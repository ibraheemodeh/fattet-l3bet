# CHG-20261209-GAME01-LAST-TRICK-CARD-FACE — Brian owner review

- **Latest direct owner order:** `لا رجعها زي ما كانت وخلي شكل الورقه في اخر لمه مقبول`.
- **Owner instruction interpretation:** Restore the original last-trick UI layout and styling **exactly as before V1/V2** (source: `preview/game01-backs-by-player-review-20261209`, preview: `gh-pages/preview/Tarneeb-Cardbacks-By-Player-20261209.html`), then improve only the face/legibility of the **real four played cards** displayed in the original last-trick panel.
- **Game:** GAME-01 Tarneeb (owner-approved/LOCKED). This direct change order allows *only* the scoped card-face repair.
- **No effect** on scoreboard, original 3x3 compass player positions, player names, last-trick top-right location, empty placeholder, bidding, scoring, dealer, trump, timer, audio, themes, opponent hands, other games or any game engine.
- **Root visual fault:** generic clean-deck CSS used a 39px symbol on mobile even inside a 33×46px last-trick card. Reduced face typography inside this precise component to readable proportions, kept approved card art style (rank in corner, suit in center), and adjusted card size slightly to 40×53 desktop / 35×49 mobile.
- **Source change only:** `src/game01-owner-layout.css` on `feature/game01-last-trick-card-face-20261209`; commit `2f314ba94905c27ae2c075d09b877279dc0c71d0`.
- **Review URL:** https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Original-Last-Trick-Cards-20261209.html
- **Pages review commit:** `f0325dc0d54d38603573d94eb4347883552ea9b0`.
- **Static regression:** original HTML restored exactly after removal of only one appended style; earlier V1 and V2 styles, V2 pending-copy markup absent; no JavaScript changes. Original source CSS remains unchanged except appended Tarneeb-only last-trick playing-card overrides.
- **Test limit:** rendering of real after-first-trick cards requires running at least one actual hand. No automated end-to-end gameplay test claimed.
- **Owner approval:** `PENDING_OWNER_VISUAL_REVIEW`; existing general Tarneeb approval stays LOCKED, but this visual modification is not approved until owner says so.
- **Merge to main:** none; keep main unchanged.
