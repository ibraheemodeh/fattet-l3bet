# Game 01 — Tarneeb post-acceptance code audit and modularization gate
**Project:** فتّة لعبت (Web/HTML first)  
**Branch:** `feature/rules-audit-50-20261126` — do NOT merge `main`.  
**State:** **OFFLINE WEB CODE AUDIT CLOSED 3 DEC 2026** — owner Web UX approval, same-source Node 1371/1371 + Chromium/Edge + offline HTML publish, no observable changes. Global online/production gates explicitly deferred. See [final offline closure](GAME01_TARNEEB_FINAL_OFFLINE_CLOSURE_20261203.md).

## Required order, no shortcuts

1. Complete Game 01 functional parity gates: dealer/shuffle, bidding 7–13 as chosen by owner, 13 = كبّوت, legal follow suit, trump and winner resolution, contract scoring and targets, round/end transitions, saving/restoring, local bots, desktop/mobile GUI.
2. Run all required JS/browser tests on an **exact immutable source SHA**, review screenshots, resolve all reproducible P0/P1 UI faults. Jawaker all-four-pass behavior is not explicit in the official published article; no unwarranted "100% parity" claim.
3. Obtain the **owner's explicit final acceptance** for the Web/offline Tarneeb experience, separately from the CI verdict. Keep `fullAccepted=false` until then.
4. Enter the **post-acceptance code-review and decomposition** described below. Treat the accepted behavioral output as the immutable baseline.
5. Rerun deep regression, browser and packaging gates against the refactored source SHA; fix and rerun on any failure. Seek renewed owner UX sign-off if user-facing behavior changed. Do not move to Game 02 until completion.

## Current source map (verified from repository)

| File | Current role | Refactoring risk |
|---|---|---|
| `src/engines/tarneeb.js` | Tarneeb-specific state, shuffle/deal, auction, trump, turn/trick, settlement, bot | High: scoring and save compatibility |
| `src/engines/cards.js` | Shared 52-card shuffle, hand sorting, legal-following, trick winner/pick | High: used beyond Tarneeb; **do not alter without 50-game regression** |
| `src/app.js` | Shared app shell and 50-game event handling; Tarneeb bidding, table/HUD, result descriptions and round toolbar | High: UI extraction impacts other games |
| `src/catalog.js` | Tarneeb's owner-approved in-game bid 7–13 rules description | Medium: parity and accessibility wording |
| `src/index.html` | Ordered script tags load shared engine, Tarneeb engine, other games, app | High: loading order |
| `scripts/bundle.cjs` | Builds self-contained Web HTML by inlining each script in `src/index.html` | High: the Web download must stay offline-playable |
| `test/harness.cjs` | Loads scripts from `src/index.html` and runs real DOM click integration under `linkedom` | High: split must preserve test bootstrap |
| `test/e2e/tarneeb_chromium_smoke.py` | Full-match Chromium/Edge browser smoke and scoring consistency | Mandatory acceptance |
| `test/e2e/tarneeb_viewport_gate.py` | 13 sizes, bid-to-trump-to-play UI, geometry and screenshots | Mandatory acceptance |

## Detailed post-acceptance review checklist

- **State model:** enumerate and document `phase`, `turn`, `dealer`, `round`, `hands`, `trick`, `tricks`, `passed`, `auction`, `bid`, `bidder`, `trump`, `history`, `scores`, `winners`, `target` and serialization invariants.
- **Rules-engine boundary:** extract *only after baseline acceptance* Tarneeb auction and transition rules, round scoring, bot bidding/playing, input validation and shuffle safety into narrow modules while keeping a stable `Tarneeb` facade. No broad rewrite.
- **UI boundary:** separate Tarneeb-specific bidding/HUD/trump/round result presentation into one scoped view component with injected shared `card`, `hand`, `player` and escape helpers. Other 49 game interfaces must render identically.
- **Compatibility:** preserve persisted `fattet-l3bet-v1` saves, public `Tarneeb.create|legal|bid|trump|play|collect|next|bot|scoreRound` contract, and published offline HTML. Update any old source-extraction tests that depend on contiguous functions in `app.js`.
- **Security and robustness:** invalid RNG/NaN/Infinity; invalid bid, trump, turn or card; failed-action immutability; import of malformed saved state; double-click/timer overlap; resume mid-trick; XSS-escaped player names; no cross-game regression.
- **Scoring:** independent oracle for all bids 7–13, each team, success/failure, one-person 13-trick sweep (+26) versus shared partner sweep (+16), both contracted and defending 13-trick events; 31/41/61 point targets and exact winning team.
- **Game flow:** 52 unique cards/13 per seat; legal following suit; trump/tie ranking; exactly 13 tricks per scored deal; no duplicate play; capture last trick; auction pass; all-pass redeal confirmed by owner on 2 Dec 2026, including next-dealer rotation and no score.
- **AI:** bot never chooses an illegal move, bot never freezes the game, full match reaches a terminal state across varied seeds and targets.
- **GUI/UX:** screenshot/manual visual audit at 320/360/375/390/414/560/650/651/700/768/850/1366/1920px in Chromium and Edge; focus, touch targets, readable scores, RTL, card overlap/scrolling, each bid 7–13, 13 كبّوت.
- **Packaging:** `npm run build:web`, `scripts/verify-web-preview.cjs`, `npm test`, full Tarneeb browser workflow; identical content hash of *tested* and *published* HTML.
- **Gate:** all checks pass on same refactor SHA, result evidence logged; human owner agrees if presentation/behavior changed. Only then close Game 01 *including code audit* and move to Game 02.

