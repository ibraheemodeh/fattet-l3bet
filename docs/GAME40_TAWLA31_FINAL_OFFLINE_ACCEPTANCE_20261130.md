# Game 40 — Tawla31 (طاولة ٣١) | FINAL_ACCEPTED_OFFLINE_WEB
**Scope:** Local standalone HTML/web human versus computer; published Jawaker gameplay subset, **not a claim of complete undisclosed Jawaker rules parity**.
**Game code SHA:** `3e707042d6bf3b558d075e7c04f4f432fa8c1ea6`
**Branch:** `feature/rules-audit-50-20261126`
**Acceptance date:** 2026-11-30

## Official sources
- Arabic: https://blog.jawaker.com/31-rules/
- English: https://blog.jawaker.com/en/31-rules-en/

## Verified local behavior
- 24 points, 15 checkers per player, opposite opening corners, both move in same direction; no hitting, a single opposing piece blocks destination.
- Single die rolled for each player to select first turn, ties reroll; `openingRolls` and `startTurn` shown in HTML and serialized in localStorage.
- First checker must reach opposing half (progress >=12) before other head checkers can leave.
- Previously implemented 4-occupied-point restriction was not in the official public Tawla31 article; fifth distinct point in opposing half is now legal.
- Two separate dice or sum via legal sequences; doubles yield four steps, use maximum available dice, prefer larger if only one move legal.
- Bearing off only after all 15 are in final 6-point quarter, exact die or oversized farthest checker, winning when off reaches 15.
- State and stone conservation on both players' 15 pieces during full matches and across native JSON restore.

## GitHub CI evidence
| Check | Verified outcome | Run |
|---|---|---|
| Focused independent rules and 500 complete seeded matches | 9/9 PASS; 151,978 actions; 4,352 save/recovery checkpoints; opening seat counts 255/245 | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269059 |
| Chromium original HTML, 2 full human-vs-bot games, 13 viewport widths | PASS; no page errors, native localStorage resume | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269059 |
| Microsoft Edge original HTML, 2 full games, 13 viewports | PASS; no page errors, native localStorage resume | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269059 |
| Project-wide `npm test` and dependency audit | SUCCESS; 979/979 npm tests, audit PASS; Windows skipped | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498287910 |
| Standalone `npm run build:web`, `npm test`, HTML preview publish | SUCCESS; 979/979 tests, 458,033 bytes self-contained offline HTML | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269190 |

## Screenshot artifacts
- Chromium: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269059/artifacts/15414108782
- Edge: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269059/artifacts/15416385108

## Additional source-level exercise — not CI
500 further full matches with seeds 501–1000 passed in isolated JavaScript against the exact game source, with 151,496 actions, 2,586 JSON restores and 15 pieces conserved per side. Combined with 500 CI games, 1,000 full seeded games were exercised; no rare six-point closure was encountered in these tests and that case remains unverified.

## Fixed QA fixture
The first source commit `89e7a34800479f376f1f6fe25a561accf47e37e5` ran the original 500 games and original Chromium/Edge successfully, but one specialized test fixture incorrectly tried moving a stone **within** the opponent half while expecting a fifth occupied point. It was corrected at `3e707042d6bf3b558d075e7c04f4f432fa8c1ea6` to move from outside the zone to inside, while preserving 15-stone conservation; no gameplay source files were changed. All 9 focused tests then passed.

## Shared backgammon engine regression (outside CI)
The exact Tawla31 source was also exercised against 100 full Shesh-Besh matches (34,663 actions) and 100 full Mahbooseh matches (23,979 actions), all PASS with checker conservation. These stress exercises are separate from `npm test` and are not counted as focused Tawla31 CI.

## Explicit limitations
- Jawaker's article says rare closure of the six initial points can end a game but does not provide an unambiguous winner/outcome and precise trigger. **That rare rule is not accepted as implemented**, and no outcome was invented.
- The official Jawaker blog describes a winner by bearing off all pieces; it does not establish tournament accumulation to exactly 31 as a requirement in this documented version. No unsupported 31-point series claimed.
- The existing 200-stalled-turn local draw is a fail-safe, not a sourced official rule.
- Hosted multiplayer, user-to-user rooms, HTTPS, reconnect, production QA, human UX sign-off, proprietary assets, and Windows remain deferred.
- `fullAccepted=false`. Only locally evidenced web/offline subset is accepted.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` on source SHA `3e707042d6bf3b558d075e7c04f4f432fa8c1ea6`, after independently verifying focused Game40 CI, 979/979 full project tests, audit and preview all concluded SUCCESS. Games 41–50 remain unaccepted. Do not merge into `main`.

## Published offline HTML
Branch `rules-audit-preview`, preview commit `76610cdfe26ede5637517b63b2cd050e0f2925a1`. The `Fattet-L3bet.html` asset is 458,033 bytes and its HTML contract has no external JS/CSS/runtime dependencies. Preview run https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46498269190; user preview file https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html.
