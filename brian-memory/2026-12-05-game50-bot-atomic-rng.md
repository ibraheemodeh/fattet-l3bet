# Brian learning — Game50 bot RNG atomicity (2026-12-05)

## Failure signature
Game50 local duel `MinesDuel.bot(state, time, rng)` advanced the persisted game clock through `tick` before validating the random sample. A later RNG error left the match time changed even though the action failed.

## Root cause
Validation and irreversible mutation were ordered incorrectly: `tick` mutated `timeRemaining`, then the random picker could reject `NaN`, infinity, 1, negative values, strings or a throwing callback.

## Corrective rule
**Prevalidate all fallible inputs and stage the intended change before touching game state.** If time is already expired, resolve the timeout without invoking the RNG. After validation, commit clock and move together; never consume a turn on a rejected sample. The same rule should be checked in other timed bot games, while respecting the official match clock.

## Proof and current status
- Code and tests: [PR #95](https://github.com/ibraheemodeh/fattet-l3bet/pull/95), merged into Web development branch only.
- Merge SHA: `a333873d2f611b29b2c63b3d6ec8dc53e9a324b7`.
- Direct execution of the committed JS engine: 7 bad RNG inputs rejected with identical serialized state; 7 subsequent valid retries succeeded; timeout and frozen terminal state passed.
- GitHub CI workflows were started on that SHA; their final conclusions must be checked separately. Direct JS evidence is not a substitute for Chromium/Edge or full `npm test`.
- Jawaker rule/UX parity: **not certified**; `fullAccepted=false` remains unchanged.

## Reusable review checklist
1. Does RNG/time validation run before every state mutation, including clock and counters?
2. On rejection, is the full serialized state identical?
3. On success after a rejection, is exactly one move applied?
4. When already expired/terminal, is RNG skipped and result immutable?
5. Are tests run on the actual commit SHA, and did required browser gates pass?
