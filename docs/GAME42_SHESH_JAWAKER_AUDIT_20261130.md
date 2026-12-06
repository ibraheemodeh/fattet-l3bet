# Game 42 — Shesh Besh (شيش بيش) official Jawaker audit — FINAL_ACCEPTED_OFFLINE_WEB
Published Arabic: https://blog.jawaker.com/sheeshbeesh-rules/
Published English: https://blog.jawaker.com/en/sheeshbeesh-rules-en/
Scope: Original standalone offline HTML vs computer; two players and published gameplay mechanics only.

## Rule-by-rule checkpoints
- 24 points; 15 checkers each; initial 2/5/3/5 placement on points and opposite perspective.
- One die per player for opening initiative; higher goes first; ties rerolled, then starting player rolls two dice.
- Two dice may move different checkers or one checker consecutively; doubles grant four individual die moves.
- Cannot move onto a point containing >=2 opposing checkers; one opposing checker can be hit to the bar.
- A player with checkers on the bar MUST attempt their reentry first, cannot move remaining board checkers until reentered.
- Bearing off only after ALL 15 checkers reached last quarter; exact die or larger when no farther checker; bearing off is optional (home internal legal moves remain possible).
- Win on 15 checkers borne off; localStorage save/restore.

## Implementation delta
- **Fixed** Shesh fixed-first-seat bug: `src/engines/backgammon.js` now runs the official one-die-per-player contest and tied rerolls for shesh, mahbooseh and tawla31.
- Exposed documented starting contest on actual board UI via `.shesh-opening`.
- Shared module is NOT modified for hitting, movement, bar entry or bearing off until source-pinned independent tests confirm correctness.

## Source-pinned focused acceptance
- Game42 independent Node suite: 8/8 PASS, 500 complete seeded legal matches, 177,318 actions, 5,131 JSON restores, opening seat balance 250/250.
- Real original standalone HTML human-vs-bot matches: two complete in Chromium and two complete in Microsoft Edge, 13 viewports with no JS errors and native saved/reloaded game.
- Focused GitHub run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46506681696
- Full regression/audit: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46507580553
- Tested HTML preview/export: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46507571441
- Detailed evidence: [GAME42_SHESH_FINAL_OFFLINE_ACCEPTANCE_20261130.md](GAME42_SHESH_FINAL_OFFLINE_ACCEPTANCE_20261130.md)

## Gates pending
- 500 complete deterministic legally played matches and independent edge goldens (`test/game42-shesh-500-seeded-independent-oracle.test.cjs`).
- Actual Chromium + Edge each completes 2 original standalone HTML games including 13 viewport sizes and native save/resume with no JS errors.
- Full `npm test`, dependency audit, `npm run build:web` and published tested offline preview on same source SHA.
- Decision: `FINAL_ACCEPTED_OFFLINE_WEB` after all required gates SUCCESS, `fullAccepted=false`. 43–50 not yet audited.

**Explicit exclusions:** no 100% match with unpublished Jawaker details, online rooms, external HTTPS network, doubling cube, proprietary visual assets, Windows or production signoff.
