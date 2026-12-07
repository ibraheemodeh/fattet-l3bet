# Game05 — Trix Complex Partner: Acceptance and verification record (2026-12-08)

## Scope and owner decisions
- Game: `trix-complex-partner`, 4 players, opposite-seat partnerships.
- **Owner-approved UI**: top-left four compact kingdom result cards in a 2x2 layout; kingdom owner, single team total and marked Complex/Trix completion state. Last trick remains top right.
- **Owner-approved seats**: four symmetric positions, independent trick/round point counters, anonymous opponent card backs, 20-second circular **visual** indicator in place of waiting text.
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
- Existing UI checks: `test/trix-kingdom-auto-next-uat-20261207.test.cjs` confirm result panel placement, last trick, automatic transition between deals, and private doubling secrecy.

## Open acceptance boundaries
1. **Owner hands-on acceptance of Game05** is still required. Prior owner approvals cover UI subcomponents, not the entire game.
2. The **20-second ring is a visual CSS countdown**, not a server-enforced deadline or automatic move. Do not claim otherwise. Implementing auto-play on timeout needs an explicit gameplay rule decision.
3. Cross-device browser behavior should be checked by the owner on actual hardware; tests are not a substitute for manual play.
4. Online multiplayer remains deferred by owner instruction, not a blocker for the current offline versus-computer prototype.

## Project tracking
Development branch: `feature/card-table-doubling-trick-results-polish-20261207`.
Owner discussion: [Pull request #140](https://github.com/ibraheemodeh/fattet-l3bet/pull/140).
Game05 final-UAT workflow run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47937190350 .
