# Brian — 2026-12-07: Kout joker flags and JSON restore integrity

## Observation
The owner approved shared card-table UI PR #139 (last completed trick at top-right, upright physical cards and direct-card doubling). While checking all CI, the general four-shard Node suite reported exactly two failures in `test/full-match-auction-variants.test.cjs`: `kout4` and `kout6`. These failures were unrelated to the gallery layout.

## Root cause
The Kout engine used `dead:kout(s)&&c.joker&&...` for a trick entry. For ordinary cards without a `joker` property, JavaScript returns `undefined` rather than `false`, because `&&` returns operands, not necessarily booleans. A JSON save/restore strips the `dead:undefined` key, so strict state snapshots diverge even though scoring looks unchanged.

## Applied correction
Use `dead:Boolean(kout(s)&&c.joker&&(...))` in `src/engines/auction.js`. Commit `801cde7ddca36294b76eea1814195f337de1bb23` on feature branch `feature/trix-direct-card-doubling-20261207`; add `test/kout-dead-flag-serialization-20261207.test.cjs` in commit `aeba514a0e96fd09fe25d564db204f90b2928be7`.

## Brian reusable rule
When any state field is intended to be boolean, normalize to explicit `true/false` at the mutation boundary. Tests should compare `JSON.parse(JSON.stringify(state))` with the actual state *after a real completed match* (not only a hand), and add focused tests for all variants that share the state shape. Do not fix a failing snapshot test by weakening the assertion if it exposes a real persistence bug.

## Delivery gate
Keep `main` untouched. Do **not** merge PR #139 before the latest source commit's CI is green. A published preview is evidence of build availability, not owner UAT. Game05 remains pending explicit owner review and approved-game count stays 4/50. 
