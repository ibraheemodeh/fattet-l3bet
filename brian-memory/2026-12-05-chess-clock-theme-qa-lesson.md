# Brian lesson BL-014 — Chess clock vs cosmetic-only UI state (5 December 2026)

Project: Fattet L3bet. This is reproducible operational memory, not a change to model weights.

## Evidence
- [Dual-theme initial browser gate](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47498001014) ran native Chromium and Edge with real HTML, 50 games, 390×844 mobile and 1366×900 desktop, switching 2→1. Both browsers passed 49/50, 196 of 200 checks and 196 captured screenshots. The unique failure was Chess on the first Theme 2 switch on desktop.
- Source observation: `src/app.js` binds the theme picker as a dialog. Its `close` event invokes `schedule()`, and the Chess branch of schedule invokes `chessClockTick(s)` to debit elapsed wall time from only the currently active player's clock. Thus serialized Chess state may legitimately differ in `clock.lastAt` and `clock.remaining[turn]` even when no gameplay was changed by the visual theme.
- Test fix PR [#84](https://github.com/ibraheemodeh/fattet-l3bet/pull/84), candidate SHA `e29bb227a1b3d106a9aa9c9ba0b36c1f1e29d8eb`:
  1. Preserve byte-for-byte equality of Chess **non-clock** state, including board FEN, moves, turn, phase, result, draw offers.
  2. Preserve match ID/key and all records exactly.
  3. Require non-active player's clock **unchanged**.
  4. Require active player's clock to be non-increasing and its decrement bounded by measured elapsed wall time with a 1-second tolerance.
  5. Continue exact full-state equality for all other games.

## General prevention
Do not blindly compare an entire game-state JSON blob when the state includes an intentional real-time clock. First classify volatile fields, then constrain them with stronger monotonic and conservation assertions; keep all deterministic fields strict. A test found a **false positive**, not verified evidence of a Chess gameplay bug.

## Completion status
The candidate Chromium/Edge repeat test and whole-repository CI must finish SUCCESS **before** recording the new theme gate as accepted or merging the PR. The first failed run remains historical evidence, not a passing signoff.

## Verified closure — merged PR #84
- PR #84 merged to Web development only as commit `a7e527edb5501830ccaf262f8c1d39fbfd5c9c9e`.
- [Exact PR browser run 47498290700](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47498290700): **SUCCESS**, Chromium and Microsoft Edge each completed 50/50 games, 200 actual theme switches and checks, 200 screenshots and 100 native reloads. Zero detected test issues.
- [Exact PR general CI 47498290707](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47498290707): **SUCCESS**, 4 Node shards plus audit.
- Browser rechecks on the *merged* source are tracked separately under GitHub Actions; previous PR success does not imply post-merge runs finished.
- A more extensive 15-width x 50-game x 2-theme cross-browser guard was proposed in [PR #85](https://github.com/ibraheemodeh/fattet-l3bet/pull/85), requiring its own results before any merge or acceptance statement.
