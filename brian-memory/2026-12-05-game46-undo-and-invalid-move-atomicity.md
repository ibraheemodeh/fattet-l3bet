# Brian QA lesson — Game46 Solitaire atomicity (2026-12-05)

## Two distinct failures, two isolated PRs
**[PR #98](https://github.com/ibraheemodeh/fattet-l3bet/pull/98) — corrupt undo payload.**
`Solitaire.undo` called the clock tick and removed a snapshot before JSON parsing. A broken persisted entry could change saved time and lose history even though undo failed.
Candidate fix: parse and validate the latest snapshot **without consuming it**; only then tick and commit a valid undo. Reject own `__proto__`, incompatible variant, and malformed layout. 17 direct candidate-engine checks passed. Merge and post-merge browser results must be verified separately.

**[PR #99](https://github.com/ibraheemodeh/fattet-l3bet/pull/99) — invalid move consumes time.**
`Solitaire.move` ticked before `canMove`. A fabricated/null/illegal location could consume seconds. Candidate fix: make malformed piles safe to reject and validate legality before ticking; a **legal** attempted move exactly at deadline still settles game timeout without altering cards. 12 direct candidate-engine checks passed. Full CI pending.

**[PR #100](https://github.com/ibraheemodeh/fattet-l3bet/pull/100) — reject corrupt timed game startup.**
`Solitaire.create` could shuffle/deal a full deck while accepting an invalid `now` that made its four-minute `deadlineAt` unusable. The candidate validates the timestamp before RNG or deck mutations; seven malformed inputs, valid clocks and untimed control cases were checked directly (10 cases PASS). CI must confirm independently.

## Transferable coding rule
For every irreversible game action, including `tick`, undo-stack operations, score updates or serialization:
1. Validate input type/range and current phase before mutating state.
2. Stage potentially throwing parsing, RNG or path calculations before mutation.
3. Commit the action only after validation; preserve exact serialized state on rejected actions.
4. Preserve authoritative timer deadlines, including expiry from explicit periodic ticks.
5. Gate the change on independent game rules, save/reload, browser and full-shard CI.

## Policy and limits
Both PRs target the Web games feature branch; they are not production approval or proof of Jawaker parity. Keep `main` and Windows unchanged until the project owner's Web acceptance gates are satisfied. Do not mark PRs merged before verifying GitHub's actual result.
