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
- Non-default round-count configuration.
- A claim of 100% parity with proprietary or undocumented Jawaker behavior.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for source SHA `a07e1950d245db617743232dd3985518299a94ea` only. `fullAccepted=false` remains intentional.
