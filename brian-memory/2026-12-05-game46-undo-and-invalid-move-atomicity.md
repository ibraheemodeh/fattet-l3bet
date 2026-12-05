# Brian QA lesson — Game46 Solitaire atomicity (2026-12-05)

## Two distinct failures, two isolated PRs
**[PR #98](https://github.com/ibraheemodeh/fattet-l3bet/pull/98) — corrupt undo payload.**
`Solitaire.undo` called the clock tick and removed a snapshot before JSON parsing. A broken persisted entry could change saved time and lose history even though undo failed.
Candidate fix: parse and validate the latest snapshot **without consuming it**; only then tick and commit a valid undo. Reject own `__proto__`, incompatible variant, and malformed layout. 17 direct candidate-engine checks passed. Merge and post-merge browser results must be verified separately.

**[PR #99](https://github.com/ibraheemodeh/fattet-l3bet/pull/99) — invalid move consumes time.**
`Solitaire.move` ticked before `canMove`. A fabricated/null/illegal location could consume seconds. Candidate fix: make malformed piles safe to reject and validate legality before ticking; a **legal** attempted move exactly at deadline still settles game timeout without altering cards. 12 direct candidate-engine checks passed. Full CI pending.

**[PR #100](https://github.com/ibraheemodeh/fattet-l3bet/pull/100) — reject corrupt timed game startup.**
`Solitaire.create` could shuffle/deal a full deck while accepting an invalid `now` that made its four-minute `deadlineAt` unusable. The candidate validates the timestamp before RNG or deck mutations; seven malformed inputs, valid clocks and untimed control cases were checked directly (10 cases PASS). CI must confirm independently.

## Verified progress 2026-12-05
- PR #98 merged successfully into Web feature branch at `4dfc1dcab64fb29633422ef227341ea038df65fe` after [complete PR CI 47514233685](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47514233685): four Node shards + security audit SUCCESS; Windows intentionally skipped. Additional 100 direct seeded timed sessions (12,000 draw/undo actions, 800 JSON save/reloads) preserved all 52 cards and deadline invariants. Post-merge Game46 browser results must still be checked.
- PRs #99 and #100 remain separate pending checks; do not mark merged prematurely.

- PR #99 merged to Web feature branch at `c8453f740677b3b247503ba51d3b9a9229ec5d08`. [PR CI 47514467284](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47514467284): security audit + all four Node shards SUCCESS; [post-merge focused Game46 47514885629](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47514885629) independent rules, Chromium, Edge all SUCCESS. Combined virtual source of PR #98/#99/#100 passed 7,656 direct checks over 75 sessions, but does not replace a post-merge CI run.

- PR #100 merged to Web feature branch at `90b9f30b6b08640147a77f2ec4311fcba8f42ee0` after [full PR CI 47514620864](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47514620864): audit + 4 Node shards SUCCESS. Direct tests against the **actual combined merged source blob** `3c8cd99ce0c27fa06aec5eb70338e861add46d3b` passed 11,204 checks over 100 timed sessions, with card conservation, deadline monotonicity, bad startup, bad move, corrupted undo, and native JSON roundtrips. Game46 browser post-merge CI outcome must be checked separately before final QA closure.

- [Post-#100 Game46 acceptance 47515089475](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47515089475): independent rules, Chromium, Edge all **SUCCESS** on executable SHA `90b9f30b6b08640147a77f2ec4311fcba8f42ee0`. All three Game46 fixes are now merged and browser-tested. This still does not provide full human/Jawaker production approval.

## Transferable coding rule
For every irreversible game action, including `tick`, undo-stack operations, score updates or serialization:
1. Validate input type/range and current phase before mutating state.
2. Stage potentially throwing parsing, RNG or path calculations before mutation.
3. Commit the action only after validation; preserve exact serialized state on rejected actions.
4. Preserve authoritative timer deadlines, including expiry from explicit periodic ticks.
5. Gate the change on independent game rules, save/reload, browser and full-shard CI.

## Policy and limits
Both PRs target the Web games feature branch; they are not production approval or proof of Jawaker parity. Keep `main` and Windows unchanged until the project owner's Web acceptance gates are satisfied. Do not mark PRs merged before verifying GitHub's actual result.
