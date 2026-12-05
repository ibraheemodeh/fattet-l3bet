# Game 43 — Seven of Diamonds (سبعة الديمن) | FINAL_ACCEPTED_OFFLINE_WEB

**Scope:** Original standalone web HTML, human-versus-bots. Not public Jawaker multiplayer, Windows, or a claim of undisclosed proprietary behavior parity.  
**Tested source SHA:** `404fafe6b6db4489581fb64de29eeb160a5c6a99`  
**Branch:** `feature/rules-audit-50-20261126`  
**Verified:** 2026-12-01.

## Published rule sources
- Arabic: https://blog.jawaker.com/7diamonds-rules/
- English: https://blog.jawaker.com/en/7diamonds-rules-en/

## Corrected behavior and rule coverage
- Renamed catalog title from «بنت السبعة» to official «سبعة الديمن»; initial dealer is randomly chosen, then dealer rotates by one player after each round.
- Four seats / two opposite partnerships, 32 cards (7–A), eight per player. 7♦ opens, legal play mandatory (otherwise pass).
- Double/triple bidding, 20 per remaining Ace, 10 per J/Q/K in losing team, 200 for going out on a seven, winner is first team to reach 500.
- One-card announcement surfaced; no unverified penalty for omission was invented.

## Source-pinned CI evidence

| Gate | Verified result | Workflow |
|---|---|---|
| Independent Game43 oracle | PASS — 500 completed seeded games, 318,795 actions, 8,127 scored rounds, 7,160 JSON restore checkpoints, 208 seven-out bonuses, all first dealer seats covered | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46533902184 |
| Chromium real HTML | PASS — two complete matches, 13 viewport sizes, native localStorage reloaded twice per match, no page errors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46533902184 |
| Microsoft Edge real HTML | PASS — two complete matches, 13 viewport sizes, native localStorage reloaded twice per match, no page errors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46533902184 |
| Full `npm test` | PASS — **996/996** tests, zero failures | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46533915042 |
| Dependency audit | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46533915042 |
| `npm run build:web` and tested offline HTML publication | PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46533902015 |
| Other source-triggered focused gates (36–42) | PASS on same SHA | https://github.com/ibraheemodeh/fattet-l3bet/commit/404fafe6b6db4489581fb64de29eeb160a5c6a99 |

All non-Windows checks for gameplay source SHA `404fafe6b6db4489581fb64de29eeb160a5c6a99` concluded SUCCESS; Windows was SKIPPED by design. There were no queued/running branch workflows when final status was checked.

## Explicitly not accepted
- Real four-human sessions, remote synchronization, hosted HTTPS, external networks, production abuse/load testing, and Windows packaging.
- Final physical-device UX sign-off and a claim of 100% parity with undocumented Jawaker behavior.
- `fullAccepted=false` remains enforced. Offline-web gates only.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for source SHA `404fafe6b6db4489581fb64de29eeb160a5c6a99` only. This documentation update is not a replacement for or rerun of the recorded gameplay SHA and does not imply certification of game 44.
