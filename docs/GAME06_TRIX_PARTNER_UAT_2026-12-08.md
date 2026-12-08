# Game06 — تركس شراكة (Trix Partner) · Web/HTML UAT · 2026-12-08

## Acceptance status
- **Game05 is fully accepted by owner** for offline Web against computer: [closed #138](https://github.com/ibraheemodeh/fattet-l3bet/issues/138). **5/50 accepted total.**
- Game06 is **in active review, NOT approved by owner**: [#141](https://github.com/ibraheemodeh/fattet-l3bet/issues/141).
- This branch is `feature/game06-trix-partner-uat-20261208`; no change to `main`. Windows, mobile and online play are deferred.

## Official rules baseline
Jawaker: https://blog.jawaker.com/trix-rules/
Jawaker closed doubling family update: https://blog.jawaker.com/en/closed-doubling-en/

- 4 players, 52 unique cards, 13 each; H7 defines owner of first kingdom.
- 4 kingdoms × 5 separate contracts: king hearts, queens, diamonds, tricks, and Trix = 20 deals.
- Current owner selects the order; next kingdom moves to the right; opposite seats are partners.
- Contract total invariant per deal: K♥ **−75**, queens **−100**, diamonds **−130**, 13 tricks **−195**, Trix **+500**. Sum for a complete kingdom = zero.
- Doubled K♥ is −150 to taker and +75 to declaring player; doubled queen −50 to taker and +25 to declarer.
- Closed pre-play declarations are private until all seats finish, per Jawaker's published 2025 family update.
- Partner scores = scores (seats 0+2) versus (seats 1+3).
- **Platform difference to avoid inventing:** Another game's published rules may end selected penalty contracts when penalty cards run out; Jawaker's article says distribute again **after the cards end**. Do not silently change the engine based on other apps' defaults.

## Actual changes on this branch
- `src/engines/trix.js`: `trix-partner` now has the same closed-double secrecy behavior as the accepted fifth game.
- `src/app.js`: reuse the legal 20-second automatic contract/double/card-or-pass fallback and persistent paused/resumed deadline for Game06, isolated to the two partner Trix variants.
- `src/styles.css`: reuse the owner-approved Game05 four player seats, independent trick counters, compact green/gold 2×2 kingdoms, last-trick view, responsive toolbar, and glowing active player timer. No rule changes in style sheet.
- `test/game06-trix-partner-owner-uat-20261208.test.cjs`: 250 seeded complete matches (20 deals each), plus exact-double scoring, follow-suit and legal Trix pass checks.
- `test/game06-trix-partner-ui-uat-20261208.test.cjs`: DOM tests of four seats, 20 kingdom contract markers, private doubling, 20-second timed move and persistence.
- `.github/workflows/game06-trix-partner-uat.yml`: isolated UAT and downloadable offline HTML artifact.

## Test evidence
- [Isolated Game06 GitHub Actions #47953961467](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47953961467): **success**, with the saved self-contained HTML artifact `game06-trix-partner-offline-preview`.
- Actual Chromium headless execution at 1440×900, 390×844, 320×720: all show 4 independent player seats, 4 kingdom cards with 5 contract markers each (20 total), one real turn ring, and zero JavaScript errors or horizontal overflow.

## Remaining before owner acceptance
1. Owner play-through and visual feedback for **Game06**.
2. Additional Chrome/Edge, game-state persistence, all five contract orderings, and random seed scenario reviews.
3. Final in-app acceptance check and GitHub record. Do not claim full Game06 acceptance before owner says so.
