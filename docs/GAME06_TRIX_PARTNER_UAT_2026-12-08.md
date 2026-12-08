# Game06 — تركس شراكة (Trix Partner) · Web/HTML UAT · 2026-12-08

## Owner final acceptance — 8 December 2026

**FULL APPROVAL CONFIRMED.** The owner said «اعتمدها» in direct response to the tested final Game06 **تركس شراكة (Trix Partner)** HTML preview and the explicit request to review it for final acceptance.

- Acceptance scope: **offline local Web/HTML vs computer**, 4 kingdoms × 5 requests, partnership scores, private doubling, automatic legal action after the active 20-second timer expires, results, save/resume, responsive table and current theme.
- Final verified Game06 source SHA: `4c76fba81972fac17c0c0f3ff9f97778aee30edf`, successfully built in [GitHub Actions run 47988804356](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47988804356): **39/39 focused, 1,680/1,680 full-project, 22/22 offline bundle tests PASSED**.
- **Owner-approved progress: 6/50**. Game01–Game06 closed for the agreed local web testing scope. **Next Game07 = `trix` (تركس فردي)** in `src/catalog.js`. Game07 needs separate testing and owner approval.
- This approval does **not** authorize merging into `main`, network multiplayer, native Windows/mobile builds, or claim that every unseen proprietary Jawaker app interaction was reproduced.
- Acceptance tracking: [Game06 GitHub issue #141](https://github.com/ibraheemodeh/fattet-l3bet/issues/141) closed as complete.

## Acceptance status
- **Game05 and Game06 both fully accepted** for offline Web/HTML vs computer by owner. **6/50 accepted total**.
- Game06 **fully accepted on 8 December 2026**: [closed #141](https://github.com/ibraheemodeh/fattet-l3bet/issues/141). The next game is Game07 Trix (individual).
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

## Final pre-owner UAT follow-up — 8 December 2026

- Current focused source: **Game06 `trix-partner` only**; 5/50 accepted (01–05), Game06 still unapproved.
- Added `test/game06-trix-partner-full-ui-human-play-20261208.test.cjs`: **three full matches with 20 deals each from real DOM player buttons**, varied kingdom requests, manual card selection for doubles, automatic bot decisions, save/reload of an unfinished match, theme changes, and exactly one final saved result per match.
- Added selective, rule-legal bot doubling **only to Game06**, when the bot's hand suggests a defensible King of Hearts or Queen. The choices are private until all four declare. Game05 and other Trix variants retain unchanged bot strategy. Source commit `6ce6719`; targeted regression commit `c432b0e`.
- Extended Game06 CI workflow to execute targeted Game06/Game05 regressions, **full `npm test` of all available games**, validate self-contained HTML, and upload a final preview artifact only after successful tests.
- Completed **one 20-deal real Chromium browser match from UI controls** on the earlier Game06 source: 1,369 steps, 284 human button actions, 1,066 AI/collection actions and 19 round transitions; final phase `over`, 20 history items, saved result flag true, zero JS exceptions. The test was instrumented locally to speed computer turns, but every human action used a real DOM button. Source output is not proof that offline file-origin storage works on every user's browser. Subsequent Game06 bot-doubling change is covered separately by the latest CI tests.
- Chromium responsive screenshots at 1440×900, 390×844 and 320×720 showed no horizontal overflow or runtime error and four kingdom cards with 20 contract markers; actual hardware testing still belongs to owner's approval.

**Latest authoritative complete CI:** [Game06 Final UAT workflow runs](https://github.com/ibraheemodeh/fattet-l3bet/actions/workflows/game06-trix-partner-uat.yml). Check newest successful run ID and source SHA rather than relying on old screenshots before approval.

## Final Game06 owner-review candidate — 8 December 2026

**Final Game06 candidate passed its technical acceptance gate and was subsequently approved by owner on 8 December 2026.**

- Exact tested source (excluding doc-only additions): `4c76fba81972fac17c0c0f3ff9f97778aee30edf`.
- [Final GitHub Actions run #47988804356](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47988804356) **SUCCESS**:
  - **39/39 focused Game06/Game05 rule+UI tests passed**, including 3 complete 20-contract DOM matches, secret doubles, saved state, timer, theme and modal resume;
  - **1,680/1,680 whole-project tests passed**;
  - **22/22 independent offline HTML checks passed**;
  - the self-contained HTML artifact `game06-trix-partner-offline-preview` was uploaded after all checks.
- Verified final CI HTML in headless Chromium at 1440×900, 390×844, 320×720: **4 players, 4 kingdom cards, 20 contract icons, 1 live active clock, zero page errors, zero horizontal overflow**. On mobile, the rules modal test confirmed the 20s ring resumes visually and logically after it closes.
- The owner-review standalone HTML is built from the exact GitHub artifact with a **single packaging-only change to default-open `trix-partner`**. It is playable without network access via Chrome/Edge; packaged ZIP includes Arabic instructions.
- The full 20-deal human-button match in an earlier Game06 browser build completed and recorded a result. The later two source refinements (Game06 bot private doubles and clock UI modal resume) are regression-tested and included in this final successful CI. This does not imply full actual Edge, Safari, or owner physical-device certification.
- **Owner approval received** on 8 December 2026 and issue #141 closed; **6/50** approved.

## After acceptance / future scope
- Game06's owner review for local HTML vs computer is closed. Future browser/platform-specific regressions can be documented as maintenance but are not a reason to undo the owner's recorded approval.
- Online/network multiplayer, native Windows/mobile packaging, and merging into main remain deferred pending separate explicit authorization.
- Continue next with Game07 individual Trix, which is **not yet accepted**.
