# Trix doubling visibility — actual HTML fix and unresolved Jawaker variant mapping

**Date:** 2026-12-01. **Branch:** `feature/rules-audit-50-20261126`. This is an offline-browser validation note, **not full Jawaker parity approval**.

## Published primary sources

- [Jawaker Trix rules (2020)](https://blog.jawaker.com/trix-rules/): a holder of the heart King or a Queen may double the card **by revealing it** to the other players.
- [Jawaker Closed Doubling announcement (2025-11-14)](https://blog.jawaker.com/en/closed-doubling-en/): a newer **Closed Doubling** setting for the Trix family conceals doubled cards until the round begins.
- The announcement does **not enumerate every game variant** or distinguish Trix Partnership from Trix Complex Partnership. Do **not** infer an exact current Jawaker per-variant setting from the old rules article.

## Actual implemented fix

The underlying `src/engines/trix.js` already tracks `s.doubles` (public/revealed cards), `s.pendingDoubles` (closed selections), and `s.closedDoubling`. Previously `src/app.js` **did not display the owner/card announcements from `s.doubles`** in its Trix gameplay UI, so players could not clearly tell which cards had been doubled.

- `src/app.js`: `trixDoubleAnnouncements(s)` now displays the **card and declaring player**. When `closedDoubling` is enabled, the announcement is hidden during the `double` phase and revealed only after the phase advances to play, using `s.doubles` (never `pendingDoubles`).
- `src/styles.css`: responsive wrap and legible public notices without horizontal page overflow.
- `scripts/qa/game06_trix_partner_open_doubling_browser_gate.py`: tests real open King/Queen announcements in DOM immediately after selection and again after saved-state reload, plus independent per-trick scoring.
- `scripts/qa/game05_partner_nonzero_doubling_browser_gate.py` and `scripts/qa/trix_real_doubling_browser_gate.py`: test **no early DOM exposure** of a closed doubled King, followed by visible reveal when bidding completes.
- Related GitHub workflows for games 04–06 test source-built `dist/Fattet-L3bet.html` in Chromium and Edge; games 05/06 additionally trigger automatically on relevant source and test changes.

## Verified / unverified boundaries

- **Verified in repository logic:** the current settings are closed for `trix-complex` (04) and `trix-complex-partner` (05), open for `trix-partner` (06). Tests are run on named commits; their CI results must be read before claiming latest-build PASS.
- **UNVERIFIED against the latest Jawaker client:** whether the 2025 closed-doubling mode is required/default/optional for each of `trix`, `trix-partner`, `trix-complex`, `trix-complex-partner`. Do not label the current 06 **open** default as 100% Jawaker-identical without client comparison.
- **Pending independent client comparison:** for each variant record the current Jawaker doubling-selection behavior, reveal timing, whether all seats are shown the same information, and the resulting scoring; capture a rule citation and practical test evidence before changing any default.
- **Release restriction remains unchanged:** 0/50 fully accepted for all Jawaker modes; `main` remains untouched; no Windows change.

## Focused current-build CI

- [Game 04 browser + 500-match oracle](https://github.com/ibraheemodeh/fattet-l3bet/actions/workflows/game04-trix-complex-current-offline-acceptance.yml)
- [Game 05 closed doubling + partner oracles](https://github.com/ibraheemodeh/fattet-l3bet/actions/workflows/game05-partner-offline-acceptance.yml)
- [Game 06 open doubling + partner oracles](https://github.com/ibraheemodeh/fattet-l3bet/actions/workflows/game06-trix-partner-offline-acceptance.yml)
