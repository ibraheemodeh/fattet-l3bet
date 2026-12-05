# Game 38 — Bank El-Haz (بنك الحظ) | FINAL_ACCEPTED_OFFLINE_WEB
**Scope:** Four-seat offline HTML/web human-vs-bots Bank El-Haz game against the *published* Jawaker rules only. Not online multiplayer, exact proprietary game/deck, Windows, or 100% unpublished rules parity.
**Verified gameplay source SHA:** `dc4d80f4feddfa3dcf20af6d9ce9dc9d03ec7228`
**Latest test-corrected head:** `e1b4176eaff7c01e406ceb0fbdb1dedf052d123f` (only legacy regression test changed, not gameplay)
**Branch:** `feature/rules-audit-50-20261126`
**Acceptance date:** 2026-11-30

## Official published rule references
- Arabic: https://blog.jawaker.com/bank-al7az-rules/
- English: https://blog.jawaker.com/en/bank-al7az-rules-en/
- Official Bank El-Haz card gallery (visual reference only; card distribution not machine-proven): https://blog.jawaker.com/bankelhaz-cards/

## Verified game behavior
- Five-card initial hand per seat, drawing 2 each turn or 5 when hand is empty; no more than 3 action steps each turn.
- Dealer recorded and randomly selected; initial active seat is `(dealer+1)%4` in local counterclockwise seat ordering.
- Win by collecting 3 complete distinct-color property sets; exact local deck 106-card uniqueness and conservation tested (the **published official page does not independently verify exact deck composition**).
- Kiosk/house then cafe/hotel on complete land sets; black rail/utility sets exclude building.
- Rent/color eligibility, two rent-doubling cards cost extra steps, free reallocation only on owner's turn, No!-counter-response semantics.
- Bank contains deposited money and banked action cards, with only opponents' bank monetary totals exposed in the HTML UI.
- Payment from bank or exposed property, not private hand; no change. Complete-set scores re-evaluated after property transfers.
- Real HTML human actions, bot turns, bank payment interactions, match recording, 13 responsive viewport sizes and native localStorage save/reload.

## Source-pinned CI evidence (gameplay code unchanged across one test-only commit)
| Evidence | Result | GitHub |
|---|---|---|
| Independent Bank38 Node tests, official goldens and 500 complete seeded matches | 13/13 PASS | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46488595207 |
| Chromium real original HTML, two full 4-seat games | PASS; 13 viewports, localStorage, no pageerrors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46488595207 |
| Microsoft Edge real original HTML, two full 4-seat games | PASS; 13 viewports, localStorage, no pageerrors | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46488595207 |
| `npm run build:web`, `npm test`, security/dependency audit | SUCCESS; 962/962 npm tests; audit SUCCESS (Windows skipped) | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46490189536 |
| Self-contained HTML export and redundant full regression | 962/962 npm tests PASS; HTML 456,935 bytes; preview published | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46490179225 |
| Prior games 36/37 regressions on same SHA | Focused workflows | https://github.com/ibraheemodeh/fattet-l3bet/actions |

Browser screenshot/artifact evidence:
- Chromium: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46488595207/artifacts/15409964888
- Edge: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46488595207/artifacts/15409724701

## Additional source-level exercise — not GitHub CI
500 further deterministic full games with seeds 501–1000 were run in an isolated source-level JavaScript engine: 117,967 actions, no missing/duplicated local cards and no inaccurate 3-set winners. These tests are separate from the 500 complete 1–500 CI matches; no assertion is made of official Jawaker independent deck provenance.

## Prior CI regression and repair
The first Game38 run on `66831225f5a27ffa91611f0d14e1ed2f7f4e77fb` failed one of 13 tests because its privacy test tried to open Bank El-Haz from the home grid instead of entering the library first. The corrected test was committed in `dc4d80f4feddfa3dcf20af6d9ce9dc9d03ec7228`; all 13 focused tests then succeeded, as did both real browsers. No rule change was needed for that test fix.

## Unverified, not accepted
- Exact proprietary Jawaker card counts/composition, rarity distribution, art, and engine's bot policy.
- Whether Jawaker Bank El-Haz itself supports other specific seat counts not explicitly stated in the public article; the local implementation has four seats only.
- Multiplayer humans, public HTTPS, real remote reconnect, anti-abuse/load testing, touchscreen-device UX sign-off, and Windows packaging.
- Unpublished edge rules and exact commercial visual details.

**Decision:** `FINAL_ACCEPTED_OFFLINE_WEB` for the **game-source code SHA** `dc4d80f4feddfa3dcf20af6d9ce9dc9d03ec7228` only, with the separately linked full regression and preview CI runs **both SUCCESS** (962/962 tests each; gameplay source unchanged between source and test-corrected HEAD). `fullAccepted=false`. Games 39–50 remain unaccepted. This docs-only bookkeeping commit is not a claim of separately retested source on its own SHA.

**Published web preview:** branch `rules-audit-preview`, commit `56b5f083e80657ebc16a666391675570310a451a`, tested HTML `Fattet-L3bet.html` (456,935 bytes, no external JS/CSS/runtime dependencies). Preview on `e1b4176eaff7c01e406ceb0fbdb1dedf052d123f` passed 962/962 npm tests.

**CI source distinction:** Game38 focused Chromium/Edge/oracle jobs ran on `dc4d80f4feddfa3dcf20af6d9ce9dc9d03ec7228`. The subsequently corrected full-regression and preview jobs run on `e1b4176eaff7c01e406ceb0fbdb1dedf052d123f`. A commit comparison proves the only intervening change is the legacy regression test file, not gameplay or browser code. No false same-HEAD assertion is made.
