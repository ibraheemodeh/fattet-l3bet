# Brian — 2026-12-05 four-game browser regression, actual CI evidence

Source branch: `feature/rules-audit-50-20261126`; merged fix: `e7a556d1fc542821da963aa06a0154c6268da039` ([PR #83](https://github.com/ibraheemodeh/fattet-l3bet/pull/83)).

## Verified failure pattern
- Game04 `47496378510`: both Chromium and Edge failed at `resume_flow.py:9`, rules oracle PASS.
- Game05 `47496378617`: identical Home-vs-Game startup failure; rules oracle PASS.
- Game06 `47496378499`: identical failure; rules oracle PASS.
- Games07–08 `47496378471`: Game07 Chrome/Edge identical failure; Game07 and Game08 oracles PASS.

This was **not four independent game-rule failures**. Tests injected a real unfinished active match into native localStorage at the un-hashed base URL and reloaded. The app correctly opened Home; the QA helper incorrectly required Game.

## Fix and accepted evidence
- Shared browser helper accepts a *genuine saved active match* restored either on Home or direct `#game`, navigates via visible UI to Resume, checks final `#game` and byte-for-byte unchanged native localStorage.
- Workflow dependency filters for games 04, 05, 06, and 07–08 now include the helper and PR triggers.
- Exact candidate SHA `14fa6a08ab826bf36e47152a9e22ac3018f94b5b`:
  - [Game04](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47497147975): independent rules + Chromium + Edge SUCCESS.
  - [Game05](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47497147930): independent rules + Chromium + Edge SUCCESS.
  - [Game06](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47497147950): independent rules + Chromium + Edge SUCCESS.
  - [Games07–08](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47497147957): Game07 independent rules + Chromium + Edge, Game08 independent rules SUCCESS.
  - [General PR CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47497147942): 4/4 Node shards and audit SUCCESS.

## Prevention protocol
1. Before treating repeated 30-second Playwright timeouts as engine failures, gather all failure traces and cluster them by first common failed selector and route.
2. Distinguish startup from Home after storage injection vs reload while `#game`; both are valid browser entry states.
3. Treat source-independent rule oracle and live-browser flow as separate acceptance axes.
4. When modifying a shared helper, wire *every impacted specialized workflow* to path filters and pull-request triggers. A green general test suite does not establish green browser suites.
5. Monitor post-merge runs separately. Prior PR CI success never means post-merge CI has run or that the 50-game rules are fully accepted.

No modification of model weights: this is an auditable process memory. No change to `main`, native Windows packaging or deferred network hosting.
