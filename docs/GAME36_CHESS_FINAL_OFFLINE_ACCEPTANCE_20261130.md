# Game 36 — Chess | FINAL_ACCEPTED_OFFLINE_WEB

**Scope:** Offline HTML/web game against published Jawaker chess rules. NOT public multiplayer, HTTPS deployment, Windows, or a claim of 100% parity with unpublished mechanics.

**Verified game-source SHA:** `47e2b152ed2ae55670af67aab70fbb37b7595ae1`  
**Branch:** `feature/rules-audit-50-20261126`  
**Acceptance date:** 2026-11-30

## Official references
- Arabic: https://blog.jawaker.com/chess-rules/
- English: https://blog.jawaker.com/en/chess-rules-en/

Verified published rules include two seats, 16 pieces each, white opening, legal moves, castling, en passant, all four promotion pieces, checkmate/stalemate, repetition, fifty moves, ten-minute per-seat timer, published insufficient-material flag-fall cases, resignation, and three draw-offer attempts.

## Same-SHA CI evidence
All eight non-Windows checks on **`47e2b152ed2ae55670af67aab70fbb37b7595ae1`** concluded **success**. Windows packaging check was **skipped** as requested; it is not an offline-web acceptance criterion.

| Check / evidence | Result | Link |
|---|---|---|
| Independently checked 500 complete seeded legal chess matches, 600-second timer and special end cases | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245612 |
| Independent python-chess move-by-move legal-state / winner oracle for 500 complete seeded games | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245785 |
| Real Chromium browser, complete DOM matches, 13 responsive viewports, native localStorage | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245612 |
| Real Edge browser, complete DOM matches, 13 responsive viewports, native localStorage | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245612 |
| `npm run build:web`, standalone HTML verification, and `npm test` | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245679 |
| Full regression `npm test` (938/938; 0 failures) and audit | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413253924 |
| Independent rules regression `npm test` (938/938; 0 failures) | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245612 |
| Independent Python oracle workflow regression `npm test` (938/938; 0 failures) | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245785 |

Browser evidence artifacts:
- Chromium: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245612/artifacts/15375697311
- Edge: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46413245612/artifacts/15374782908

## Regressions resolved
The previous failure in `test/ui.test.cjs` compared an exact 600000 ms initial clock value with a clock that had advanced by 1 ms. The test now freezes `Date.now()` inside only its VM sandbox. It does not alter the real-game clock or relax the rules validation. The fixes are tested above on the same source SHA.

## Unverified and explicitly deferred
- The local bot's draw-offer acceptance heuristic is a local implementation, not a published Jawaker bot policy (**UNVERIFIED**).
- Human-to-human agreement on draw requests, network turn synchronization, and real-time multiplayer clocks are outside offline bot acceptance (**DEFERRED**).
- HTTPS hosting, public external networks, load/abuse QA, online multiplayer, and Windows packaging (**DEFERRED**).
- Any undocumented Jawaker-specific interaction or style parity (**UNVERIFIED**). No proprietary Jawaker assets are copied.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for the code tree at `47e2b152ed2ae55670af67aab70fbb37b7595ae1` ONLY. `fullAccepted=false`. Games 37–50 remain untouched. No PR merge; no change to `main` or Windows. This report and machine-register update are documentation-only, and their bookkeeping commit must not be mistaken for a newly tested game-source SHA.
