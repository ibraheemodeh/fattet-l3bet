# Game 38 — Bank El-Haz (بنك الحظ) | official published rules audit (pending same-SHA CI)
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

## Pending requirements
- Same-SHA 500 completed seeded game oracle, dealer coverage, and special rule goldens via `test/game38-bank-500-seeded-independent-oracle.test.cjs`.
- Full existing `npm test` and `npm run build:web`, plus real Chromium and Edge complete original-HTML matches, 13 viewports, native reload, no runtime JS errors.
- CI run and artifacts to be source-pinned in `docs/GAME38_BANK_FINAL_OFFLINE_ACCEPTANCE_20261130.md` once verified.

**Status:** `IN_PROGRESS_OFFLINE`. Not yet accepted; future online/public rules and unpublished card artwork remain unverified.
