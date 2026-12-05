# Brian learning: validate cell action before timer mutation (2026-12-05)

## Fault signature
In Game50 timed local Minesweeper, `open`, `flag`, and `chord` ran `tick` before validating the seat and cell index. Malformed UI input could advance `timeRemaining` or expire the saved match while no legal cell action happened. Timed solo `Mines.create` also accepted nonnumeric initial-clock input and could save a broken `deadlineAt`.

## Root cause
State mutation and input validation were performed in the wrong order. A wall-clock update is still a state mutation and must participate in the same atomicity guarantee as cards, points, turns, and player actions.

## Corrective pattern
- Reject unsupported phase, player seat, or cell index **before** changing the clock.
- Reject nonfinite startup clock values before constructing a timed match.
- On a **valid** cell action at the deadline, settle timeout first, without revealing, flagging, or changing the score.
- Preserve an explicit `tick` entry point so idle games expire on schedule.
- Test the full serialized state, rather than only looking at a few fields.

## Evidence
- [Web PR #96](https://github.com/ibraheemodeh/fattet-l3bet/pull/96)
- 70 direct JS checks on actual candidate source PASS, 5 files parse; CI final status requires independent review.
- Exact regression files: `test/game50-mines-duel-local.test.cjs` and `test/mines-five-minute-timed-practice.test.cjs`.
- Scope limited to Game50 clock/input integrity. It does **not** prove Jawaker multiplayer parity or human UX approval.
- Web/main merge remains protected by separate release decision.

## Transfer to future games
For every timed game action: `validate shape => validate rules => stage randomness => update clock => commit move => persist`. Invalid client commands should never consume time or alter saved score. A timer tick is authoritative even if no player move occurs.
