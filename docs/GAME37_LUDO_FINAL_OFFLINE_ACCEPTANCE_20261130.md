# Game 37 — Ludo | FINAL_ACCEPTED_OFFLINE_WEB
**Scope:** Offline standalone HTML/web against publicly documented Jawaker Ludo rules. This is NOT public multiplayer, Windows, or 100% parity with unpublished behavior.
**Verified game-source SHA:** `8b4a0ad3339face7091df6788dd17c0e997e98d7`
**Branch:** `feature/rules-audit-50-20261126`
**Acceptance date:** 2026-11-30

## Official references (Arabic and English)
- https://blog.jawaker.com/ludo-rules/
- https://blog.jawaker.com/en/ludo-rules-en/

## Verified offline features
- 2, 3, and 4 independent players without teams; normal and quick modes.
- Normal: four pawns must finish, with an exact die roll to enter home.
- Quick: each active player starts with one pawn outside their base; first completed pawn wins.
- Rolling 6 opens a pawn; three consecutive sixes forfeit the move/turn.
- Safe squares do not permit capturing; unprotected opposing pawns may be captured; two same-color opposing pawns block passing or landing.
- In-app normal/quick and player count selection, restart, localStorage restoration, and responsive UI.

## Same-source-SHA evidence
Every workflow listed below completed **success** on code SHA `8b4a0ad3339face7091df6788dd17c0e997e98d7`, with Windows package job **skipped**.

| Evidence | Result | Link |
|---|---|---|
| Game37 independent rules suite | 11/11 PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400921 |
| Quick mode 4-player complete seeded matches | 500 full games PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400921 |
| Quick mode 2/3-player full matches | 120 full games PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400921 |
| Separate independent legal move/capture oracle, 2/3/4 players | 150 complete games PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400921 |
| Actual Chromium full HTML GUI matches | 2,3,4 players; 13 viewports; native save/resume PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400921 |
| Actual Microsoft Edge full HTML GUI matches | 2,3,4 players; 13 viewports; native save/resume PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400921 |
| npm run build:web and full npm test (PR) | 949/949 PASS; audit success | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423408593 |
| Standalone tested HTML web publication and second full regression | 949/949 PASS; 455905 bytes; no remote dependencies; publication success | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400924 |
| Chess36 focused regressions, oracle, and superseded-run cleanup | SUCCESS | https://github.com/ibraheemodeh/fattet-l3bet/actions |

**Browser artifacts**
- Chromium: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400921/artifacts/15379373904
- Edge: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46423400921/artifacts/15379703466

**Preview export:** branch `rules-audit-preview` at commit `c5aa5d48a14292c332ec63984b411d16c972be2a` contains tested `Fattet-L3bet.html`, 455905 bytes.

## Additional independent source-level inspection (NOT CI)
500 normal-mode bot games completed (165 two-player, 165 three-player, 170 four-player), with 433,881 turns checked, on engine code read from `8b4a0ad3339face7091df6788dd17c0e997e98d7`. These results are a local source-level V8 exercise, **not a GitHub CI job or a real browser run**. The official full regression included the existing normal-mode Ludo tests.

## Confirmed fixes
The previous preview/PR failed only because Game37 tests imported `./harness` instead of `./harness.cjs`; the import was fixed. On the code SHA above, all required workflows returned success.

## Explicitly unverified or deferred
- Exact public-Jawaker 2/3-player seats and starting player, bot strategy, unpublicized special-case house rules, and visual/interaction parity remain **UNVERIFIED**. No proprietary assets are copied.
- Browser tests checked responsive viewports and controls, but do **not** certify physical-device touch ergonomics.
- Multiplayer rooms, remote clients, public HTTPS, reconnect/load/security abuse checks, and Windows packaging are **DEFERRED**.
- `fullAccepted=false`; no absolute "100% Jawaker" claim.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for **game source** `8b4a0ad3339face7091df6788dd17c0e997e98d7` only. Games 38–50 remain unreviewed; no PR merge, no `main` or Windows change. This record is a docs-only bookkeeping commit and does not imply gameplay retesting on a new doc SHA.
