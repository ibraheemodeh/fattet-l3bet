# Game 01 Tarneeb — owner-requested seat/card, thirty-second perimeter and Theme 1/2 fixes

Owner request: **2026-12-09**. The prior Tarneeb approval remains binding for every feature not explicitly listed here.

## Exact authorized scope

1. Organize the four player's visual seat boxes and 13 hand cards to avoid edge collisions; keep existing score panel upper-left and last trick upper-right.
2. Name perimeter highlight must visibly drain beginning at second 30, not appear frozen until second 20.
3. Both Theme 1 and Theme 2 must actually switch on desktop and mobile and remain visually distinct.

## Implementation

Branch: `feature/game01-seats-cards-30s-themes-20261209`
PR: https://github.com/ibraheemodeh/fattet-l3bet/pull/164

- `src/game01-owner-layout.css`: CSS-only, every major selector gated with `body[data-page="game"][data-active-game="tarneeb"]`.
- `src/index.html`: one stylesheet loaded **after** existing theme rules.
- `scripts/bundle.cjs`: embeds same stylesheet in standalone HTML build.
- `test/game01-owner-seats-clock-themes.test.cjs`: source scoping, 30-second duration, resumed partially depleted ring, theme selection and persistence.
- `test/e2e/game01-owner-seats-clock-themes.py`: actual Chromium computed styles and geometry at 320, 390, 768 and 1366 px.

No modifications to the Tarneeb engine, turn/scoring logic, bidding rules, server, game #2 or other games.

## Browser evidence

- Chromium ring drain tested with animation timestamps at 0/1/5/10/20/29/30 seconds: offsets 0/3.33/16.67/33.33/66.67/96.67/100. Duration approximately 29999 ms.
- At 320px viewport, the two side seats begin approximately 14px inside screen edge after modification; at 390px approximately 18px inside each edge.
- Both themes switch their computed felt and seat backgrounds at all four tested viewport sizes.
- Real 13-size Tarneeb gameplay browser test passed: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/48276002899
- Exact standalone preview at four device widths with both themes passed: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/48276334191
- Live public HTTPS verification and full CI tracked separately; never call a running job successful.

## Exact owner-review preview

https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Game01-30s-Themes-Seats-Review.html

This is an independent preview file. **The repository main branch, published homepage, and user's last approved original build are not replaced.** Owner acceptance is still required to change the approved baseline.

## Acceptance checklist
- [x] The four player seats render within viewport on inspected sizes.
- [x] Human hand stays at 13 cards at round start; card browsing remains available on narrow phones.
- [x] Name glow visibly drains over exactly 30 seconds from turn start.
- [x] Switching between two theme options visually changes colors on desktop and phone.
- [x] Chromium tests on 320/390/768/1366 and 13-viewports test performed.
- [ ] Verify public URL works on owner's own device.
- [ ] Owner reviews and explicitly accepts new layout.
- [ ] Merge or replace approved baseline only if owner requests it.
