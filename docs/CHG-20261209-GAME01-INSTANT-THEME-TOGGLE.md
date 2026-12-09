# CHG-20261209-GAME01-INSTANT-THEME-TOGGLE — Brian review

**Direct owner request:** `الان بس اضغط على الثيم يتبدل عطول لانه مو موجود الا ثيمين`.

**Approved GAME-01 Tarneeb is locked.** Owner authorized ONLY a one-click room-theme toggle for Tarneeb; all other game layouts and theme pickers must remain unchanged. No auto-approval of the revised build or merge to main.

## Exact change
- Previous Tarneeb "ثيم N" button `data-action="room-themes"` opened a 2-option dialog.
- For **active game Tarneeb only**, clicking immediately sets next room theme to `1` when current is `2`, else `2`, updates `document.body.dataset.roomTheme` for immediate CSS switch, updates button label and accessibility label, and saves user preference.
- Intentionally **does not call `render()`**, which otherwise clears/restarts scheduler timeouts and redraws the table. The same 30-second turn clock and gameplay continue.
- Other games still show the existing theme selection dialog without modifications.

## Evidence / scope
- Source branch `feature/game01-one-click-theme-toggle-20261209`, from `feature/game01-seat-anchored-opponent-cards-20261209`.
- Only changed source file: `src/app.js` (one existing `switch` case expression), commit `2e7a969c85dab7d27a3cc1a78b319cb81647e820`.
- Review-only HTML `gh-pages/preview/Tarneeb-Instant-Theme-Toggle-20261209.html` commit `361eda78cbf2072c0f120e9b4228023fbea1ea77`.
- Public review: https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Instant-Theme-Toggle-20261209.html
- Static exact diff: remove the new switch case and restore the old switch case => byte-for-byte identical previous preview; all previous seat/fan and last-trick changes preserved.
- Behavior tests via isolated real `switch` case: Tarneeb 1->2->1, saved twice, changed body theme immediately, dialog never opened, render never called, PASS. `trix-complex` test still opened previous dialog twice and did not change data immediately, PASS.
- The true full-game visual test remains `PENDING_OWNER_VISUAL_REVIEW`; do not merge to `main` or change approval/locked state without owner saying so.
