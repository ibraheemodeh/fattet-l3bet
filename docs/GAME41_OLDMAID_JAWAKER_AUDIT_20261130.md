# Game 41 — El Shayeb (الشايب) | Jawaker official rules audit — IN_PROGRESS_OFFLINE
**References:** https://blog.jawaker.com/shayeb-rules/ and https://blog.jawaker.com/en/el-shayeb-rules-en/
**Scope:** Original offline standalone HTML; one human versus three bots, five-round match. No public network or Windows certification.

## Published-rule checkpoints and confirmed fixes
1. One 52-card standard deck without jokers; discard kings of spades/diamonds/clubs; 49 remain with King of Hearts (H13) sole unmatched king.
2. Dealer's right neighbor receives 13 cards, all others 12. Dealer rotates right by one seat each round; initial optional pair-discard order begins at right neighbor.
3. Pairs are same rank regardless of suit. Manual pair selection is optional; hands may retain pairs until a later draw.
4. After initial selection, the dealer's right neighbor starts. Each active player draws one card from the **preceding** active seat in turn order, skipping players whose hands are empty; local prior code wrongly selected following seat.
5. One opportunity to discard any selected pairs after a draw; or pass. Pairs placed in explicit `discard` collection with exact 49-card identity and even rank counts verifiable throughout each round.
6. When three players empty, King of Hearts remains with last player, the round loser. Rank rewards [300,150,75,25] allocated by finish order.
7. Exactly five rounds, totals accumulate independently, player(s) with top total win. Original localStorage continues round data and hidden opponent hands.

## Focused and browser acceptance to be proved
- `test/game41-oldmaid-500-five-round-independent-oracle.test.cjs`: 500 full five-round matches, exact 49-card conservation, non-duplication, optional passes, independent 5-round scoring.
- Playwright original real Chromium + Edge: two full five-round human-vs-bot matches each, 13 viewport sizes, resume from original localStorage, 0 JavaScript errors; screenshots.
- `npm run build:web`, full `npm test`, PR/audit and published standalone offline HTML from matching source SHA.

## Explicit boundaries
- The public Jawaker article's reference to “6 pairs” per round does not define a clear count consistent with 49 cards. No arbitrary reinterpretation is invented.
- Exact animated opening choice timing, human multiplayer behavior, private bot strategy, card art, production connection security and Windows are not accepted.
- Approval **must remain** `IN_PROGRESS_OFFLINE` until every CI gate succeeds. `fullAccepted=false`; `main` unchanged.
