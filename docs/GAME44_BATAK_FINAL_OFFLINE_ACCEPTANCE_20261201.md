# Game 44 — Batak (باتاك) | FINAL_ACCEPTED_OFFLINE_WEB

**Tested source SHA:** `a07e1950d245db617743232dd3985518299a94ea`  
**Branch:** `feature/rules-audit-50-20261126`  
**Verification date:** 2026-12-01  
**Scope:** Offline standalone HTML, human vs three bots. This does not certify four-human online play, Windows packaging, or proprietary undocumented Jawaker parity.

## Official rule source
- Jawaker official Batak İhale rules: https://blog.jawaker.com/en/batak-rules/  
  Note: the article is Turkish despite the `/en/` URL.

## Corrections implemented
- Randomized initial dealer and rightward dealer rotation.
- Correct follow-suit and overtake-highest behavior; compulsory trump when void where a trump exists.
- Dealer forced to bid four after four passes.
- Removed erroneous 10x scoring; contract team scores tricks won if successful, bid deducted on failure; a passed player taking zero tricks receives the bid penalty.

## Source-pinned test evidence

| Gate | Result | Evidence |
|---|---|---|
| Independent oracle | PASS — 500 complete five-round games; 177,237 actions; 2,500 rounds; 32,500 tricks; 5,500 JSON restore checkpoints; all four dealer seats sampled | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46536511046 |
| Batak rule regressions | PASS — forced dealer four, no re-entry after pass, score and overtake rules | Same focused run |
| Chromium | PASS — two complete five-round matches, 13 viewport sizes, 2 localStorage reloads per match | Same focused run |
| Microsoft Edge | PASS — two complete five-round matches, 13 viewport sizes, 2 localStorage reloads per match | Same focused run |
| Full `npm test` | PASS — **1,000/1,000**, zero failures | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46536517396 |
| Security audit | PASS | Same full regression run |
| Web build and offline HTML contract | PASS — 50 games, 460,053 bytes, no external JS/CSS/runtime requests | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46536511040 |
| Shared chess engine regression | PASS — independent chess rules and Chromium/Edge full-UI checks | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46536510895 |

All required non-Windows checks on source SHA `a07e1950d245db617743232dd3985518299a94ea` completed successfully; Windows was skipped by design. No failed or pending checks remained at final verification.

## Explicit exclusions
- Four-human online sessions, hosted HTTPS, external-network play, synchronization/reconnect, and production load/abuse testing.
- Physical mobile-device UX sign-off.
- 100% fidelity of the exact **Jawaker UI round-count choices**: the official published rule allows settings changes but does not specify which numeric choices appear in its app. The local UI offers 1, 3, 5, 10 with explicit user confirmation.
- A claim of 100% parity with proprietary or undocumented Jawaker behavior.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for source SHA `a07e1950d245db617743232dd3985518299a94ea` only. `fullAccepted=false` remains intentional.

## December 1 continuation — selectable round count

Source code/test SHA **`dae92ece2126a07e36474345bff39e98a0accc09`**, [focused Game44 workflow 46714549502](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46714549502).

The official Turkish article above explicitly says the default is **five rounds** and that this can be changed in settings. Previously `src/engines/auction.js` hard-coded `round>=5` at finish. The current engine uses `s.roundLimit??5` at the sole Batak endpoint, preserves the default, validates integer counts 1–20, and retains the setting in JSON save/resume.

The original `src/app.js` now exposes local selection of **1, 3, 5, or 10 rounds**, requires confirmation before replacing a saved game, shows the progress as `round / total`, and preserves the selected count after Restart. The concrete buttons are local design choices, *not* claims of pixel-for-pixel Jawaker settings parity.

- `test/game44-batak-configurable-rounds.test.cjs`: passed source-pinned engine+DOM tests for both selected and legacy saves, round endpoints, full hand conservation, confirmation/cancel and restart.
- Legacy Batak games without `roundLimit` still use 5.
- Existing 500 full five-round seeded independent rules tests and forced-four-bid regressions succeeded in the same workflow.
- Real **Edge** actual HTML: **5-round default** and **3-round selected** sessions both completed; 13 viewport sizes and browser-native localStorage reload checks passed.
- Real **Chromium** actual HTML: pending when this section was first authored; inspect the linked workflow and do not claim success if incomplete.
- 50-game standalone HTML download publication is separately gated by full all-repository tests, not this Game44-only success.

**Explicitly not certified:** entire Jawaker app appearance, its exact selectable round-count list, multiplayer infrastructure, real-device UX, and unpublished or proprietary mechanics. `fullAccepted=false` throughout the 50-game ledger.
