# Game 04/50 — Trix Complex (solo) | Final acceptance of the offline Web implementation

**Decision issued 29 November 2026: `FINAL_ACCEPTED` for the explicitly scoped, browser-playable, offline solo Game 04.**

This is a technical release-quality acceptance of the Game 04 standalone HTML implementation, **not** a claim of pixel-for-pixel reproduction of Jawaker, compatibility with multiplayer/server accounts, or 100% parity for every undocumented proprietary variant.

## Exact code and artifact under approval

- Development branch: `feature/rules-audit-50-20261126`.
- Final tested branch commit: `cf499f7c6977d98de29018ab34428fc9ce19d5b8`.
- Single-file official game HTML candidate: [`gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html`](../gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html).
- Final standalone HTML Git blob SHA: `11b809aaa20977c951233e804678922d57b8d962`.
- Immutable source snapshot embedded in the HTML and the exact-rebuild checker: `e5fb01642fd53acca04f60c53892550d2b53c161`.
- Game engine `src/engines/trix.js` blob SHA: `71fbd2b31b2e812c874d69cd999b2203ffabec65`.
- `scripts/qa/check_trix_latest_html.cjs` checks **exact equality** between rebuilt source and the published HTML on the CI runner.

## Full repository CI — confirmed green

- [Full `npm test`, build and audit run 46235389480](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46235389480): **SUCCESS** on the final branch commit; **732 tests PASSED, 0 FAILED**; `npm run build:web` PASSED; dependency audit PASSED. Windows job intentionally skipped on feature branch. No game 04 production engine rule was weakened to fix unrelated invalid test fixtures.
- [Production web preview build/test/publish run 46235385349](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46235385349): **SUCCESS**.
- Previously failing eight tests were fixed without masking actual errors: four Trix legal-move/scoring fixtures, three Syrian 41 state/test expectations, one Tarneeb configured-player identity expectation. In addition to the fixed test cases, Syrian 41 seeded matches and Trix doubling score oracle were independently checked; **the full native Node test run is the authoritative PASS evidence**.

## Real Chromium **and** Microsoft Edge final gates

[Cross-browser final workflow run 46235385287](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46235385287): **SUCCESS** at exact branch head `cf499f7c`. All three jobs — `chromium-complete`, `edge-complete`, `rule-engine` — completed successfully.

| Acceptance gate | Chromium | Microsoft Edge |
| --- | --- | --- |
| Four original HTML matches with human input and bots | **4/4 PASS** | **4/4 PASS** |
| Eight contracts × four matches per browser | **32 PASS** | **32 PASS** |
| Special full match with `sequence` selected before `complex` in kingdom 1 | **PASS** | **PASS** |
| Real browser button events | **PASS** | **PASS** |
| 13 responsive viewport sizes, 320 to 1920 px, with no document horizontal overflow | **13/13 PASS** | **13/13 PASS** |
| Native `localStorage` state survives reload in contract/double/play/sequence | **PASS** | **PASS** |
| Closed double H13 concealed until reveal | **PASS** | **PASS** |
| H13 doubling survives actual reload and gives original owner points | **PASS** | **PASS** |
| Independent accounting of all 13 complex tricks including nonzero H13 double | **13/13 PASS** | **13/13 PASS** |
| Legal human play and completion without stalls | **PASS** | **PASS** |
| Exactly one saved final record per complete game | **PASS** | **PASS** |
| Browser `pageerror` entries | **0** | **0** |

The 13 responsive widths used in the acceptance gate: 320, 360, 375, 390, 414, 560, 650, 651, 700, 768, 850, 1366, 1920 px. CI captured real in-game screenshots for five sizes during regular trick-taking and sequence phases; artifacts are attached to the workflow run as `game04-chromium-ui` and `game04-edge-ui`. The mobile hand was adjusted to a scrollable, legible card strip in the pinned artifact, and the visual screenshots were examined at 320 and 390 px.

## Official Jawaker published-rule traceability

Source: [Jawaker Arabic Trix Complex rules](https://blog.jawaker.com/trix-complex-rules/), plus [Jawaker closed-doubling update (14 November 2025)](https://blog.jawaker.com/en/closed-doubling-en/).

| Published mechanism | Code and verified check |
| --- | --- |
| Four players, standard 52-card deck, 13 per player | `Trix.create` and independent seeded oracle; real browser hand/deck assertions |
| First kingdom belongs to player with 7 of hearts | `Trix.create` derives `king` from `H7`; real UI reverse-order fixture pins H7 ownership |
| Four kingdoms; each has complex and sequence; next king is to the right | `contracts`, `next`; all final browser matches have eight contracts |
| Complex trick lead suit must be followed, highest lead suit takes trick | `legal`, `play`, `Cards.winner`, independent 500-match oracle |
| Complex penalties: each trick −15; H13 −75; each queen −25; each diamond −10 | `penalty` and `play`; 13-trick independent real-browser score checks |
| Doubling permitted for owned H13 and Q cards; taker loses extra base penalty, owner gains base penalty | `eligible`/`double`/`play`; unit oracles, browser nonempty H13 doubling |
| Closed doubled-card choices hidden until start | `closedDoubling`, `pendingDoubles`; real-browser secrecy, actual reload, reveal |
| Sequence rows start with J and extend by adjacent rank; pass only when no legal move | `legal`/`play`/`pass`; 500-match independent oracle and real browser four-match gate |
| Sequence finish scores +200/+150/+100/+50 | `advanceSequence`; full seeded score-oracle |
| Winner is highest aggregate solo score; ties treated as draws | `end`/`resultView`; draw regressions and browser saved-record assertions |

## Scope limitations and reproducibility

This sign-off is **FINAL for the current offline, single-player-vs-bots Game 04 Web artifact only**, not for other games (including Game 04 partner variant), a Windows/iOS/Android executable, remote multiplayer, login, or absolute Jawaker 100% parity. Future modifications to the game source, styling, input behavior or bundled HTML **must be retested** and create a new approval record. Windows packaging and `main` branch merging are **not** part of this sign-off and were not performed.

This document supersedes the historical `PARTIALLY_APPROVED_OFFLINE` status for game 04 only. It does not imply that the remaining 46 games have been accepted.
