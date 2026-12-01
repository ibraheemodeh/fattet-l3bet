# Game 46 — Solitaire (سوليتير) | FINAL_ACCEPTED_OFFLINE_WEB

**Scope is strictly single-player 4-minute offline timed training.** This is not Jawaker's official two-person score-based competition and not Solitaire Solo.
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
- Four-minute official two-human competitive mode: online matchmaking, score comparison, victory based on score, game-finish submission and time bonus.
- Solitaire Solo's 15-minute/level-specific scoring and move limits.
- Physical mobile UX sign-off, production HTTPS / network / cross-device reconnect, Windows, and unverified proprietary Jawaker details.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` means the implemented offline single-player training mode only; `fullAccepted=false`. This documentation commit is not a newly tested game-source SHA, and game47 remains unaccepted.
