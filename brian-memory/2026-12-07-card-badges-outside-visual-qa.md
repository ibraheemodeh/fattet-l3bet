# Brian's visual QA lesson — 7 December 2026: zero-overlap card markers

## Owner observation
The shared `×٢` doubling badge was too large and overlapped actual card content and neighbouring cards. The previous completed trick gallery used oversized card corner marks. Round/game results were inconsistent in density and readability.

## Implementation on PR #140
- Use a small `×٢` chip anchored *outside and centered above* the selected or publicly doubled physical card. Leave rank, suit and center glyph unobscured.
- Reduce blue glow so surrounding cards remain legible, and reserve **vertical space in scrollable hands** for the badge even when a card is lifted or focused.
- Compact the last played trick diamond while preserving seat order: four-seat bottom/right/top/left, six-seat ring. Do not shorten or alter the list of public card IDs or winner. Keep private opponent cards hidden.
- Style end-of-round results centrally using shared, source-backed score values, numeric LTR isolation inside Arabic, and distinct visual states for round, win, loss and draw.
- Use a shared CSS layer and small semantic status tags: avoid rewriting every game engine or changing multiplier/scoring rules.

## Reusable QA gates
1. Verify 320px, 390px, 650px, 1366px and desktop widths with both themes.
2. During doubling, verify no clipped `×٢` on scroll/hover/focus, card remains tappable and secret declarations never appear at other seats.
3. During the last trick, verify the exact cards and their correct seat, and that winner indication does not cover names or cards.
4. At end state verify result title, numeric sign direction, correct next-round/replay button, and 400's tie-break narrative remains intact.
5. Commit to feature branch, wait for CI, publish isolated preview, obtain the owner's visual review; never merge to main or increment owner approvals automatically.

Source: https://github.com/ibraheemodeh/fattet-l3bet/pull/140
