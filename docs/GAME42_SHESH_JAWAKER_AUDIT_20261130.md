# Game 42 — Shesh Besh (شيش بيش) official Jawaker audit — IN_PROGRESS_OFFLINE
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

## Gates pending
- 500 complete deterministic legally played matches and independent edge goldens (`test/game42-shesh-500-seeded-independent-oracle.test.cjs`).
- Actual Chromium + Edge each completes 2 original standalone HTML games including 13 viewport sizes and native save/resume with no JS errors.
- Full `npm test`, dependency audit, `npm run build:web` and published tested offline preview on same source SHA.
- No final acceptance until all required gates conclude SUCCESS.

**Explicit exclusions:** no 100% match with unpublished Jawaker details, online rooms, external HTTPS network, doubling cube, proprietary visual assets, Windows or production signoff.
