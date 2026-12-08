# Game07 — Trix Solo (تركس فردي) · Owner Review Preparation · 2026-12-08

## Status
**NOT YET ACCEPTED BY OWNER.** Games 01–06 are approved for local offline Web/HTML against computer (**6/50**).
Owner request: «اكمل بالكامل للعبه السابعه قبل اختبارها» — complete technical implementation and QA before showing the final owner-review version.

Tracking: [Issue #142](https://github.com/ibraheemodeh/fattet-l3bet/issues/142).
Branch: `feature/game07-trix-solo-final-uat-20261208` (based on approved Game06 branch). `main` untouched.
Network multiplayer and native Windows/iOS/Android remain deferred.

## Official Jawaker rules reviewed
- https://blog.jawaker.com/trix-rules/
- https://blog.jawaker.com/en/closed-doubling-en/

Solo game with four competing players **without partnerships**. 52 cards; first kingdom holder of H7; 4 kingdoms each with 5 selectable requests in any owner-chosen order, **20 deals**.
Requests: K♥ -75, Queens -25 each, Diamonds -10 each, tricks -15 each, Trix finish 200/150/100/50.
Follow suit when possible. Trix begins with Jack and grows to Ace/2; pass only if no playable card. K♥ and Queens support owner-only double with doubled taker penalty and bonus points to the declarer.
Closed doubling conceals **all** declarations until the fourth player decides; no private card identity may appear in the public DOM beforehand.
The highest **individual** cumulative score wins; ties among highest individuals count as a draw, even if opposite seats' combined score would imply a different team outcome.

## Game07 changes
- `src/engines/trix.js`: enable closed doubling for exact variant `trix`; computer players may selectively double defensible cards while earlier approved game rules remain intact.
- `src/app.js`: enable same real 20-second legal fallback and saved clock (including modal and pause/resume) for exact solo variant; four kingdom cards show **all four individual kingdom point totals** as 2×2 compact chips, without a second toolbar scoreboard or false team total.
- `src/styles.css`: port agreed Game06 four-seat responsive green/gold table to solo; retain four independent counters and compact last trick. Individual scores are readable at 320px with full accessible names.
- Tests: `test/game07-trix-solo-rules-uat-20261208.test.cjs` (500 complete 20-deal randomized match checks, scoring and winner oracle); `test/game07-trix-solo-ui-uat-20261208.test.cjs` (individual score DOM, privacy, legal 20s play/pass, expired saved turns, modal/reload and themes); `test/game07-trix-solo-full-ui-human-play-20261208.test.cjs` (four full 20-deal matches **via real DOM human buttons**, manual doubles, theme and resume, result recorded once).
- Workflow: `.github/workflows/game07-trix-solo-final-uat.yml` runs Game07-focused tests plus accepted Game06/Game05 regression checks; full repo `npm test`, standalone offline HTML verification, artifact upload ONLY when all gates pass.

## Acceptance gates
- [x] Source implementation and standalone web build.
- [x] Focused Game07 + Game05/Game06 integration gate passed in CI run [#47996977237](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47996977237) (focused step only at documentation creation).
- [ ] Project-wide full `npm test` and independent HTML checks complete on latest source.
- [ ] Direct Chromium desktop/mobile screenshots and interactions with exact CI-built artifact.
- [ ] Package GitHub-tested HTML into owner-review ZIP and verify offline startup and game-specific initial state.
- [ ] **Owner tests and explicitly approves Game07**. Until then count stays **6/50**, and no move to Game08 under the one-game-at-a-time acceptance plan.

## Final review-ready source update — 8 December 2026

- Fixed one **outdated** automated Trix test that assumed open doubles remained the default. The public official Jawaker update defines closed doubling; the revised test verifies the current closed default and separately verifies explicitly saved old open-doubling matches still work.
- [Game07 project-wide run #47998003024](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47998003024) succeeded with **51/51 focused tests, 1,703/1,703 project tests, and 22/22 offline HTML checks**.
- Final solo visual refinement from real Chromium inspections: mobile four scores per kingdom now display in four readable rows inside each of the four 2×2 kingdom cards. Expanded north/south player labels at 320px to avoid timer-ring/card-counter collision, without altering earlier approved games. Source CSS commit `0a2e8c6df67ae6bcfb1150c316b8dda794a0068b`.
- [Final visual run #47998600296](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47998600296) passed; the self-contained HTML from exact branch source `fbb4573464c792fcbd23c0969df5a7c89e22cabf` opened correctly in headless Chromium on **1440×900, 390×844, 320×720**: 4 players, 4 independent counters, 4 kingdoms, 16 individual score chips, 20 contract indicators, exactly one glowing turn-ring, no page errors, and no horizontal overflow.
- [Complete regression for the final CSS source #47998567202](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47998567202) is separately tracked; do not claim success until completed.
- Standalone Game07 owner-review HTML and ZIP have been assembled from the CI-verified visual artifact. Only the default game launcher is set to `trix`, leaving rules, UI, and timers unchanged.
- **Acceptance is not automatic**; Game07 stays unapproved, leaving **6/50** owner-accepted offline Web games until the owner explicitly approves.
