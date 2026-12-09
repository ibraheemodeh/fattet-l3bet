# Game #02 — Syrian 41: owner-requested five specific UI changes

**Owner order:** 2026-12-09
**Status:** IMPLEMENTED IN ISOLATED BRANCH; **NOT YET ACCEPTED**
**Branch:** `feature/game02-syrian-five-owner-ui-20261209`
**Base:** `audit/tarneeb-30s-ring-visible-pixels-20261209`

## Exact five-item scope
1. **Seats and cards:** four seats with separate trick-count badges, aligned at cardinal points; cards arranged for desktop and horizontal scroll on narrow phones.
2. **30-second name perimeter:** animated full duration from initial 30s, with remaining time after resume, no separate 20-second cycle.
3. **Last completed trick:** compact top-right box displaying actual four cards, players and trick winner, like approved Tarneeb. Before the first trick, display a placeholder rather than fabricated cards.
4. **Visible trump at player:** Syrian 41 determines trump automatically from the revealed last card; it has **no player who chooses trump**. The suit icon therefore appears at the real **dealer's seat**, labeled 'طرنيب [suit]' instead of falsely attributing an election to the bidder.
5. **Remove verbose tiles over table:** omit only five `Syrian41Hud` explanatory boxes; preserve results, four seat counters, current-phase controls, legal bids and trump info at dealer.

## Technical footprint
- `src/app.js`: exactly scope-gated Syrian 41 conditional changes for ring animation, trump badge, last-trick placeholder, and HUD omission. Existing Tarneeb branch is preserved in each condition.
- `src/syrian41-owner-five.css`: selectors bound to `body[data-active-game="syrian"]` only.
- `src/index.html` and `scripts/bundle.cjs`: load scoped stylesheet for normal page and offline single-file build.
- `test/game02-five-owner-ui.test.cjs`: six new UI/rules-safety assertions.
- **No edit to `src/engines/*`**; Syrian rules and scores are unchanged.
- **No change to `src/styles.css`**, original approved Tarneeb, game 400 or Trix shared CSS.

## QA and release
- [ ] GitHub Actions run and new tests inspected.
- [ ] Desktop visual screenshot.
- [ ] Phone-width visual screenshot.
- [ ] Owner opens game successfully and accepts/rejects modifications.
- [ ] Brian independently reviews with evidence (not claimed until actual review).
- [ ] Only then ask owner for final approval; no merge to main by default.

## No modification authorization
Game #1 Tarneeb is approved/frozen. Game #3 400 shares the individual engine, so all changes must be gated to `variant==='syrian'` and CSS body game id `syrian`.
