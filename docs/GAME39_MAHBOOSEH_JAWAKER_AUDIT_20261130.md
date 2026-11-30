# Game 39 — Mahbooseh official Jawaker rules audit (FINAL_ACCEPTED_OFFLINE_WEB)
Source Arabic: https://blog.jawaker.com/mahboseh-rules/
Source English: https://blog.jawaker.com/en/mahboseh-rules-en/
Important historical official higher-die correction: https://blog.jawaker.com/tawla-fix/

**Code changes:** single-die opening contest with tie rerolls; block bearing off while a player's checker is trapped in home; exact last opposing starting checker holding rule rather than treating any pinned start as terminal. Displays official initial dice comparison in offline board view. Shared Shesh-Besh and Tawla31 engines should not change behavior.

**Verified focused CI:** Source `e278178c747058118a345522fbf3caaaa3cf0c64`: 8/8 Game39 tests PASS, 500 full games with 120,414 actions and 4,127 save/recovery checkpoints, original full DOM matches (2 Chromium + 2 Edge), 13 screen sizes, original localStorage and zero JS errors. Focused run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46493001949. Full `npm test`, build and preview run links: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46495171173 and https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46495156217. Detailed source-pinned report: [GAME39_MAHBOOSEH_FINAL_OFFLINE_ACCEPTANCE_20261130.md](GAME39_MAHBOOSEH_FINAL_OFFLINE_ACCEPTANCE_20261130.md).

**Unverified and deferred:** Official rules do not define existing 200-stall-turn emergency draw; this local failsafe is not claimed as Jawaker policy. Remote online play, Windows, undisclosed bot strategy, UX details and exact proprietary assets deferred. No final approval until PASS proof on all required gates.
