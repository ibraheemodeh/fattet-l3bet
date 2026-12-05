# Game 38 — Bank El-Haz (بنك الحظ) | FINAL_ACCEPTED_OFFLINE_WEB (official published rules only)
**Scope:** Offline 4-seat web game with 3 computer opponents. No online multiplayer, public HTTPS or Windows acceptance.
**Official Arabic:** https://blog.jawaker.com/bank-al7az-rules/
**Official English:** https://blog.jawaker.com/en/bank-al7az-rules-en/

## Rule-to-engine checkpoints
- Four-seat local variant; **the official public article does not independently pin the total card count or 4-seat-only restriction**. The local deck is 106 physical cards; exact official deck/rarity distribution is UNVERIFIED.
- Five cards each, hidden hand; draw 2 or 5 if empty.
- Dealer randomly selected; opening seat to dealer's right; local counterclockwise seating maps to seat index +1.
- Up to 3 actions per turn, optional early end; hand reduces to 7 cards after turn.
- Three full property sets of distinct colors win.
- Kiosk before cafe, buildings only on complete sets; black/rail/utility excluded.
- Rent must match the property color; two rent doubles each use an additional action.
- Other player's private bank card identities hidden in GUI; their monetary bank total shown.
- Banked action cards cannot be played as actions; payments use bank or exposed property, never private hand, and give no change.
- Property move/reallocation limited to owner's turn, free action if lawful.
- Native localStorage saves and restores actor, state, hands, deck and pending responses.

## Verified source-pinned gates
- Source: `dc4d80f4feddfa3dcf20af6d9ce9dc9d03ec7228`.
- 13/13 focused Bank El-Haz tests PASS, including 500 complete seeded matches, dealer seating and privacy in original HTML DOM.
- Chromium and Edge completed two actual HTML GUI matches each; 13 viewport widths, localStorage native restores, no runtime JS errors.
- Full `npm test` and standalone HTML preview workflows: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46490189536 and https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46490179225.
- Additional 500 full source-level V8 games outside CI PASS, separate from the 500 in CI.
- Detailed acceptance record: [GAME38_BANK_FINAL_OFFLINE_ACCEPTANCE_20261130.md](GAME38_BANK_FINAL_OFFLINE_ACCEPTANCE_20261130.md).

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB`, `fullAccepted=false`. Exact official card artwork/count and undocumented behavior remain unverified; multiplayer, HTTPS, Windows and production QA deferred.