## Current verified engineering evidence — not final acceptance

A reproducible defect was found by direct execution of the real engine on 2 Dec 2026: an invalid RNG could silently insert an undefined card and a failed `next()` could advance the round before shuffle completed. This was fixed **only in Tarneeb** by validating each draw and committing round/dealer mutations after the entire deal is generated:
- [Engine fix](https://github.com/ibraheemodeh/fattet-l3bet/commit/534d82292d510dc5f6cb3db94ca063059af67ac3)
- [Four new atomicity regression tests](https://github.com/ibraheemodeh/fattet-l3bet/commit/3b05a0654640bea45e92573c078f22e238fb44ba)
- Exactly these four committed test callbacks were run under a V8 interpreter with a compatible minimal assertion shim, **4/4 passed**. Not an official `node --test` CI verdict.
- Additional direct V8 game-engine oracle: **450/450 complete matches**, **5,851 scored deals**, **304,252 legal card plays**, **76,063 independent trick-winner checks**, **0 observed discrepancies** across three target scores. Not Chromium/Edge UX acceptance.
- Prior 300-match run (4,156 scored rounds, 24 all-pass redeals) is recorded in the [Game 01 closure board](GAME01_TARNEEB_GUI_CLOSURE_20261202.md), which also records 7–13 display as the owner's explicit choice.

**Current remaining gates (updated 2 Dec 2026):** the all-four-pass redeal and immediate bid-13 auction closure are owner-confirmed; the 13-trick scoring rule is now also owner-confirmed: **26 if one player alone wins all 13, 16 if the two partners share all 13**, independent of the bid. Engine tracks four per-player trick totals and versioned history. Technical browser/Node testing was previously successful on SHA `5f364922`; the revised scoring has a separate run and requires a **new same-SHA SUCCESS**, alongside owner hands-on UX approval. The penalty on a failed 13 bid is not yet confirmed by owner. **Game01 remains `fullAccepted=false`**.

## Execution log — 3 December 2026

- Owner explicitly accepted Web/offline Game01 following successful 1365/1365 Node tests (run 47050242168), Chromium/Edge (47050241896), and web publish (47050233848), all tied to baseline SHA `5d95acd69938f137298dc24300fff94e903c4ba9`.
- First low-risk extraction: move unchanged fullSweepPoints/scoreRound functions into `src/engines/tarneeb-scoring.js`. Keep `Tarneeb.scoreRound` facade, save v4 failed Kaboot -16, historical v3 -13 compatibility. Add ordered browser script and isolated module contract tests. No shared cards.js or app.js modifications.
- Pre-commit V8 A/B check: 30 complete seeded games, 232 scored rounds, 16,707 state/validator comparisons, zero differences. Full Node/browser/offline HTML CI remains mandatory on the refactored commit.
- Remaining: certify exact-SHA browser and general suite, evaluate UI boundary extraction, final code audit and retest. UX signoff is not online multiplayer parity.
- **Scoped UI extraction:** original `tarneebRoundHud` moved unchanged to `src/views/tarneeb-hud.js`, supplied with the same shared `C` card assets and `esc` sanitizer through an app.js facade. 120 combinations across six phases/five trumps/four bids were byte-for-byte identical in isolated V8 before commit. New DOM/module tests lock the script order and five HUD fields. No shared rendering code or CSS rules modified. Rerun full Node/browser/HTML gates on final SHA.

### Final audit completion — 3 Dec 2026

Scoped scoring extraction and Tarneeb-only HUD extraction completed in `c15d33e6a9748bb7f0f3c34359ce88a27825788c`. Actual Node suite [1371/1371]( https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053329300 ) GREEN; browsers [https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053329201](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053329201), HTML [https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053322024](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053322024), cross-game DOM saves [https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053322131](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053322131) all GREEN on the same immutable SHA. 60 A/B full matches, 495 scored rounds, 35,639 state/validator checkpoints and 120 HUD markup comparisons showed no differences vs accepted baseline. **Game01 offline code audit closed**; do not reinterpret as production network certification.
