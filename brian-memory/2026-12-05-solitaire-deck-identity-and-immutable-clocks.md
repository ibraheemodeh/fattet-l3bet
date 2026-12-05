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
