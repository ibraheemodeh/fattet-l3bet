# Brian UI review — compact result beside last trick (7 Dec 2026)

## User correction
After seeing a tall textual result-card mockup, the owner rejected it: the result must be **immediately beside** the actual previous trick and visually improved in a distinct style, not placed as a separate oversized stack.

## Concrete solution
- Wrap the truthful `trixKingdomResults(s)` and `lastTrickPanel(s)` into one compact `[data-trix-summary-pair]` row **above** the felt. This is DOM flow, not absolute overlay.
- `direction:ltr` only on the two-column wrapper to keep scores LEFT / previous trick RIGHT in an RTL Arabic UI. Apply RTL again to each card's content.
- Left scorecard uses a deep green surface, cream/gold tiny kingdom number, large numeric team tiles, four compact kingdom owner/contract/points rows. Right previous-trick panel retains actual public cards and clockwise seat positions.
- The empty previous trick is a neutral placeholder; never synthesize an unplayed card.
- Mobile 320px+ uses `minmax(0,...)` grid columns and small slots, never overlaps the player's 13 cards. No hidden hand data or pending doubled cards enters either panel.
- Previous styles relied on a large `padding-top:275px` and absolute coordinates, so CSS resets the kingdom-specific table back to normal flow.

## QA
- New DOM test requires the two siblings in order, zero real previous trick cards in the placeholder, and no leaked pending double.
- Existing last-trick test updated from the obsolete direct-sibling source regex to the new `${summary}<div class="felt-table` arrangement.
- Keep Game05 owner approval outstanding until human gameplay, and do not merge into main.
