# Brian engineering lesson — full-deck integrity and monotonic clocks (2026-12-05)

## Game46: JSON schema validation is necessary, but not enough

**Problem:** Solitaire undo once validated the checkpoint's outer shape and arrays yet could accept 52 cards with a duplicate id, forged suit, invalid rank, malformed face visibility, or a missing physical card. This would resurrect corrupted decks from a seemingly well-formed localStorage JSON snapshot.

**Candidate remedy:** [PR #101](https://github.com/ibraheemodeh/fattet-l3bet/pull/101) validates all 52 unique `suit+rank` ids across all stock/waste/tableau/foundations, plus primitive card field types, *before* ticking the timer or consuming the undo entry. Local branch tests: 18 corrupt snapshot cases rejected atomically; 100 seeded timed games and 5,500 valid undo moves preserved all 52 cards after serializing.

**Lesson:** validating JSON syntax, array lengths, and required keys is different from checking game invariants. For every restore point check the physical conservation law and domain uniqueness.

## Games46/50: device-clock rollback cannot award more time

**Problem:** decrementing by absolute deadline is good, but assigning `timeRemaining = ceil((deadline - now) / 1000)` can increase seconds if `now` goes backwards or a stale event timestamp arrives. Time bonuses, undo, bots and scoring then cease to be monotonic.

**Candidate remedy:** [PR #102](https://github.com/ibraheemodeh/fattet-l3bet/pull/102) clamps the new clock to `min(previousSavedRemaining, actualDeadlineRemaining)`, recovers safely from absent legacy `timeRemaining`, and maintains 0 after timeout. Cross-game direct tests: 24 PASS covering solo Mines, two-seat local Mines, Solitaire, backdated bot and human actions, undo, JSON restore, and terminal immutability.

**Lesson:** absolute deadlines and monotonic saved counters solve distinct problems. Preserve the earliest observed expiry, not merely the latest clock reading.

## State of approvals
PRs #101/#102 were opened as isolated candidates, targeting the Web-only development branch. Direct tests do **not** constitute full CI completion, Jawaker parity, or production approval. Require all four Node shards/security audit, focused independent rules, Chromium and Edge after integration. Never touch `main` or Windows during this phase.

## Transfer
Use `parse -> validate schema -> validate domain conservation/uniqueness -> stage -> apply clock -> commit -> test restore`. Reject invalid data without any state, score, clock, or history mutation.

## Root-cause follow-up from candidate PR #101 CI
[First PR run 47515682860](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47515682860) exposed two independent test-fixture assumptions. The engine's new 52-card invariant correctly rejected `test/solitaire-waste-ui.test.cjs`, which *cloned* three display cards on top of an intact deck. The fixture now transfers real physical cards from stock or tableau into waste, preserving the 52-card conservation contract while retaining the original UI assertions.

A separate Game34 seeded Monopo test assumed a winning player must hold **exactly** three complete property groups, but the official rule requires *at least three* different-color groups, and a player with four qualifying groups (gained while others play) wins on their own next turn. The repaired oracle checks the >=3 threshold and adds a physical 106-card, four-set winner fixture that cannot win prematurely. Official source: https://blog.jawaker.com/monopo-deal-rules/ .

**Lesson:** when a stricter game invariant exposes an older test, inspect whether the fixture or domain threshold was invalid before weakening production validation. Verify physically valid source state and assert the true rule instead of forcing the old expected value. New PR-head full CI must still pass before merging either change.

## Additional direct regression evidence
- [PR #101](https://github.com/ibraheemodeh/fattet-l3bet/pull/101) physically valid UI waste fixture independently passed 200 seeded draw-to-foundation-and-undo sequences, preserving all 52 unique cards. The 106-card Monopo four-set threshold case was also reproduced with real physical property cards, a non-premature opposing turn and a single valid winning seat. PR CI rerun after the corrected fixtures remains the authority.
- [PR #102](https://github.com/ibraheemodeh/fattet-l3bet/pull/102) direct random timestamp stress on its candidate source: 450 seeded sessions (150 each Game46 Solitaire, Game50 Mines solo, Game50 Mines duel), 45,000 shuffled clock events and 47,700 checks including JSON roundtrips, monotonic countdown, and immutable terminals; all passed. This is **not** final post-merge CI.
