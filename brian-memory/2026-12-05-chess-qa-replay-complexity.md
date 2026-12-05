# Brian learning: 500-game chess acceptance must avoid quadratic replays (2026-12-05)

## Signature observed in actual successful GitHub CI
- [Successful 47510705395](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47510705395), test shard 3: Game36 vendor chess 500 full seeds ~453,624 ms.
- Same run, test shard 2: separate 500 full seeds in chess.js ~205,133 ms.
- Both suites were **passing**. Their duration alone is not a hang or a failure.

## Root cause
Each 37th or 47th ply ran a cold `new Chess()` and replayed the game's *entire growing history*. Repeating O(ply) work at O(ply / checkpoint_interval) checkpoints makes replay work roughly quadratic in the length of a match.

## Safer test design candidate
- Keep 500 original deterministic seeds, every legal-move assertion, every periodic FEN checkpoint and all terminal outcomes.
- Replay each chosen move into a second chess instance incrementally and compare FEN at all original checkpoints.
- Additionally reconstruct the entire serialized SAN history from scratch once at the end of **each** game (500 cold replays in each suite).
- Preserve the complete per-ply transcript for Python's independent chess oracle; do not modify official rules.
- Candidate [PR #97](https://github.com/ibraheemodeh/fattet-l3bet/pull/97) modifies **tests only**; actual speed gain and correctness are **pending CI**.

## Acceptance and guardrails
Do not call a performance patch complete until full Node test shards, separate 500-game independent python-chess replay, and Chess Chromium/Edge gates on the merge SHA pass. No reduced seeds, no changed fixture selection, and no skipped rules.

## Transfer
When a regression test grows with accumulated state, keep checkpoints but avoid repeated reconstruction of the entire prefix. Measure with real job logs, not assumptions about runtimes.
