# Game04 — تركس كمبلكس: latest-source owner UAT (2026-12-05)

**Scope:** Solo Trix Complex / four local seats (one human versus 3 Bots) in self-contained Web HTML. No networking, Android/iOS native app, Windows or other 49 games.

## Official Jawaker rule oracle

https://blog.jawaker.com/trix-complex-rules/

1. 52 cards, 13 for each of four players; first kingdom held by the owner of 7♥; four kingdoms passing to the right.
2. Each kingdom consists of **two contracts** (Complex and Trix), in either order chosen by kingdom owner. Eight scoring rounds.
3. Complex: four Queens `−25` each; thirteen Diamonds `−10` each; king of hearts `−75`; thirteen tricks `−15` each. Sum **−500 per undoubled contract**, plus doubling bonus transfers that preserve the total.
4. Eligible doubles only for Q and K♥: doubled taker penalty, original-card-value bonus to declarer. The configured game uses a hidden declaration stage until all four decisions are submitted.
5. Trix: legal rows open with J, add adjacent numbers of the same suit, pass only with no legal move; finish positions **200/150/100/50** (sum +500).
6. Match highest cumulative solo total wins; true ties displayed and recorded as a draw.

## Last verified technical evidence before this UAT

- Issue #39: historical technical acceptance (2026-11-29) on pinned old Web HTML. That is not current-owner approval.
- Current source built and published after owner-approved Game03: `7b25dfe60dbcc207d5f38962f5d8f5d1d579a2d3`.
- This PR adds current-source acceptance URL `https://ibraheemodeh.github.io/fattet-l3bet/?play=trix-complex`, retaining `?play=400`.
- Current-source tests: 500-seeded independent scoring/trick/kingdom oracle, real Chromium+Edge 4 complete games, 13 responsive widths, actual native save and reload, real nonempty hidden doubling, direct entry link, both table themes, and saved 400/other-game confirmation.

## Gates

- [ ] Game04 latest PR head: official independent rules oracle PASS
- [ ] Game04 latest PR head: Chromium four full matches, UI and hidden doubling PASS
- [ ] Game04 latest PR head: Edge four full matches, UI and hidden doubling PASS
- [ ] General four Node shards + security audit PASS
- [ ] Merge only into `feature/rules-audit-50-20261126` after checks, no `main`
- [ ] Tested Pages publication `gh-pages` source SHA matches newly merged commit
- [ ] Owner tries actual published game (two table themes, phone and PC, deal/turns, bid/contract choice, score and end result), then explicitly approves. No automatic owner signoff.

**Decision:** historical technical validation is real, but current `Game04` cannot be called owner-accepted until the final item. Proceed to Game05 only after that.
