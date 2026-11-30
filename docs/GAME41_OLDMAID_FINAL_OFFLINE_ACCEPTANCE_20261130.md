# Game 41 — El Shayeb (الشايب) | FINAL_ACCEPTED_OFFLINE_WEB
**Scope:** Standalone offline HTML/web human-versus-three-bots, five rounds, published Jawaker rules only; this is not public online multiplayer nor absolute undisclosed game parity.
**Verified source SHA:** `9e2e1219a1eec0b772d45830b72d4d4c487a0b64`
**Initial gameplay commit:** `46886670604d58a3462a99a7ee0e66c9870e7413`
**Branch:** `feature/rules-audit-50-20261126`
**Acceptance date:** 2026-11-30

## Official sources
- Arabic https://blog.jawaker.com/shayeb-rules/
- English https://blog.jawaker.com/en/el-shayeb-rules-en/

## Verified behavior
- Single 52-card deck without jokers; remove three kings (spades, diamonds, clubs); 49 cards remain, with King of Hearts sole unmatched loser card.
- Right of dealer starts and receives 13 cards; 12 for each other player. Optional initial matching-rank discards begin from right of dealer; dealer rotates per round.
- Draw exactly one hidden card from the **preceding live seat in current turn direction**, skipping finished players. Prior engine wrongly used following seat.
- Matching-rank discard pairs across different suits, optional manual selection or passing. All removed cards tracked in a dedicated `discard` array.
- Exactly 49 unique card IDs conserved throughout each round, even between local JSON saves; discarded pairs have even counts per rank.
- Three players empty their hands; last holds King of Hearts and loses round.
- Five scored rounds; per-round finish-order points 300/150/75/25; totals and winner independently checked.

## Source-pinned CI evidence
| Gate | Result | Run |
|---|---|---|
| Game41 focused goldens | 6/6 PASS, including card privacy and optional passes | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503080360 |
| 500 seeded complete five-round matches | 2,500 rounds, 157,290 actions, 4,077 JSON saves; 500 complete | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503080360 |
| Chromium real HTML browser | Two completed five-round human-vs-bot matches, 13 viewport sizes, localStorage, 0 JS page errors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503080360 |
| Microsoft Edge real HTML browser | Two completed five-round human-vs-bot matches, 13 viewports, localStorage, 0 JS page errors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503080360 |
| Project-wide npm test, dependency audit, web build | SUCCESS; 985/985 npm tests, audit PASS; Windows skipped | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503098064 |
| Separate full regression and standalone HTML web publication | SUCCESS; 985/985 npm tests; standalone 459,069-byte offline HTML published | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503080447 |

Original browser screenshots:
- Chromium https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503080360/artifacts/15418327650
- Edge https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503080360/artifacts/15417399375

## Additional source-level regression exercises (NOT CI)
The exact gameplay source was also exercised in 500 additional five-round El Shayeb games (seeds 501–1000), with 159,262 further actions and exact 49-card conservation. To check the shared table engine, 50 complete Sevens matches, 31,049 actions, also passed. These independent V8 checks are **not** counted in the 500 focused GitHub CI games.

## Browser QA repair
Initial source commit `46886670604d58a3462a99a7ee0e66c9870e7413` contained an invalid Python multi-assignment in the new Playwright test runner; its browser jobs failed to start. Follow-up commit `9e2e1219a1eec0b772d45830b72d4d4c487a0b64` repaired one QA line and changed **no game source**, then 3/3 Game41 focused jobs succeeded. The verified gameplay is identical.

## Out of scope / unverified
- Jawaker blog's remark about “6 pairs” when a round ends is not a mechanically complete specification against the 49-card deal; no invented hard 6-pair terminal rule.
- Exact animated pairing timeout, bot decision patterns, original proprietary assets, real online human clients, HTTPS, reconnect, security/load QA and physical touch UX signoff.
- No Windows build. `fullAccepted=false`; only evidenced published-rule offline subset is eligible.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for source SHA `9e2e1219a1eec0b772d45830b72d4d4c487a0b64`, after independently verifying all 6 source-SHA workflows completed SUCCESS, including the 985/985 project regression and published offline HTML preview. Games 42–50 remain unaccepted. No `main` merge.

## Published tested standalone HTML
- Preview branch: `rules-audit-preview` at commit `9d2a14f95e8afba2754d2a738effff23c4150ab7`.
- File: `Fattet-L3bet.html`, **459,069 bytes**, containing 50 game entries with zero runtime external JavaScript/CSS requests.
- Source-pinned published run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46503080447.
- Try the tested HTML: https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html.
