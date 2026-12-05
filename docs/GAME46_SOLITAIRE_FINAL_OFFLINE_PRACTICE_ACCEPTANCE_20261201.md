# Game 46 — Solitaire (سوليتير) | FINAL_ACCEPTED_OFFLINE_WEB

**Previously accepted scope:** the original single-player four-minute offline timed training. **New additional prototype:** an optional local two-seat (human vs CPU) four-minute score race, on separate decks, with a provisional openly disclosed score formula. Neither mode is Jawaker's actual online two-human competitive game or Solitaire Solo.
**Tested game-source SHA:** `0908cf9b1e581940b48b49ed4c67b1be1492ee26`
**Branch:** `feature/rules-audit-50-20261126`
**Verified date:** 2026-12-01

## Official published rules
- Arabic: https://blog.jawaker.com/solitaire-rules/
- English: https://blog.jawaker.com/en/solitaire-rules-en/
- Distinct game: Solitaire Solo, 15-minute/level-specific mode: https://blog.jawaker.com/solitaire-solo/

## Verified implementation
- Standard 52 unique cards; 7 tableau columns with 1–7 cards and one face-up card initially; stock 24.
- Draw 3, only waste top movable; alternating-color descending tableau, King-only empty column; same-suit foundations Ace through King.
- Three stock recycles without penalty; fourth and later incurs 20 penalty; reversible card moves while time cannot be rewound.
- Four-minute absolute wall-clock deadline persisted through JSON/localStorage. A timeout is NOT a solved hand and cannot be undone to restart play.
- A documented CSS fix restores absolute card placement, prevents lower tableau cards crossing into action controls at 13 viewport sizes.
- Two full HTML timed practice sessions per browser with two reloads per session, no browser errors.

## Exact source-pinned CI evidence

| Check | Result | Evidence |
|---|---|---|
| Independent 500 timed training session oracle | PASS — 500 sessions completed: **496 timeouts / 4 solved**, 79,909 actions, 4,494 undos, 2,997 saved-state restores, 10,750 stock recycles, 271,819 legal move checks | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46589596670 |
| Chromium | PASS — two complete four-minute sessions, 13 viewport sizes, native localStorage reloads, screenshots | Same focused run |
| Edge | PASS — two complete four-minute sessions, 13 viewport sizes, native localStorage reloads, screenshots | Same focused run |
| Full `npm test` | PASS — **1,011 / 1,011**, zero failing tests | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46589602640 |
| Security audit | PASS | Same general run |
| Offline standalone HTML build and tested web preview | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46589596772 |
| Independent Chess and shared regression | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46589596725 |

All **14 non-Windows checks** associated with source SHA `0908cf9b1e581940b48b49ed4c67b1be1492ee26` concluded SUCCESS; Windows packaging was SKIPPED as requested.

## Explicit exclusions
- Official two-human competitive mode: actual remote matchmaking, signed server scoring, authoritative timer, reconnect, and Jawaker's undisclosed official move/bonus point formulas. The new local CPU prototype supports comparison/submission/bonus with a disclosed **provisional local formula only**.
- Solitaire Solo's 15-minute/level-specific scoring and move limits.
- Physical mobile UX sign-off, production HTTPS / network / cross-device reconnect, Windows, and unverified proprietary Jawaker details.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` means the implemented offline single-player training mode only; `fullAccepted=false`. This documentation commit is not a newly tested game-source SHA, and game47 remains unaccepted.


## December 1 — implemented two-seat Solitaire local CPU race (separate from historical solo gate)

**Public official basis:** Arabic and English rules describe two players, 52 cards for each, 4 minutes, foundation game, stock recycling and early score submission. Neither public article gives a complete independent numerical table of official move points or exact time-bonus calculations; no claim of exact Jawaker scores is made.

- New `src/engines/solitaire-race.js` uses two isolated Solitaire deck/stock/tableau/foundation states, one shared four-minute deadline, independently submitted or timed-out results, and a basic non-cheating offline CPU. `src/app.js` exposes a confirmed opt-in race and a return to the existing solo mode, with localStorage/restart and a score/time display.
- **LOCAL score model, not Jawaker:** +10 per foundation card, minus published existing stock recycle penalty after three free passes, plus a **progress-weighted provisional time bonus**: `floor(secondsRemaining * foundationCards / 52)` on early submission. Without foundation progress, there is zero time reward. This arithmetic is a local invention and NOT Jawaker's official scoring.
- 120 independent seeded complete 4-minute engine sessions, 52-card conservation per competitor, rejection/termination guards, separate scores, submission, undo, bot play, and 3 local DOM tests included.
- Source SHA `627327406c721b139a72ece4b61a2cdc5c1032f3`: [focused Node + Chromium + Edge CI 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46669114392). New two-seat race executed two complete real-browser sessions per browser, 13 viewport widths, CPU actions, reload and match result. The original timed solo mode remains covered in the same workflow.
- Responsive scoreboard and redundant-button UI polish at SHA `5930f7d0298aba379a2d431054cd8350be1e40d6`: [focused local race and legacy practice CI 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46669604420), with 120 seeded full four-minute local CPU simulations, real Chromium/Edge sessions, 13 viewports and DOM regression. This is focused evidence only; full new-HEAD `npm test` and published HTML may have different completion times.

**Remaining blocks for full acceptance:**
1. Observe and compare real Jawaker competitive Solitaire on two real accounts and verify each published and unpublished move/point/undo/bonus behavior. Do not treat local proxy scores as official.
2. Complete real human-vs-human online sessions, synchronized timer, authenticated/private move states and recovery across disconnects.
3. Verify physical phone UI/accessibility and match results under production security and load checks.

**Full status remains `fullAccepted=false`.** The original solo mode remains locally accepted, and the new local CPU mode is separately tested, not official multiplayer parity.

## December 1 local-score anti-exploit correction
- The prior CPU-race proxy granted all remaining time seconds even if a player submitted instantly with zero completed foundation cards, allowing no-play wins.
- The revised local-only rule scales time bonus by `foundationCards/52` and awards zero for a no-progress submission. **It is not verified Jawaker scoring.**
- Regression tests for early submission and 53 foundation counts were added. The previous source-pinned CI does not apply to changed scoring: await the new source SHA tests.
