# CHG-20261209-GAME01-TABLE-20-PERCENT-SMALLER — Brian visual review

**Owner request:** `صغر حجم الطاوله مقدار 20 بالميه`.

Game 01 Tarneeb remains owner-approved and LOCKED; the direct request authorizes ONLY shrinking the physical felt/table geometry by 20% in this review variant, NOT a new final acceptance.

## Exact scope
- Base: `feature/game01-table-size-polish-20261209`.
- Review branch: `feature/game01-table-20-percent-smaller-20261209`.
- Source modified only `src/game01-owner-layout.css` with an appended Tarneeb-only CSS override. Code change commit: `38442299d533c32d32f448fe4d8689db2ab2095c`.
- Desktop/tablet/mobile felt width changes from 100% to 80% of its available previous width. Desktop maximum changes from 980px to 784px.
- Desktop min-height clamp 390px/48svh/540px to 312px/38.4svh/432px. Tablet 385px/50svh/520px to 308px/40svh/416px. Phone 355px/48svh/460px to 284px/38.4svh/368px. Phone <=360px 360px to 288px.
- Adjust table rim border and curve proportionally by factor 0.8. Keep center via margin-inline:auto. Allow player seats and their own face-down fan outside the felt table edges with overflow:visible.
- **Do not scale** opponent cards, player's own cards, names, score panel, last trick, buttons, theme colors or timer. No JavaScript modifications. No modifications in main or any other games.
- Preview page https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Table-20-Percent-Smaller-20261209.html; Pages commit `2453925d8747bb31220dfb8520a344c9c7d25cd7`.
- Static checks: previous standalone preview restored byte-for-byte after removing only the appended style, source CSS append-only, one-click two-theme toggle and seat-anchored cards unchanged. New CSS targets Tarneeb felt only.
- **Caveat:** physical table dimensions calculated as 80% of previous responsive geometry. At very narrow device widths, player name cards/fans are kept original size and their overlap needs owner visual inspection; do not assert complete visual acceptance. GitHub Pages run `48296730372`; verify successful conclusion before stating deployment ready.
- **Status:** `PENDING_OWNER_VISUAL_REVIEW`; do not merge or finalize without owner approval.
