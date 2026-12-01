# Game 49 — Snakes and Ladders / الحية والسلم — Offline local-practice audit

**Source of public Jawaker rules:** https://blog.jawaker.com/snakes-ladders-rules/  
**English official wording:** https://blog.jawaker.com/en/snakes-ladders-rules-en/  
**Branch:** `feature/rules-audit-50-20261126`  
**Review date:** 2026-12-01

## Officially documented public behaviors
- Two or four seats; automated dice determines order of players before the game.
- Dice-driven moves, snakes/ladders, and first player who reaches the finish wins.
- Special obstacle categories: spikes (move back), trap (fall), and bouncer (one square forward).
- Seven action cards/powers: switch, multiplier, advancement 1–3, red button, blizzard, shield, and reverse.
- A player can hold only one card at a time, use one card only **before** rolling, and should use the existing held card before taking a new one.

## What the Fattet L3bet app actually covers
- Local HTML mode with 2 or 4 participants (one human, remaining seats AI), distinct from separately available classic mode.
- Card pickup, one-card inventory, activation before rolling, all seven powers, and all three obstacle types.
- Custom, **unverified** fixed obstacle and power-up square locations. These are demonstration placements and must not be presented as Jawaker's real board.
- The **classic** extra mode still begins with seat 0, but every new **Jawaker-inspired practice UI** game with 2/4 seats now automatically uses a dice-based opening-player draw, including seat-count changes and restarting a match. The UI also allows a confirmed re-draw. The engine's explicit no-draw legacy API remains available for test fixtures; it is not the practice UI default. The local tie re-roll algorithm and 24-attempt fallback are **not independently verified Jawaker rules**.
- The local engine requires an exact move to 100. That exact-roll requirement is **not established by the official public rules**.
- 'Reverse' currently reverses turn order for one turn; the published wording does not precisely define whether this is turn order or movement direction.
- Trap moves back five spaces locally, and the source does not state a numerical landing result. This is an unverified local interpretation.
- No public multiplayer match or external-network proof; no real 2/4-human lobbies, production security, actual official Jawaker obstacle map, or exact visual parity.

## Source-pinned CI checks
Initial code SHA `711fb103929967a4ce64426a71da83959c0c9543`:
- **16/16** focused Node tests PASS, including 500 newly simulated full matches plus 100 prior complete practice matches.
- The 500 new matches: **32,834 dice rolls, 2,634 power activations, 511 JSON saves**; all seven power types exercised with an independent local-layout movement oracle.
- **Chromium and Edge PASS**, each completing a local two-player and four-player HTML match with one human against bots, state restoration and 13 viewport sizes, and desktop/mobile screenshots.
- Focused test run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46625435585
- Latest UI correction explicitly labels the mode local/Jawaker-inspired and explains that mapped square positions are experimental. Any later source changes require fresh green checks on their own source SHA.

## December 1 starter-draw and restart fix
- Optional new-game dice draw and saved starting player implemented on feature branch. Restarts now preserve the selected 2/4-seat practice mode and the draw option while generating a fresh session key.
- New deterministic dice/tie/DOM/restart tests plus 500-match local-oracle suite passed under the combined 48–50 CI: **112/112** on source SHA `703c15c7b0a4768580028068c54be47b3c1e1adc`.
- Focused game49 browser/rules gate fully green at the same source SHA: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46630408899
- Latest aggregate browser and full repository checks should be consulted separately before inferring all-50 HEAD acceptance. The dice draw supports local practice; it does not prove Jawaker's unpublished tie-break implementation or exact map.

## December 1 automatic opening-dice UI parity correction
- Official Arabic and English Jawaker articles both say a dice draw determines the starting player. The prior practice UI made this opt-in, which was a confirmed source mismatch.
- The local practice UI now performs the dice draw automatically for 2/4 seats; restart regenerates the draw, while classic remains unchanged. Human can explicitly confirm another draw.
- **Source SHA:** `6b77e1df8a8cab1c7731842727ec0913a84df6dd`.
- Focused game49 Node/Chromium/Edge workflow: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46667124163 (**3/3 SUCCESS**) with two complete real-browser 2- and 4-seat matches per browser, opening dice, state reload, and 13 viewport widths.
- This closes only the documented automatic-start difference. Jawaker's exact tie handling, official board tile map, Reverse movement semantics, trap depth and finish policy are still **unverified**. Keep `fullAccepted=false`.

## Acceptance decision
The current evidence supports **an offline local practice game** with tested 2/4-seat mechanics. It does NOT justify claiming full official Jawaker gameplay parity until a reproducible public board source, exact card semantics, the official dice tie-break procedure, and verified obstacle values are available. Even if the local-mode CI is green, `fullAccepted=false` remains mandatory.

The tracked acceptance registry should separate local-practice acceptance from full competitive / official rule matching. No change is permitted to `main` or Windows before user-approved web sign-off.


## December 1 independent official obstacle spot-check (thorn / bouncer / reverse)
Official primary references checked 2026-12-01:
- Arabic Jawaker article: https://blog.jawaker.com/snakes-ladders-rules/
- English Jawaker article: https://blog.jawaker.com/en/snakes-ladders-rules-en/

| Published Jawaker behavior | Local practice behavior verified in source and tests | Parity decision |
|---|---|---|
| Spikes / `الشوك`: move **one square backward** | `snakeResolve` uses `kind==='thorn' ? Math.max(1,to-1)`; `test/jawaker-snakes-practice.test.cjs` tests a thorn landing at 13 → 12 | **MATCH at rule level**; exact official spike tile placement unknown |
| Bouncer / `الدافع`: move **one square forward** | `snakeResolve` uses `kind==='push' ? Math.min(100,to+1)`; same test covers landing at 39 → 40 | **MATCH at rule level**; exact official bouncer tile placement unknown |
| Trap / `صندوق الفخ`: player falls | Local prototype moves backward **five squares** (`to-5`), which is not specified by the official article | **UNVERIFIED**, not official parity |
| Reverse / `التراجع`: flips player movement for one turn | Local prototype changes *turn order* by setting `s.reverse` for a single roll | **UNVERIFIED**; official published wording is not specific enough to establish turn order vs. board movement |
| Dice selects opening player | A local dice-based draw is automatic on the 2/4-player practice UI; original official tie algorithm remains unknown | **PARTIAL** |

This is a **source-to-implementation review** of explicit mechanics, not proof of the official board geometry, competitive networking, or 100% gameplay parity. Earlier focused Game49 [Node, Chromium and Edge workflow 46697716867](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697716867) completed successfully on source SHA `bf6651a95d9ea3616f3cf9f0587c7f4f9e464f7c`. Keep `fullAccepted=false`; no speculative rule changes, no Windows or `main` merge.
