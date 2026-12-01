# Game 04 / 50 — Trix Complex, current-source HTML regression gate

Date: 2026-12-01. Scope: **current offline HTML vs bots** only, not hosted multiplayer or exact Jawaker parity.

## Reproducible green gate

- **Tested source SHA:** `dcc3c8037f195c7ad738cf62cdfb252c836b5e97`.
- **New automated workflow:** [Game 04 — Current HTML Trix Complex Rules and Browsers](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46706729231).
- **Result:** all three jobs **SUCCESS** — `independent-rules`, `chromium-browser`, `edge-browser`.
- **Independent Node oracle:** 500 complete randomized Trix Complex matches, with legal-move, scoring, doubling, draw and closed-doubling regressions.
- **Current bundle:** each browser job ran `npm run build:web` and checked **`dist/Fattet-L3bet.html` from the tested commit**. This does not reuse the November pinned HTML artifact.
- **Real Chromium:** four complete HTML matches (**4/4 PASS**), including sequence-before-complex; 13 responsive viewports (**13/13 PASS**), native save/reload/resume, zero `pageerror` entries.
- **Real Microsoft Edge:** same four complete HTML matches (**4/4 PASS**), the same 13 viewports, native save/reload/resume, zero `pageerror` entries.
- **Both browsers:** hidden H13 doubling selection, saved unrevealed state, reload, correctly revealed owner and 13-trick independently checked full complex contract (**PASS**).
- Browser logs explicitly concluded `PASS: 4 complete matches (including sequence-first), 13 viewports, native browser storage/reload` and `PASS: real browser nonempty hidden H13 doubling, reload, reveal, complete complex contract` for each browser.

## Why this gate was added

The prior `trix-complex-final-cross-browser.yml` and scripts targeted a pinned HTML from November 29. The gate now supports `QA_HTML_PATH=dist/Fattet-L3bet.html` to exercise the **currently built** game. Without that variable, the historically pinned test still checks its original exact source snapshot.

The older branch-wide cleanup job could cancel unrelated long-running game-browser checks after an unrelated commit. It is now limited to obsolete **Chess 36** runs and relevant chess source changes. This run is the proof that the new Game 04 gate can complete on its own SHA.

## Approval boundary

This confirms the **latest Game 04 local-web implementation** passed the specified real-browser and rules regression suite on the pinned SHA. It does **not** prove 100% undocumented Jawaker behavior, four real remote humans, external HTTPS, full visual approval on the user's device, or the final 50-game competitive release.

All 50 `fullAccepted` flags remain false. No `main` merge and no Windows modifications are part of this change.
