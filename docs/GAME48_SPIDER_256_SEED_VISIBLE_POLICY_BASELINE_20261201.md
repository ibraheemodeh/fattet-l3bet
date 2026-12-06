# Game 48 — original-deal visible-only QA policy, 256-seed baseline

**Date:** 2026-12-01. **Tested source SHA:** `451bdd456ceb317cadc0e624d3989d969a83498a`.

**Scope:** local one-suit 10-minute Spider Solitaire, 104 physical cards, 10 tableau columns and 50 stock cards, original shuffled deck per seed. No official Jawaker score formula, official opponent, or network is claimed.

**Deterministic sample:** PRNG seeds 1 through 256, unmodified original `Spider.create` deals. The simple QA policy only uses exposed cards. Every decision is compared with the same position with all face-down properties masked and the same random sequence; an inconsistent move causes test failure.

| Metric | Measured |
|---|---:|
| Original shuffled seed values | 256 |
| QA-policy completed wins | 1 (seed 111) |
| Observed success in this deterministic sample | 0.390625% |
| Legal player actions | 134,280 |
| Masked-state decision cross-checks | 134,306 |
| Completed foundation histogram, 0 to 8 | 32, 54, 67, 67, 29, 2, 4, 0, 1 |

The single natural win uses 498 legal card movements plus five ordinary stock deals, giving all eight foundations. Chromium and Microsoft Edge each completed all 503 real browser pointer actions and saved one win. **This sample is NOT a solvability fraction**: the other 255 seeds were not demonstrated impossible. A poor greedy policy can fail on a solvable board, and PRNG-consecutive seeds are not a user population model.

**Evidence:** [focused Game48 CI 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46679006718), [combined Games 48–50 CI 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46679006413). The CI artifact `game48-spider-visible-policy-seed256` includes the full JSON measurements and source SHA. The script `scripts/qa/game48_spider_seed_survey.cjs` can recreate this report.

**Next engineering questions:** evaluate stronger visible-only strategies, solve more original deals without hidden-card leakage, obtain verifiable official score/time-bonus rules, and eventually test network matches. `fullAccepted=false`.
