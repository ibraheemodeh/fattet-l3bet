# Game 39 — Mahbooseh official Jawaker rules audit (IN_PROGRESS_OFFLINE)
Source Arabic: https://blog.jawaker.com/mahboseh-rules/
Source English: https://blog.jawaker.com/en/mahboseh-rules-en/
Important historical official higher-die correction: https://blog.jawaker.com/tawla-fix/

**Code changes:** single-die opening contest with tie rerolls; block bearing off while a player's checker is trapped in home; exact last opposing starting checker holding rule rather than treating any pinned start as terminal. Displays official initial dice comparison in offline board view. Shared Shesh-Besh and Tawla31 engines should not change behavior.

**Verification plan:** 500 seeded complete Mahbooseh games plus official special-case goldens and browser localStorage UI. Two full original HTML games in Chromium and Edge, 13 viewport sizes, original actual DOM choices, no runtime errors; full npm test and web preview on same source SHA.

**Unverified and deferred:** Official rules do not define existing 200-stall-turn emergency draw; this local failsafe is not claimed as Jawaker policy. Remote online play, Windows, undisclosed bot strategy, UX details and exact proprietary assets deferred. No final approval until PASS proof on all required gates.
