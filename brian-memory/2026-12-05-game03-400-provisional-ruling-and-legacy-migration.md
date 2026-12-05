# Brian engineering memory — Game03 400, unresolved final extra-hand tie

## Owner rules retained (2026-12-05)
- Both teams simultaneously qualify: compare the **sum of both players' scores**; higher team total wins.
- If totals are exactly equal: **one** extra *scored* hand; low-bid redeals are not counted as an extra scored hand.
- After that extra hand, a new unequal total determines the winner. **If both team sums are still equal, the definitive Jawaker/owner adjudication remains unspecified**. Do not invent a second extra hand or a certified draw.
- After low-bid redeal, the dealer advances to the next seat. If void in led suit, any card may be played even when holding permanent trump.

Official published rules (do NOT cover exact tiebreak): https://blog.jawaker.com/tarneeb400-rules/ ; open issue: https://github.com/ibraheemodeh/fattet-l3bet/issues/76 .

## Focused source fix — candidate PR #105
https://github.com/ibraheemodeh/fattet-l3bet/pull/105

**Problem:** the 400 engine's legacy-compatible terminal draw placeholder after one unresolved extra hand is deliberately retained, but `Individual.decideWinner()` was missing a machine-readable *unverified owner ruling* marker. Game-history exports could also carry the general `provisional` bit but not its reason, and old provisional metadata could leak into corrected winning records during legacy migration.

**Implementation:**
1. Return `pendingOwnerRuling:true` from `decideWinner` **only** when the sole extra scored hand still leaves team totals equal. Keep existing `draw:true`/all-four winner compatibility placeholder and zero new extra hands.
2. Persist `rulingStatus:'OWNER_RULING_PENDING'` only for `provisional400(s)` terminal history records; retain old saved flags for compatibility.
3. When legacy records are reclassified as a decided winner, strip both `provisional` and stale `rulingStatus` in the migration path.
4. Add dedicated `test/game400-pending-owner-ruling-contract.test.cjs` with engine exact-tie boundaries, normal winner and Syrian 41 non-overreach, and HTML record assertions. Extend existing legacy record migration test with owner-status removal.
5. Wire independent Game03 acceptance to the new test.

**Direct engine check:** 100 synthetic extra-hand double-ties + 100 clear-winner controls PASSED (700 assertions). This is NOT evidence that the actual Jawaker application follows the local unresolved terminal placeholder, nor proof of entire Game03 CI. After PR is merged, verify Game03 Chromium/Edge, full Node shards, 50-game persistence, Web public release exact SHA.

## Generalizable lesson
A compatibility-shaped `draw=true` or winner array must not be mistaken for a verified official verdict. Distinguish *internal compatible state* from *adjudication confidence*. Audit every data migration path when adding a new saved-status field; otherwise corrected historical results can retain stale pending metadata. Do not raise `fullAccepted` until actual owner rule decision and human UI approval.

## CI and integration receipt — 5 December
- PR #105 merged into Web feature at `3b0264f05bcd2a8a7e830299f5f96a7f49b3998b` after focused Game03 **3/3** independent rules + Chromium + Edge [#47520647858](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47520647858), and full Node four-shard plus security audit **5/5** [#47520647979](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47520647979).
- GitHub #76 was updated with exact code + tested SHA, while retaining the **unresolved owner tie ruling** and **physical human UX acceptance**. Keep local Web 50/50, production 0/50, and human UX 2/50 counts unchanged.
- The **postmerge** focused Game03 and public Web Pages same-SHA checks are separate. Never promote the published version from `a14f6f...` to `3b0264f...` until GitHub Pages actually reports its tested-source commit.
