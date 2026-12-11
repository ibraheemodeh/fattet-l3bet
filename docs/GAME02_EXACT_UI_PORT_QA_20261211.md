# Game02 Syrian 41 — Exact approved Game01 UI inheritance

Date: 2026-12-11
Status: **OWNER VISUAL ACCEPTANCE PENDING** (not approved)
Source: `approved/50-games-full-20261211`, base commit `7e84e05e5635ad47330ad14d346cfa004f49d0c7`.
Working branch: `fix/game02-exact-approved-tarneeb-ui-20261211`.

## Defect in the rejected preview
The earlier `feature/game02-approved-tarneeb-ui-port-20261211` copied hundreds of extra CSS rules into the standalone page while also retaining Game02's separate `syrian-seat` wrapper and counter geometry. Selector collisions caused large overlaps. **Do not promote that branch.**

## Implementation boundary
1. Start from the untouched approved 50-game HTML, not the previous failed branch.
2. For Game02 only, expose Game01's approved `body[data-active-game=tarneeb]` styling, including all 13 existing stylesheet blocks and all four room themes. The actual rules remain `active.id=syrian` and `state.kind=individual, variant=syrian`; `body[data-rule-game=syrian]` marks the exception.
3. Retain Game01's `player()`, `playerCounter()`, `trixSeatHandBadge()` **byte-for-byte**. Add only Syrian-specific `syrianPlayer()`, `syrianPlayerCounter()` and `syrianHandBadge()`, matching Game01's DOM geometry and seating.
4. Share `approvedTurnRing()` and the existing exact 30,000 ms clock. Do not add a second 20-second timer, CSS animation, or fake countdown.
5. Share `lastTrickPanel()` exactly: real four-card trick with winner, in original upper-right placement and approved Theme 1–4 presentation.
6. Share center table, names, anonymous opponent card backs, real remaining card counts, card-deck and responsive hand exactly from Game01.
7. Share the upper-left 2-column "نحن / هم" score panel geometry. Syrian values show both team members' **individual points** as a pair; the sums of tricks are informational, and **do not determine victory**. Same original score panel size and class names, no extra large cards.
8. Syrian dealer carries the visible trump indicator (derivation from revealed card), not a Tarneeb-auction winner.
9. Syrian 2–13 individual bid choices use the approved bid-card appearance. A small CSS exception alone fits 12 bid cards. Other games retain their own bidding UI.
10. Each Syrian player's adjacent badge shows personal tricks and bid in the approved Game01 chip shape; green if reached, red if mathematically unreachable, neutral otherwise. No team-bid logic imported.
11. Original Syrian 41 engine, score calculation, low total (<11) redeal, dealer identity, finish rule (player >=41 and partner positive), and simultaneous qualification draw remain **byte-identical**.
12. Preview uses isolated local-storage key and defaults to Syrian, so a saved official Tarneeb game cannot be replaced by the preview.

## Evidence — executable and static tests
- Both JavaScript script sections compile.
- 50 games remain present; all original engines match byte-for-byte.
- Original Game01's three listed UI functions match byte-for-byte.
- All 13 CSS style blocks match; only a short Game02 scoped override is added in the first block.
- Original 30s ring outputs 30 and dash offset 0 at start, 20 and 33.333 at 20 seconds, and 0/100 at completion, always for the active seat.
- Game01 seat HTML and badges compared for all four positions.
- 37 focused latest seat/counter parity checks: 37 passed, none failed.
- 9 Game02/Game03 auction and bid-control parity checks: 9 passed, none failed.
- 60 complete Syrian 41 random-deal simulations: 3120 legal card plays, 780 collected tricks, zero engine/save errors.
- Syrian low-bid redeal and score/eligibility edge cases passed.
- Game03 400 bidding markup is byte-identical to the original.
- Current GitHub Pages preview is intentionally **not** the official 50-game root.

## Still required
The server-side connector cannot interact with a browser to certify visual geometry. A human must inspect real screen layouts at 320, 360, 390, 650 and desktop 1280+ widths under all four themes, in bidding, playing and last-trick states. Verify no overlaps and real turn-ring decrement. **Do not mark Game02 approved until explicitly accepted by owner.**

Preview:
`https://ibraheemodeh.github.io/fattet-l3bet/preview/game02-syrian41-owner-qa-20261211.html?play=syrian`

Preserved official reference:
`https://github.com/ibraheemodeh/fattet-l3bet/tree/approved/50-games-full-20261211`
