# Game 45 — Tito (تيتو): FINAL_ACCEPTED_OFFLINE_WEB

**Verified gameplay source SHA:** `33068729fea6fac7441fd188f329069144dfc5c7`  
**Branch:** `feature/rules-audit-50-20261126`  
**Verification date:** 2026-12-01  
**Scope:** Local offline HTML against bots. Not a production certification of live four-human Jawaker gameplay.

## Official published references
- https://blog.jawaker.com/tito-rules/
- https://blog.jawaker.com/en/tito-rules-en/

## Corrected and tested mechanics
- Tito supersedes provisional Hukm/Sun purchase, no trump suit, Tito ranking and obligatory follow/beat behavior, fixed 32-card distribution and 8 tricks.
- Open-only double choices in Tito, special 500/600 declarations from four 9s/Jacks for buyer's team in the current local implementation, Kabout, rounding, 252 target, 130 break threshold (129-129 does not break buyer).
- Fixed pre-existing Tito four-kind legacy fixture to include buyer seat (file `test/jawaker-baloot-four-kind-correction.test.cjs`); the complete regression now passes.

## Same-SHA verified CI evidence

| Gate | Result | Evidence |
|---|---|---|
| Game45 focused independent oracle | PASS — **21/21 checks**, **500 full seeded matches**, 3,915 rounds, 31,320 tricks, 187,420 actions, 4,853 JSON restores | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46586776162 |
| Chromium real full web UI | PASS — two complete games and responsive/native localStorage checks | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46586776162 |
| Microsoft Edge real full web UI | PASS — two complete games and responsive/native localStorage checks | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46586776162 |
| Full project `npm test` | PASS — **1,007 of 1,007**, zero failures | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46586783264 |
| Security audit | PASS — no critical or high production findings | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46586783264 |
| Web preview and `npm run build:web` | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46586776069 |
| Chess independent regression and browsers | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46586776109 |

All **11 non-Windows** check-runs for `33068729fea6fac7441fd188f329069144dfc5c7` concluded **success**. Windows job was skipped intentionally.

## Known uncertainties / explicit exclusions
- **Special 500/600 projects:** local buying-partnership restriction is tested; the publicly available Jawaker rule article does not fully resolve whether opponents can also declare these. Thus published-rules parity for this nuance is **NOT independently proven**.
- Four-human online matchmaking, scoring against real opponents, production HTTPS/network behavior, remote sessions, Windows builds, physical-device UX, and undocumented Jawaker-specific mechanics are untested.
- `fullAccepted=false`; no claim of pixel-identical look or 100% Jawaker proprietary parity.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for the proven local web game source SHA `33068729fea6fac7441fd188f329069144dfc5c7` only. Game46 remains unaudited and is not implicitly accepted.
