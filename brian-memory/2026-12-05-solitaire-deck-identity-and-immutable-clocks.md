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

## Conflict integration and verified merge receipts
- [PR #102](https://github.com/ibraheemodeh/fattet-l3bet/pull/102) merged to Web feature at `beb1dfdb72b9a752cf222cc566b3ab0c80c264fb` after security audit plus all 4 full Node shards passed in [CI run 47515971582](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47515971582). Post-merge focused Game46/Game50 browser verdict is still a separate requirement.
- [PR #101](https://github.com/ibraheemodeh/fattet-l3bet/pull/101) became unmergeable when #102 updated the same puzzle engine and workflow. Reconstructed exactly five changed files on top of merged #102, keeping the `solTick/mineTick` monotonic patch and the separate rollback CI step. Force-with-lease updated only the isolated PR head to `c73e9edb01edd8d437799bec3d9e61a718ecd1c9`, after verifying a clean diff (ahead 5, behind 0). GitHub then reported mergeable=true; a **new full CI** was triggered at [47516594680](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47516594680). Do not merge until this new SHA passes.
- Direct integrated QA on the rebased source ran 100 seeded timed Solitaire sessions, 5,500 draws, 5,500 undos, 500 JSON replays and 100 rejected forged checkpoints, all preserving 52 physical cards and non-increasing saved time.

**Lesson:** two individually correct pull requests can conflict structurally or semantically. Rebase by reconstructing the smallest file diff on the new tested base, recheck both rules, preserve a backup head, update candidate refs only with an explicit expected-SHA lease, and rerun the *entire* integration CI. Never force an unresolved PR straight into the feature branch.

## Closing the previous gate and expanding the invariant (later 5 December)
- [PR #101](https://github.com/ibraheemodeh/fattet-l3bet/pull/101): after the safe rebase, all four Node shards plus the security audit succeeded on CI run [47516594680](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47516594680), and the PR merged as `4f6c0a21cdd9343d7e892716a0d575286d1c21be`. Post-merge Game46, Game50, 48–50 combined and 50-game save/resume checks have succeeded. Never conflate passing PR gates with public deployment; a new preview publishes separately.
- [PR #103](https://github.com/ibraheemodeh/fattet-l3bet/pull/103) expands from **card conservation** to **legal card placement** within the stored undo snapshot: stock must stay hidden; waste revealed; each foundation must ascend Ace→King in its suit; tableau must have a hidden prefix and legal face-up alternating descending suffix. It rejects 14 physically complete but legally impossible snapshots **before touching history or clock**. The developer's direct checks succeeded on 100 seeded four-minute hands with 8,000 saved undo reversals and 3,531 actual card moves, with a dedicated CI gate. Await all PR gates before declaring this merged.

**New rule for Brian:** every persisted game state must be checked at three layers: (1) JSON/schema, (2) physical resource conservation (number and uniqueness), and (3) rules-consistent placement/sequencing. A full deck does not guarantee a legal board.

## PR #103: stricter validation revealed a second impossible UI test fixture
Initial [PR #103](https://github.com/ibraheemodeh/fattet-l3bet/pull/103) CI failed `test/solitaire-waste-ui.test.cjs` even after the previous fix from cloned to unique cards. The test had pulled a card out of the *middle of a hidden tableau stack*, creating an impossible open/hidden sequence. The new domain-layout validator correctly rejected this checkpoint.

Fix only the fixture, not the safety rule: choose the true `S14` from the original deck, **swap** it into the third draw position of the stock while preserving the tableau slot's visibility, and call the *real* `Solitaire.draw()` engine. Now the top waste card is an Ace, three cards display, foundation click works, and undo restores an actual legal state. Direct 400-seed verification succeeded: 198 original Aces were in the stock and 202 in the tableau. Both paths preserved valid undo, 52 unique cards, and the intended UI assertions. PR-head rerun [47517624794](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47517624794) is the final authority before merge.

**Lesson:** resource conservation alone is insufficient when constructing UI test fixtures; preserve *reachable states*. Prefer real engine actions and swapping seed cards into legal launch positions instead of manually editing an active board; never relax the production validator to accommodate an unreachable test setup.

## 5 Dec final Game46 layout hardening receipt
PR #103 merged into the Web feature at `a14f6f2087a76811b494083915c96d62bad3fe30` after all four Node shards plus audit passed in [run 47517928382](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47517928382). Post-merge [Game46 acceptance run 47518434768](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47518434768) passed **independent rules + Chromium + Edge** on the merged SHA. Postmerge 50-game persistence, Game49 and Game50 also succeeded. The full Web preview publish remains a separate check.

During review, a second outdated test (`test/jawaker-additional-family-rules.test.cjs`) directly copied hidden stock cards into revealed waste for recycle scoring; the stricter invariant correctly rejected it. The repair called real `Solitaire.draw()` eight times per 24-card stock instead. Reproducible direct check: 400 seeds, 2,000 real stock recycles, 400 full undo reversals and correct penalty only starting with the fourth recycle.

**Final lesson:** an old test that only checked counters may pass with an impossible game board. Never weaken a new safety invariant without proving the tested state is reachable through the game's legitimate action API. Reconstruct fixtures with actual player actions and rerun both UI and independent engine oracles.
