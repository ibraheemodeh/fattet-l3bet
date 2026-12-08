# Game05 — Trix Complex Partner: Acceptance and verification record (2026-12-08)

## Owner final acceptance — 8 December 2026

- **FULLY APPROVED by owner**: «اعتمد اعتماد كامل وانتقل للعبه السادسه». This closes **Game05 Trix Complex Partner** for the agreed **offline Web/HTML against computer** acceptance scope (including source rules, UI, four kingdoms, closed doubles, legal 20-second auto-moves, results, and saved progress).
- Acceptance counter: **5/50** owner-approved games; **Game06 is `trix-partner` (تركس شراكة)** according to `src/catalog.js`. Begin Game06 independently and require separate owner acceptance for that game.
- QA evidence: [Game05 focused and full project run #47940403720](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47940403720) passed **54/54 focused** and **1,660/1,660 full-project** tests, plus later turn-clock and UI-focused checks on the owner review branch.
- **Scope boundary**: offline HTML acceptance is not network multiplayer, Windows/mobile packaging, third-party proprietary assets, or an authorization to merge into `main`. No claim that all unseen Jawaker private behaviors were independently proved identical.

## Scope and owner decisions
- Game: `trix-complex-partner`, 4 players, opposite-seat partnerships.
- **Owner-approved UI**: top-left four compact kingdom result cards in a 2x2 layout; kingdom owner, single team total and marked Complex/Trix completion state. Last trick remains top right.
- **Owner-approved seats and timer**: four symmetric positions, separate trick/round counters, anonymous opponent backs, and a glowing 20-second circular clock around the **active** player's name. The owner subsequently requested that expiry make the next legal move and advance play.
- **Owner-approved final visual polish (8 Dec 2026)**: user explicitly said «اعتمد» after trying the Game05 polished preview. Approved: two-row mobile toolbar, consistent green/gold 2×2 kingdom scores and last-trick panel, refined player badge/avatar spacing and active countdown-ring clearance at 320–390px, independent trick counters, with all previously accepted seat positions and gameplay unchanged. Source UI commits: `3808dac50573393b3777ae0f714d68a64f035895`, `47f99656c9ee45ddae9f104bff3e2f95360ab4c2`. This approval is specifically for the **visual arrangement**, not final acceptance of all Game05 gameplay or publishing to `main`.
- Keep all changes off `main` pending explicit final approval. Network/multiplayer is deferred by the project-wide plan until later games.

## Official rules cross-check
Reference: [Jawaker Trix Complex rules](https://blog.jawaker.com/trix-complex-rules/).
- 52 unique cards, 13 each; first kingdom belongs to holder of seven of hearts (H7).
- Four kingdoms; kingdom ownership moves to next player. Each has two contracts: Complex and Trix/sequence; owner chooses their order.
- Complex: K♥ -75; each Q -25; each diamond -10; each trick -15, i.e. -500 per full deal.
- Only K♥ and Queens may be doubled. The taker loses the doubled penalty and the card's owner receives the regular penalty as a bonus. Closed declarations remain private until all declare.
- Trix starts with J per suit, extends toward A or down to 2; pass only when no legal placement exists; ranks award 200/150/100/50 (+500 total).
- Teammates sit opposite and combine their points; contract totals balance to zero for a fully completed kingdom.

## Executed checks
- 2,000 deterministic computer-only complete matches in a local isolated engine harness: no hangs, 8 contracts each, scoring zero-sum, kingdom rotation maintained.
- 300 additional seeded complete matches with randomized legal plays, contract selection order and selective doubling, plus focused rule edge cases: local tests passed.
- Source-controlled regression suite: `test/trix-complex-partner-final-rules-uat.test.cjs` (6 checks, 300 whole-match trajectories).
- Branch-only CI: `.github/workflows/game05-final-uat.yml`; runs focused rules tests, then `npm test`, then builds a standalone web version.
- UI regression checks: `test/trix-kingdom-auto-next-uat-20261207.test.cjs` confirm scorecard and last-trick placement, auto-next-round, hidden declarations, and new 20-second real clock: active-seat-only ring, legal fallback on contract/double/play/sequence/pass, pause/resume, no reset on rerender, and other games unaffected.
- Relevant isolated GitHub CI run **47938555693 passed**; official offline bundle produced. Manual Chromium headless preview also showed the 20-second clock advancing a contract legally.

- **2026-12-08 follow-up**: CI run [47940403720](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47940403720) passed **54/54 focused checks and 1,660/1,660 complete-project tests**. The next targeted work persisted the actual 20-second turn deadline across page reload/resume (commit `2708672ef5e06908f33fdbb22cda94ef479595f9`) and added four regression cases (commit `8a5272318f082716f67f3cf0d679519fe0dd9846`). Follow-up isolated CI [47950952453](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47950952453) passed. Chromium end-to-end smoke test checked a six-second partial turn, saved reload with exact original deadline, and legal auto-choice after total 20 seconds.\n
## Open acceptance boundaries
1. **Owner acceptance is complete for Game05 offline Web/HTML**, as explicitly confirmed 8 December 2026. Separate online/network and native-platform acceptance remains outside this scope.
2. The **20-second clock is now enforced locally**: it expires via an actual JavaScript deadline and automatically calls the existing Trix engine's legal action (choose first available contract, no-double declaration, legal played card, or legal Trix pass). It is not a server-enforced multiplayer deadline; the local clock now persists its deadline in the saved match and keeps the remaining time across reloads. A paused match resumes from its frozen remaining seconds.
3. Cross-device browser behavior should be checked by the owner on actual hardware; tests are not a substitute for manual play.
4. Online multiplayer remains deferred by owner instruction, not a blocker for the current offline versus-computer prototype.

## Project tracking
Development branch: `feature/card-table-doubling-trick-results-polish-20261207`.
Owner discussion: [Pull request #140](https://github.com/ibraheemodeh/fattet-l3bet/pull/140).
Game05 final-UAT workflow run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47937190350 .
