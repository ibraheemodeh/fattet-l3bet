# Game 01 — Tarneeb GUI and complete-game acceptance closure

**Project:** فتّة لعبت — Web/HTML offline first.  
**Status:** IN PROGRESS / PARTIAL — `fullAccepted=false`.  
**Date:** 2026-12-02.  
**Single-game policy:** Finish Game 01 (rules + logic + GUI/UX + evidence) before accepting or opening the next game. This does **not** change `main`, native Windows or online multiplayer.

## Actual commits in this closure pass

| Change | SHA | Evidence |
|---|---|---|
| Full Chromium/Edge browser testing and screenshots | `e82b4573` | [Tarneeb workflow](../.github/workflows/tarneeb-browser-acceptance.yml) |
| Original Tarneeb-specific felt/table cues, current-turn highlighting, accessible focus and large bidding controls | `f890bc84` | [CSS](../src/styles.css) |
| Auction button geometry and complete auction → trump → hand UI checks | `10f3eeab` | [Browser viewport test](../test/e2e/tarneeb_viewport_gate.py) |

## Machine-checkable GUI scope

- Seven visible, distinct Tarneeb bid buttons; each at least 44px tall and approximately 44px wide, without clipping/overlap on supported phone/tablet/desktop viewports.
- Automatic bid 13 (كبّوت) transitions to a live 4-suit trump selection in the real HTML application.
- Four trump buttons remain accessible on every tested viewport; selecting spades moves into `phase=play` and displays the human 13-card hand.
- Player seats (4) and hand (13) remain visible, with no document horizontal scroll and no page JavaScript errors.
- Responsive coverage: `320, 360, 375, 390, 414, 560, 650, 651, 700, 768, 850, 1366, 1920px` (corresponding height pairs are in the test).
- Chromium and Microsoft Edge both run the same viewport suite; screenshots capture bidding, trump selection and playing hand at 390x844 and 1366x768. Capture path: `artifacts/tarneeb-gui`.
- Full-match browser smoke, full scoring oracle, seed-specific engine regression and HTML self-contained checks remain part of the separate mandatory workflow.

## Strict acceptance status

- **DONE / committed:** scoped CSS upgrade, Chrome/Edge workflow expansion, phase-specific responsive/UI test code.
- **NOT VERIFIED:** the updated tests have **not** been observed to complete successfully on their current SHA. A committed test is **not** a passed test.
- **NOT VERIFIED:** human visual/UX acceptance for desktop and mobile; actual screenshot review.
- **UNKNOWN:** Jawaker all-pass/redeal behavior, not settled by the published official rules. Maintain the current explicitly marked local rule until independently verified; do not claim 100% parity.
- **EXCLUDED FOR NOW:** network multiplayer, login, main-branch merge and Windows installer changes.

## Next actions to close Game 01

1. Obtain the GitHub Actions verdict for the **latest executable SHA** and inspect screenshot artifacts.
2. Correct any failing viewport or interaction test and rerun; do not relax the acceptance assertion to hide a real failure.
3. Perform human-operated match and final mobile/desktop UX acceptance, with concrete bug list and fixes.
4. Independently verify the Jawaker all-pass case (or mark it an explicit unsupported difference, never a complete parity claim).
5. Record signed acceptance and exact source/preview hash. Only then set Game 01 `fullAccepted=true`; otherwise keep **PARTIAL**.

Original Fattet L3bet visuals are deliberate: game-play/rule parity with Jawaker is the target, not copying Jawaker copyrighted art, screens or trademarks.


## Implementation continuation — 2 December 2026 (live HUD)

The following changes were **committed to the Web development branch**, not published or accepted:

| Actual change | Commit |
|---|---|
| Add a live in-table-context round HUD (round, phase, bid, trump, tricks) to Tarneeb only | [`44f7f78b`](https://github.com/ibraheemodeh/fattet-l3bet/commit/44f7f78be5ba5e7f602c730ecfdf1599adefaeba) |
| Responsive original visual design and readable Arabic HUD | [`12947da6`](https://github.com/ibraheemodeh/fattet-l3bet/commit/12947da60feac8234c06624abc8bc6452b34fb9a) |
| Four-column auction layout on narrow tablets (651–950px) to avoid tiny bid hit targets | [`716022ab`](https://github.com/ibraheemodeh/fattet-l3bet/commit/716022aba41f48e172f7dc973dbb6833657a08d2) |
| Chromium/Edge check for the changing HUD in bid, trump and play phases | [`fe056ff4`](https://github.com/ibraheemodeh/fattet-l3bet/commit/fe056ff4a057ac95417423f63f124a51c2487d01) |
| Real DOM harness contract for round HUD plus first complete four-card trick counter | [`282d434a`](https://github.com/ibraheemodeh/fattet-l3bet/commit/282d434a44a631023b99ee4d52e25f6fce97060a) |

**Validation available in this session:** the new `tarneebRoundHud` function was executed directly in a V8 JavaScript sandbox for `bid`, `trump`, and `play`, and returned all five labelled HTML fields in each case. Full `src/app.js` and the added Node test file passed isolated JavaScript syntax parsing. These are **static/function-level checks** and must not be presented as successful Node, Chromium, Edge, or end-to-end tests.

**CI observed:** a generic `Test and build desktop` run for SHA `90092dfe` was queued at inspection; no completed verdict was observed for the current `282d434a` code. The GitHub connector returns only PR-triggered runs in the limited query, so `tarneeb-browser-acceptance.yml` push runs cannot be declared successful or absent from that result.

**Open before game closure:** latest exact-SHA full npm/browser tests, screenshots and usability review, official Jawaker all-pass behavior verification, and owner approval. Until then **`fullAccepted=false`** and no move to Game 02.


## Owner decision: display Tarneeb bids as 7–13 (2 Dec 2026)

**Binding UI decision from project owner:** show bids **7, 8, 9, 10, 11, 12, 13**, not 1–7, in Game 01 Tarneeb. Label **13 = كبّوت**. The user explicitly corrected this during closure. Keep the game engine and persisted bidding/score values at the existing **7–13** values. Apply direct numbers consistently to the seven buttons, spoken/accessibility descriptions, current leading bid, auction transcript, round HUD, end-of-round summary and in-app rules.

**Official-source nuance / parity exception:** Jawaker's *published regular Tarneeb rules* at https://blog.jawaker.com/tarneeb-rules/ use **1–7 as displayed bid labels** mapped to **7–13 tricks**, whereas their Syrian 41 article at https://blog.jawaker.com/tarneeb-syrian41-rules/ mentions **7–13** in a different mode. The project's **owner-selected numeric display is intentional and must not be falsely certified as a literal match to the published regular-game labeling**. Bid *semantics*, legal constraints and scoring remain 7–13. Record this as a known presentation difference for full-parity acceptance, not a changed scoring rule.

Implemented:
- `src/app.js`: buttons, labels, status HUD, auction transcript, prior-round results, current bid
- `src/catalog.js`: player-facing rules dialog
- `test/tarneeb-pure-html-render-contract.test.cjs`, `test/tarneeb-jawaker-complete-html-playthrough.test.cjs`, `test/tarneeb-auction-history-ui-web.test.cjs`: updated test assertions

Commits: [UI](https://github.com/ibraheemodeh/fattet-l3bet/commit/329d1692c1fae72da96bd9c6b382707d87f48235), [rules](https://github.com/ibraheemodeh/fattet-l3bet/commit/2d4af8b6eb1fe0b94d786a5577c0169e4988367d), [tests](https://github.com/ibraheemodeh/fattet-l3bet/commit/968b3953f14f3cab826051236956c4a3d893b93f).

**Execution evidence as of this note:** a direct V8 execution of the current actual `Cards`, `Tarneeb` and extracted HTML-render functions verified seven buttons labelled 7 through 13, bid 13 selecting trump, auction bid 7, HUD bid 13, round-result bid 7 and a score of [7,0]. This is **not** a successful full Node/browser/CI run. Those acceptance gates remain open. **Game 01 `fullAccepted=false`**.


## Direct executable Tarneeb engine QA and redeal-aware browser gate — Dec 2

**Actual direct JS execution** of `src/engines/cards.js` and `src/engines/tarneeb.js` fetched from the branch, via the V8 tool in this conversation:
- **300 / 300 complete human-seat-vs-bot engine matches** terminated at target points, **100 each** for **31 / 41 / 61**.
- **4,156 scored deals** checked with an independent reimplementation of the current scoring arithmetic, **0 score mismatches** and **0 stalled matches**.
- **24 all-pass auctions** caused an unscored redeal and were observed to increase `s.round` without adding an entry to `s.history`. This is how **the current project engine** behaves; the official Jawaker all-pass handling is **still unverified**.
- **3 winning auctions bid 13**, confirming the high bid appears in seeded match simulation (not human UX acceptance).

**Discovered real browser-QA logic error:** `test/e2e/tarneeb_chromium_smoke.py` required `history[i].round == i+1` for every scored history row. That is false after unscored redeals: valid engine state can have history rounds `[2,3]` or `[1,3,...]`. Its false-negative was corrected to require **strictly increasing unique IDs, within the final round**, instead of consecutive IDs. A deterministic regression using the actual engine demonstrated `[2,3]` after a first all-pass deal.

Commits:
- [Redeal-aware browser scoring history gate `6018b8c4`](https://github.com/ibraheemodeh/fattet-l3bet/commit/6018b8c4c93c5c02b539739a500ffb44d55692f6)
- [Two scored rounds following an all-pass redeal, deterministic unit regression `c882a7de`](https://github.com/ibraheemodeh/fattet-l3bet/commit/c882a7deff1debb4aea50782a6503445b5cf510d)
- [13-viewport Chromium/Edge assertion for **visible 7–13**, accessible labels and 13 كبّوت `9dbb8805`](https://github.com/ibraheemodeh/fattet-l3bet/commit/9dbb8805d54dc0ca37bbe0e65ad20683071051db)

**Not yet proven:** success of Node test runner / Playwright Chromium & Edge / screenshot or human UX verification at the above latest SHA. The V8 engine run is significant but is **not** a browser E2E pass. Full final acceptance remains blocked: `fullAccepted=false`; never merge `main` or advance to Game 02 for this.


## Verified browser and owner-review artifact — 2 December, final 320px pass

**Latest tested executable commit:** [`d23c3f4d1303974a145a1cf49d234fa69df79909`](https://github.com/ibraheemodeh/fattet-l3bet/commit/d23c3f4d1303974a145a1cf49d234fa69df79909).  
**Exact-SHA Tarneeb browser workflow:** [run #46880468349](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46880468349) = **SUCCESS**, Chromium + Edge, full match/score and save/resume browser smoke, 13 viewport responsive gate, JavaScript engine and HTML tests.  
**Independent owner-review artifact:** GitHub Actions artifact `tarneeb-owner-review-d23c3f4d1303974a145a1cf49d234fa69df79909` ID **15602529959**, containing self-contained `Fattet-L3bet.html`, `SOURCE_SHA.txt`, `START_HERE.txt`. Source SHA text in artifact equals tested commit, verified after download; standalone HTML SHA-256 is `572126e0ae478e6d1a7660dde45a7446a89e4e29b9aa92b9a041c0b96722510b`.

### GUI defects actually fixed in this pass

- GitHub run [#46878156488](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46878156488) showed a **real 320px collision**: first bid button at x62–107.25 and left-side seat at x7–64.984. The earlier CSS shifted the seat the wrong way. [`4be76969`](https://github.com/ibraheemodeh/fattet-l3bet/commit/4be76969c90e10dc28aa5e28c683eaa2d6a201a9) moved both side seats 5px outward; [run #46879059004](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46879059004) then **passed Chromium + Edge**.
- [`6e41f49e`](https://github.com/ibraheemodeh/fattet-l3bet/commit/6e41f49e4f3e3f1b44e66d7f1ddfe5782f5f8a85) records 320px auction screenshot **before** collision assertions, so failures now retain diagnostic images; [run #46879200666](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46879200666) **passed**.
- Manual inspection of actual Chromium and Edge **320px screenshots** found the **61-point target** incorrectly wrapped alone below 31/41. [`68d0ec62`](https://github.com/ibraheemodeh/fattet-l3bet/commit/68d0ec626fcc25f1b505a1700d3a097f28cd8802) places 31/41/61 on one grid row; [`4206e05c`](https://github.com/ibraheemodeh/fattet-l3bet/commit/4206e05c84cfddf7eeae1ad30f5a185510f5d2d9) asserts positions and ≥44px touch targets at 320 and 360; [run #46879945559](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46879945559) **passed**.
- Actual 320px Chromium and Edge screenshot files visually inspected: three target controls aligned, seven bids 7–13 distinct, player side badges separate.
- [`d23c3f4d`](https://github.com/ibraheemodeh/fattet-l3bet/commit/d23c3f4d1303974a145a1cf49d234fa69df79909) makes the browser workflow upload **only the exact successfully tested offline HTML** with source provenance for the owner's hands-on review.

**Additional independent artifact check:** downloaded HTML loaded via Playwright `set_content` in local Chromium at **320×700**, **390×844**, and **1366×768**; on all three, buttons read 7–13, bid 13 opened trump selection, choosing spades opened play with 13 cards, no page JavaScript errors. Note: this private container's browser blocks direct `file://` and loopback `page.goto` by administrator policy, so direct file-origin persistence is **not independently verified locally**; browser workflow's mock-localStorage and restore tests passed.

**Acceptance status: STILL PARTIAL.** This is technically tested HTML, **not owner-signed Game 01 parity/UX acceptance**. Official Jawaker all-four-pass behavior remains unverified, and the owner's chosen direct 7–13 labels intentionally differ from the published ordinary-game 1–7 labels. Do not change `fullAccepted=false`, merge `main`, edit Windows/multiplayer, or move to Game 02. Per [post-acceptance code audit plan](GAME01_TARNEEB_POST_ACCEPTANCE_CODE_AUDIT.md), **only after the owner's explicit UI/functional acceptance** conduct full source review and safe module decomposition, then rerun the full suite on the exact refactor SHA before Game 02.


## Mobile 13-card hit-target fix and mid-trick resume closure — 2 Dec 2026

**Last fully tested executable SHA:** `268d00164479d5497b633e8b399fa6592f223929`, [Tarneeb Browser Acceptance run #46882152888](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46882152888) = **SUCCESS**. Tests now include responsive Chromium + Microsoft Edge, scored complete matches, and **fresh JavaScript context mid-trick save → resume → automated trick completion**, with no forced DOM click to bypass interaction. Offline owner-review HTML artifact `tarneeb-owner-review-268d00164479d5497b633e8b399fa6592f223929` contains exactly that SHA in `SOURCE_SHA.txt`; resulting `Fattet-L3bet.html` **SHA-256 `6df2dd6b8169a90f5c1e4604419c97b9f9408620ffd35147f5669e97f1708e2d`**.

**Real user-facing defect found by attempting pointer clicks at 390px:** the old negatively overlapped 13-card fan showed a legal card, but Playwright could not tap its center because an adjacent card intercepted the pointer. The viewport presence check was a false assurance. Fix [`26fe2e18`](https://github.com/ibraheemodeh/fattet-l3bet/commit/26fe2e180cb7348b3f5a2586e21ca257fe6cf682) replaces only Tarneeb's ≤650px mobile hand with a bounded horizontally scrollable row of non-overlapping 60px cards plus on-screen swipe guidance. All other game hand styles remain untouched. Test [`c6934a19`](https://github.com/ibraheemodeh/fattet-l3bet/commit/c6934a19a9db08e821aad851f3ba8d434a525841) checks mobile scroll bounds, 44px+ card geometry, Playwright hit-testing samples (first/middle/last), and a real click yielding one played card; [run #46881855711](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46881855711) **SUCCESS**. Separately, exact downloaded tested HTML was exercised directly in the local Chromium executable at 320, 390 and 650px: **13/13 trial pointer clicks plus a real card play passed at each width**, and document width did not exceed viewport.

**Fresh-page saved-session gap covered:** previously smoke QA tested only save/resume before play. New [`test/e2e/tarneeb_resume_midtrick.py`](../test/e2e/tarneeb_resume_midtrick.py) preserves the serialized `fattet-l3bet-v1` record after one actual human play, **closes the JS page** (destroying pending timers), opens a fresh page, resumes, verifies exactly identical hand/turn/trick, and waits for the three bots to complete and count exactly one trick. This is enforced in **Chromium and Edge** by [workflow commit `268d0016`](https://github.com/ibraheemodeh/fattet-l3bet/commit/268d00164479d5497b633e8b399fa6592f223929); both job steps **SUCCESS** on the same SHA.

**Official-source nuance:** [Jawaker official Tarneeb article](https://blog.jawaker.com/tarneeb-rules/) confirms that a bidder who passes is excluded from that auction but does not explicitly define the all-four-pass case. Independent public guides (not Jawaker-specific official game behavior) describe immediate redeal; current project implementation does this. This remains an **explicit official-parity unknown**, not grounds for claiming 100% matching. Direct 7–13 bid labels remain the owner's deliberate project variation.

**Remaining blockers:** user/owner actual UI/gameplay sign-off; official all-four-pass behavior parity; post-acceptance source-code review/modularization followed by a fresh exact-SHA full regression. **Game 01 remains `fullAccepted=false` and Game 02 has not been opened.**


## Corrupt-save protection and scored-history integrity — 2 December 2026

**Confirmed functional bug, reproducible on the actual current source:** the app accepted a Tarneeb save solely by matching game ID / engine kind / phase string; a saved `hands[1]=null` crashed the bot and `auction={length:1}` crashed the bidding HTML on `.map()`. A corrupted hand could also transfer cards between players or forge the next turn while retaining 52 unique cards. These were real integrity gaps, not just hypothetical extra assertions.

### Scoped code changes

- [`7f35243e`](https://github.com/ibraheemodeh/fattet-l3bet/commit/7f35243ec72b47754ab9968892f7008e024b7c91): `Tarneeb.validSaved()` guards phases, dealer, turn, 52-card identity/conservation, scores, target and parsed history.
- [`ea4724ba`](https://github.com/ibraheemodeh/fattet-l3bet/commit/ea4724ba2aef40164ab271eba92bdbfa0aca61dc): `src/app.js` restore hook checks Tarneeb active state and discards **only** invalid active game, preserving profile, settings, previous results and all other game restore policies.
- [`3a467771`](https://github.com/ibraheemodeh/fattet-l3bet/commit/3a467771580481b6779b64e0e81d58d77c316f46): validate **per-seat 13 minus played tricks** conservation, current trick seat order and expected next turn, collect-phase winner, most recent trick cards and historical delta types.
- [`c5c7c7c7`](https://github.com/ibraheemodeh/fattet-l3bet/commit/c5c7c7c751203264f1692e0ab8a2194851c9e1b9): independently recompute every historical contract's delta, cumulative scores, final threshold and winning seats. Do not trust the stored scoreboard alone.
- [`26770272`](https://github.com/ibraheemodeh/fattet-l3bet/commit/2677027216daa4d0a58d9fdc2b60b27e7eef720d): reject malformed auction objects/rows, non-rising bids, duplicate passes and post-pass bids. Legacy saves without an auction transcript remain supported.
- [`test/tarneeb-saved-state-integrity.test.cjs`](../test/tarneeb-saved-state-integrity.test.cjs): tests real mid-trick, last-trick, scored-round and terminal-match states, deliberate corruption, historical score forgeries, and unaffected other-game restoration.
- [`test/e2e/tarneeb_resume_midtrick.py`](../test/e2e/tarneeb_resume_midtrick.py): full browser resume test also checks **two** tampered saved records (missing player hand and malformed auction), ensuring prior records remain available instead of a UI crash.

### Execution evidence and remaining gates

- Direct V8 validation covered **70,508** normal in-progress/terminal snapshots across simulated matches with 0 false rejections; stricter per-seat/turn gate covered **210 complete matches, 200,169 snapshots**; score-history gate covered **105 complete matches, 90,969 snapshots**; auction gate covered **90 complete matches, 81,000 snapshots**. These are distinct runs of evolving validators, **not additive evidence of one immutable source SHA**.
- Exact committed `test/tarneeb-saved-state-integrity.test.cjs` callbacks passed **7/7** in a V8 environment with a minimal compatible assertion shim. This is not the formal Node runner.
- Earlier browser workflow [#46884514482](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46884514482) was **SUCCESS** on `63bd276e` (score-integrity tests), but does **not** prove later auction validator changes.
- **Final executable/test candidate:** [`5f3649223266aa20defcaca3bd2b7ffa543574e1`](https://github.com/ibraheemodeh/fattet-l3bet/commit/5f3649223266aa20defcaca3bd2b7ffa543574e1); [browser workflow #46884984155](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46884984155) completed **SUCCESS** at the exact same source SHA with JavaScript checks, full Chromium & Edge, responsive GUI and two corrupt-save cases. The tested owner-review artifact `tarneeb-owner-review-5f3649223266aa20defcaca3bd2b7ffa543574e1` (GitHub ID **15604462949**) was downloaded and its `SOURCE_SHA.txt` verified to match that SHA. The extracted offline HTML SHA-256 is **cdd606dca46c70e42c13801e4900b3cdf032c4a3896e7d8477c2f7c46cc4b119**. Independently opened the exact HTML in local Chromium and verified an actual card click, rejection of a missing player hand and malformed auction, preservation of previous results, and **0 JavaScript errors**.
- **No acceptance upgrade**: the owner has not explicitly accepted a final full Tarneeb match/UX; the all-four-pass redeal and immediate bid-13 transition are now owner-confirmed, while the minus-16 penalty when a bid of 13 fails remains a separate pending owner confirmation; the owner's 7–13 visible bid numbers are a documented UI difference from published ordinary Jawaker 1–7 labels. `fullAccepted=false`. Do not refactor into modules until owner acceptance, then run the post-acceptance code audit and same-SHA regressions before Game 02.



## Jawaker owner-confirmed all-pass rule — 2 December 2026

The owner explicitly confirmed that current Game01 behavior **matches Jawaker** when all four players pass the opening auction:

- Cancel the unscored deal; do not change scores or append a scored-history entry.
- Advance the dealer to the next seat, distribute 13 fresh cards per seat, then restart bidding.
- This follows `Tarneeb.bid()` → `deal(s,rand,(s.dealer+1)%4)`, already tested by the fourth-pass and atomicity regression cases.

**Parity status of this specific scenario: CONFIRMED BY OWNER**, not inferred from a published article. Remove the all-four-pass rule from the outstanding *unknown rule-parity* blockers. This confirmation **does not constitute overall Game01 acceptance**, and no code or UI change was requested.

**Jawaker owner-confirmed kaboot (13) auction rule:** when any player bids 13 (كبّوت), the auction **ends immediately**, without waiting for other players to pass; the same bidder immediately selects the trump suit. Current `Tarneeb.bid()` already implements this via `s.bid===13` → `s.turn=s.bidder; s.phase='trump'`. **Parity status for bid 13 transition: CONFIRMED BY OWNER (2 December 2026).** No gameplay code change required.

**Jawaker owner-confirmed 13-trick sweep scoring:** 26 points when ONE player personally wins all 13 tricks, 16 points when the two partners SHARED those 13 tricks. This is determined by the personal trick count, **not** by whether the winning bid was 13; it applies to either the bidding or defending partnership. The owner confirmed this on 2 December 2026. The engine now records `personalTricks[4]` per deal and embeds it in scored history with `scoringRule: individual-13-v2`; previous scored rows without this version retain their historical totals. Pre-upgrade saved in-progress deals lack the data to determine an individual's thirteen wins retroactively; they remain loadable and use the conservative shared sweep fallback (16).

Full Game01 signoff still depends on practical user acceptance, final detailed code audit, separation/refactor (as authorized), and exact-SHA rerun of regression + Chromium + Edge gates. No main merge or Game02.


## Jawaker owner-confirmed solo versus partnership thirteen-trick scoring

**Jawaker owner-confirmed 13-trick sweep scoring:** 26 points when ONE player personally wins all 13 tricks, 16 points when the two partners SHARED those 13 tricks. This is determined by the personal trick count, **not** by whether the winning bid was 13; it applies to either the bidding or defending partnership. The owner confirmed this on 2 December 2026. The engine now records `personalTricks[4]` per deal and embeds it in scored history with `scoringRule: individual-13-v2`; previous scored rows without this version retain their historical totals. Pre-upgrade saved in-progress deals lack the data to determine an individual's thirteen wins retroactively; they remain loadable and use the conservative shared sweep fallback (16).

- Owner rule was implemented by [engine commit `b7ab58f`](https://github.com/ibraheemodeh/fattet-l3bet/commit/b7ab58f336cb3b72af49685d3fae28d878203577). Both awarding team and defending team use the personal-winner classification; a team taking 13 together earns 16 even if its bid was 13, and one teammate taking all 13 earns 26 even if the bid was 7–12.
- The initial CI attempts failed because an older synthetic test manually created team total 13 without declaring which player took the tricks, but expected 26. The fixture was updated to explicitly set the solo winner at [test commit `d29b7a77`](https://github.com/ibraheemodeh/fattet-l3bet/commit/d29b7a77c8f8c05004bac22589c2bf15818e5f31). This is test maintenance needed for a newly tracked invariant, not a production score engine failure.
- Independent simulated engine check on source `b7ab58f` completed **96 full matches, 92,194 valid snapshots** with no observed false-rejection. Browser + Node gates on the latest subsequent SHA must still finish before signoff.
- Owner confirmation of the *failure penalty* for a 13 bid is still outstanding. Current implementation continues to deduct 16 on failure. Do not infer acceptance of this rule from the confirmed +26/+16 successful sweep behavior.
- `fullAccepted=false`: owner visual/play acceptance and post-acceptance module audit still required; do not merge `main` or start Game02.


### Final same-SHA test evidence for owner-confirmed 13-trick scoring

- Executable/test commit: [`1a2545a138f98617474b54516ad6cba7df6f526b`](https://github.com/ibraheemodeh/fattet-l3bet/commit/1a2545a138f98617474b54516ad6cba7df6f526b). This includes the solo/shared scoring engine, updated independent oracles, fixed synthetic fixture, and new saved-personal-count tests.
- [GitHub Actions run #46891507668](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46891507668) completed **SUCCESS** on exactly the executable/test SHA. Node Tarneeb tests passed, Chromium and Microsoft Edge complete-match, viewport, and interrupted-save tests all passed.
- Offline owner-review artifact ID **15609895566** from the same SHA was downloaded and independently inspected. Its `SOURCE_SHA.txt` is `1a2545a138f98617474b54516ad6cba7df6f526b`; extracted self-contained `Fattet-L3bet.html` has SHA-256 **83939a27b0c7482aa636d17de1e5ef136126892e20b0f5f6adbb0fb1aeccb1d7**, size **529004 bytes**. Earlier Chromium/Edge screenshots are in the separate GUI artifact ID **15609640876**.
- **User-confirmed rule:** 13 tricks earned by one person = +26; 13 earned jointly by partner pair = +16; no difference based on the bid 13 versus a lower winning bid. This now applies both for the contracting team and defending team if it takes the sweep.
- **Pending rule question:** the existing penalty for a failed bid of 13 is -16; the user has **not yet confirmed** that detail. Do not silently treat it as accepted.
- **Still not full game signoff**: owner hands-on UX/gameplay acceptance and post-acceptance code audit/refactor remain before Game02.


## Save-turn integrity and scoring source distinction — 2 December 2026

- **Verified CI failure on source `c8052625`:** [general workflow 46892085583](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46892085583) ran 1,336 tests: 1,333 passed and 3 failed. Each failed synthetic scoring fixture expected 26 for a 13-bid/13-team-tricks case without identifying an individual 13-trick winner. The approved owner scoring rule requires individual counts; `[7,0,6,0]` earns 16, `[13,0,0,0]` earns 26. Fixtures corrected in [5fa876b9](https://github.com/ibraheemodeh/fattet-l3bet/commit/5fa876b930a20ba0a76a70240a1e4a77f9060961), [e9392684](https://github.com/ibraheemodeh/fattet-l3bet/commit/e93926840269e1366cce04779863aaf119c22a93), and [e62f5621](https://github.com/ibraheemodeh/fattet-l3bet/commit/e62f56218373760bbd98457ec8d2907e5d818f34). These commits are not evidence that CI has passed.
- **Persistence invariant:** `Tarneeb.validSaved` previously accepted a saved trump-selection turn belonging to someone other than the winning bidder, or an opening lead transferred to someone else before any card was played. This could resume a corrupt state with the wrong player acting. Added two explicit regression tests in [755d587b](https://github.com/ibraheemodeh/fattet-l3bet/commit/755d587b56abc8d291cea53e1473a4c5b6aceea2) and tightened saved-state validation in [720aa1f4](https://github.com/ibraheemodeh/fattet-l3bet/commit/720aa1f4fd8ad2462395e7aaa40e0b87443de6a0). Ordinary play after the first card must remain valid. Test code committed; successful general / Chromium / Edge results must still be pinned to an exact final SHA.
- **Published-rules distinction, without overriding owner:** The [public Jawaker Tarneeb rules](https://blog.jawaker.com/en/tarneeb-rules-en/) describe 26 points when the **bidding team** bids and wins all 13 tricks, regardless of which partner took each trick. The owner's confirmed **Game01-specific** behavior is narrower: 26 only when **one player personally** wins all thirteen, otherwise 16 for the partnership's shared sweep. Preserve the owner's selected behavior, but record it as an **intentional scoring-rules difference from the published description**, not proof of literal published-rule parity. Display labels 7–13 are a separate intentional UI difference.
- **Acceptance remains blocked:** the 13-bid failure penalty (`-16`) is not owner-confirmed; exact-current-SHA CI/browser/save evidence, original UX review, explicit owner signoff and subsequent code audit/module separation are still required. `fullAccepted=false`, Game02 untouched.


## Mandatory auction closure after saving (Game01)

- The local `Tarneeb.bid` transition always ends the auction on a bid of **13 كبّوت** and once **three other seats have passed** against a live high bid. A malformed saved game previously could claim `phase='bid'` even after either closure event, or claim `phase='trump'` without any bid >=7. Those states are unreachable in legitimate play and could dead-end the resumed UI.
- [Regression test `d90c2b23`](https://github.com/ibraheemodeh/fattet-l3bet/commit/d90c2b23d18beb157c1ca63e31e3a16b09bcd891) covers all three corrupt snapshots and asserts valid 13-bid and three-pass trump states remain acceptable. [Engine fix `70003839`](https://github.com/ibraheemodeh/fattet-l3bet/commit/70003839ccc148e85a5cc5cae3c3d33268b5fab8) rejects unreachable phase combinations without changing legal auction gameplay or the owner's **7–13** visible bid labels.
- **Test evidence distinction:** tests are committed, but neither current-source full Node / Chromium / Edge / responsive screenshots nor owner-reviewed offline HTML may be marked passed without a matching successful run and SOURCE_SHA proof. This documentation commit does not itself constitute the tested executable SHA.
- **Outstanding:** owner confirmation of failed bid-13 score penalty (**-16** in current local engine), physical/mobile UX acceptance, all green exact-SHA gates, explicit owner signoff, and only then post-acceptance per-function audit/modularization with complete re-testing. `fullAccepted=false`; Game02/main/Windows/network remain untouched.


## Owner final decision: failed 13 kaboot costs 13 points

**Owner decision, 2 December 2026:** When Game01 Tarneeb's bidder requests **13 (كبّوت)** but the bidding team wins fewer than 13 tricks, the team's score changes by **-13** (not -16). This is an explicit correction to the previous unconfirmed local implementation; it is not an inference from Jawaker's published articles. The opponent still scores its own won tricks under the current non-sweep and owner-confirmed sweep rules. Visible bids remain 7,8,9,10,11,12,13, and bid 13 ends the auction immediately.

- **Engine update:** [e5180e48](https://github.com/ibraheemodeh/fattet-l3bet/commit/e5180e4895f0e6b8ca61c78c2962d31654f03c8c) sets the new failure penalty to `-s.bid` and introduces history `scoringRule='individual-13-v3'`. It does **not retroactively alter old scored matches**: v2 and unversioned history rows retain their historical -16 on failed 13 when validated and restored. v3 histories validate against -13. Solo 13 tricks=26 and shared team 13 tricks=16 remain unchanged.
- **Fixture corrections:** [basic engine](https://github.com/ibraheemodeh/fattet-l3bet/commit/361986e20ebd6311b125654524c8b954b744d21a), [rule checkpoints](https://github.com/ibraheemodeh/fattet-l3bet/commit/09cf5ec604e60b712dfb0287f2f254d062612796), [independent exhaustive oracle](https://github.com/ibraheemodeh/fattet-l3bet/commit/bca32210dfa55f2f8f7f7662374d2c01e5e9516d).
- **Full played-through regression:** [f04c2b6e](https://github.com/ibraheemodeh/fattet-l3bet/commit/f04c2b6e2f785653de775359b18bf483d9e4f224) tests an actual failed-13 round, valid v3 save, rejection of falsified v3 -16, and validation of legacy v2/unversioned history without rewriting its scores.
- **Evidence status:** These are committed code and test changes, **not yet proven passing on a single final SHA**. The exact-SHA Node/Chromium/Edge/persistence/HTML evidence and owner human UX approval remain pending. This rule confirmation is **not** approval of the full game or authorization for post-approval refactoring. `fullAccepted=false`; do not start Game02 or modify main/Windows/network.


## Game01 CI root-cause correction — 2 December 2026, 18:44 Riyadh

- The [exact-source workflow #46912658878](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46912658878) on `bd1b7a32cf34a3693642d1bbeb0c21827332aae0` **FAILED** in `npm test`: **1339 passed, 5 failed, 1344 total**. Security audit succeeded. This run must never be reported as a passing Game01 gate.
- Read the failed-job log. Four failures came from stale v2 scoring expectations (old -16 on a failed 13 contract and old `individual-13-v2` for newly scored history); the fifth came from a DOM reload test asserting a result panel while the restored app was still on the home page.
- Updated the exhaustive independent scoring oracle [e313a8e7](https://github.com/ibraheemodeh/fattet-l3bet/commit/e313a8e732471789d507dae27a2f2586c213d329), published-rule fixture [08e2f56b](https://github.com/ibraheemodeh/fattet-l3bet/commit/08e2f56b16362682105204e0b3be36bdd6c99296), 150 seeded matches [218a6516](https://github.com/ibraheemodeh/fattet-l3bet/commit/218a65169ffa764c32a56ba944b48caaa7045067), saved-history version assertion [63460bb5](https://github.com/ibraheemodeh/fattet-l3bet/commit/63460bb5c87e7efe4aad1086854831b2f8e5aa66), and restored-page DOM navigation [a83e41d8](https://github.com/ibraheemodeh/fattet-l3bet/commit/a83e41d8080ea83cc0655ce1aac03bca2816f14a).
- These are **committed repairs, not passing-test evidence**. Re-run all Node, Chromium, Edge, mobile/desktop viewport, save/reload, source-identical HTML and source integrity gates on the latest SHA. Preserve the explicit owner exceptions: bids displayed 7–13; failed 13 = -13; solo 13 = +26; shared 13 = +16.
- `fullAccepted=false`. Owner human UX signoff and subsequent separate function-by-function audit/module separation have not occurred. Game02, main, Windows and network remain out of scope.


## Game01 saved auction chronology validation — 2 December 2026

- **Last proven broad CI baseline:** [46918590240](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46918590240), source `993ee1b1f4eb5a6a08633c4a8dbc68f4d298338d`: **1,344/1,344 Node tests PASSED**, security audit PASSED, Windows SKIPPED. This is not Chromium/Edge browser-acceptance proof for the subsequent code.
- **Defect under Game01 saved-state integrity:** earlier `validSaved` matched the highest bid and passed-seat set but did not replay the chronological seat order. A forged auction could assign a recorded bid/pass to the wrong eligible seat, shift the next turn, or append a pass after an already terminal **13 kaboot** bid.
- **Fix and targeted regression:** [test `0590a47a`](https://github.com/ibraheemodeh/fattet-l3bet/commit/0590a47a13470d91e3833d66b720fb337e0c436a) and [engine `e0e4a8dc`](https://github.com/ibraheemodeh/fattet-l3bet/commit/e0e4a8dcb892635f8de453bb2ca0cf498411a4cb) now replay the saved auction from the dealer's successor, respect permanently passed seats, and reject post-closure entries. Valid late bid 13 and legitimate partial auctions remain accepted in regression source.
- **Acceptance distinction:** those new tests are committed, **not confirmed green on the new exact SHA**. Recheck GitHub Actions and inspect Chrome/Edge full matches, 13 screen widths, mid-trick restore, screenshot artifacts and owner-review HTML + `SOURCE_SHA.txt` together. The browser workflow is separate from the general Node workflow; one passing does not certify the other.
- **Still incomplete:** real owner gameplay/visual approval, then a separate per-function code audit and unit separation without behavior changes followed by complete exact-SHA regression before Game02. `fullAccepted=false`, no main/Windows/network changes.


## Game01 empty-auction snapshot corruption — 2 December 2026

- **Confirmed defect:** On engine source `c7380766`, an explicitly present `auction: []` was accepted by `Tarneeb.validSaved` even when `bid=7`, `bidder=0`, and a passed seat existed, or after an immediate bid-13 kaboot. This contradicted the recorded state and could falsely accept a damaged snapshot. Verified by executing the actual engine source in an isolated V8 environment, not inferred from source inspection alone.
- **Patch:** [test `b21cb867`](https://github.com/ibraheemodeh/fattet-l3bet/commit/b21cb867a676c9d949ad27ac02232a5d064185ca) and [engine `e11d30ec`](https://github.com/ibraheemodeh/fattet-l3bet/commit/e11d30ec1c08cf08cb59462b1967e33b056f036f) reject an explicitly empty transcript when a bid, bidder or passed seat is recorded. A real untouched auction still validates, and older saved states *without the `auction` property* remain supported.
- **Direct runtime regression:** on engine/source SHA `e11d30ec1c08cf08cb59462b1967e33b056f036f`, 36 complete deterministic matches (targets 31/41/61) covered **22,771 actions** and **281 completed-round transitions**, with 0 valid snapshots rejected, and both forged empty-transcript scenarios rejected. This V8 check does **not** constitute successful GitHub Actions, Chromium, Edge or owner-approved UX.
- **Last verified general GitHub CI remains older SHA:** [`993ee1b1`, Actions #46918590240](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46918590240), 1,344/1,344 passing. No green exact-current-SHA CI/browser gate or owner-review offline HTML `SOURCE_SHA.txt` has yet been established. On an accepted GUI trial the owner must explicitly approve the whole Game01; only then perform the separate function-by-function audit, module separation and exact-SHA full retest before Game02. The 7–13 display, -13 failed kaboot, +26 solo sweep/+16 shared sweep decisions remain binding; `fullAccepted=false`.


## Game01 random-dealer RNG validation — 2 December 2026

- **Confirmed defect:** in `Tarneeb.create({randomDealer:true,rand:...})`, a truthy non-function RNG produced an uncontrolled JavaScript `TypeError` during dealer selection instead of the engine's consistent Arabic validation error. A falsy non-undefined value could fall back to `Math.random` for the dealer and fail later at the shuffle, consuming unexpected randomness and obscuring the source of the failure.
- **Engine fix:** [`06e6cc1d`](https://github.com/ibraheemodeh/fattet-l3bet/commit/06e6cc1d27f342627fb0a59e0f86a58b9337eb0f) validates the RNG is callable before dealer selection, uses the same source for selection and shuffle, and preserves explicit `undefined` as the default.
- **Regression:** [`46b870a6`](https://github.com/ibraheemodeh/fattet-l3bet/commit/46b870a6bb017c3c4ce3c0f785a525b69b46be4c) adds non-callable and invalid draw cases and verifies all four legitimate dealer seats, turns and 52-card deals. Direct evaluation of the exact engine blob in isolated JavaScript passed 15 targeted checks, but **this is not proof of Node/Chromium/Edge CI**. Exact-SHA GitHub workflow runs were not available at the time of the check.
- **Acceptance unchanged:** Game01 `fullAccepted=false`, no owner UX signoff, no post-acceptance code audit/modularization, no Game02/main/Windows/network changes. Last proven broad Node CI remains [1344/1344 on older SHA `993ee1b1`](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46918590240).

## Game01 source-provenance gate closure — 3 December 2026

- **Confirmed defect in acceptance evidence:** GitHub pull-request workflows by default check out a synthetic merge commit. Prior PR #23 browser run `46978262862` uploaded `tarneeb-owner-review-c307c0fe...` even though the feature head was `b49610e1...`. Therefore a green PR gate did not provide a *literal branch-head source-SHA match* to the offline review artifact.
- **Code repair:** [`de489009`](https://github.com/ibraheemodeh/fattet-l3bet/commit/de4890097465b9a94327158cdb67bc55457e81a5) pins checkout to `github.event.pull_request.head.sha || github.sha`, asserts `git rev-parse HEAD` matches that SHA, and stamps the same checkout SHA into the review artifact name and `SOURCE_SHA.txt`.
- **Regression test:** [`f507a920`](https://github.com/ibraheemodeh/fattet-l3bet/commit/f507a920acf37cbd8e2fd8804bf3966e7232fb56), `test/tarneeb-source-sha-workflow.test.cjs`, guards the checkout and artifact/source-file wiring. It is included in the Tarneeb Node test glob.
- **Actually passing on exact source `f507a920acf37cbd8e2fd8804bf3966e7232fb56`:** [Tarneeb Push browser acceptance #46980909150](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46980909150) **SUCCESS** and [PR browser acceptance #46980923210](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46980923210) **SUCCESS**. Both uploaded `tarneeb-owner-review-f507a920acf37cbd8e2fd8804bf3966e7232fb56`.
- **Downloaded and checked actual Push artifact:** `SOURCE_SHA.txt` equals that exact source SHA, standalone HTML size 531,758 bytes, HTML SHA-256 `1f6424c764a5ef178eec9824ca071dec1479e70691d5ec8d88d8da6be5bdda0a`.
- **Screenshot evidence reviewed:** 18 screenshots (Chromium and Edge, auction/trump/play, 1366x768, 390x844, 320x700). Comparison against the prior `b49610e1` screenshots found 17/18 pixel-identical; the remaining Chromium play 390px screenshot differed only at 28 pixels on a 3px-wide right-edge strip (maximum per-channel delta 6). This validates visual stability of the workflow-only code change, not user acceptance or overall GUI perfection.
- **Other gates at this checkpoint:** General PR test #46980923129 and Web Preview Push #46980909123 were still **IN PROGRESS** when inspected; do not call them successful prematurely. No cancelled runs are counted.
- **Still BLOCKED:** Independently verify Jawaker all-pass/redeal behavior, conduct real owner mobile/desktop UAT and explicit Game01 approval, **then** start separate function-by-function audit, modularization and complete exact-final-SHA regression. Keep `fullAccepted=false`; no Game02, main merge, Windows, login or network changes.

## Game01 scored-history chronology guard — 3 December 2026

- **Confirmed source defect:** `Tarneeb.validSaved` validated historical row order and totals but did not enforce that a finished snapshot's last scored row belongs to the current round, or that an unfinished snapshot is newer than its most recent scored row. Against the actual previously accepted bundled engine, three forged `round` counters were wrongly accepted: a later `roundEnd` deal, a later `over` deal, and an active auction reusing the prior scored deal's round number.
- **Regression first:** [`6c858bdf`](https://github.com/ibraheemodeh/fattet-l3bet/commit/6c858bdf7e270ddd71944c09406416255d359443) adds `test/tarneeb-saved-round-chronology.test.cjs`. It checks all three forged round numbers are rejected while legitimate end-of-round, end-of-game, current auction, and all-pass-redeal snapshots remain accepted.
- **Engine repair:** [`b9fcb445`](https://github.com/ibraheemodeh/fattet-l3bet/commit/b9fcb44583866793f8e46d20b8fe98162f97a6fb) enforces `last history round === current round` for `roundEnd/over`, and `last history round < current round` for ongoing phases. No auction, trump, scoring, 7–13 bid labels, or accepted all-pass behavior was modified.
- **Direct Node evidence (not CI):** Two focused tests passed when applied to the exact pre-fix engine extracted from the previously certified HTML plus the small guard. Another 100 deterministic full bot matches completed across score targets 31, 41 and 61, covering **93,142 validSaved checks** and **1,304 scored rounds**, with zero false rejections. This direct reconstruction is *not* a GitHub test result on the commit.
- **CI status when initially checked:** [HTML save/resume #46986516423](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986516423) SUCCESS at `b9fcb445`; [Tarneeb Chromium/Edge push #46986516504](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986516504), [Tarneeb PR #46986526277](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986526277), [General CI PR #46986527526](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986527526), and [Web Preview push #46986516383](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986516383) had not yet all reported final successful verdicts. Re-check the live status before declaring them passed.
- **Acceptance:** `fullAccepted=false`; Jawaker all-pass source parity and explicit owner GUI approval are still open. Post-approval per-function audit and module split remain future gates. Game02, main, Windows and network are untouched.

## Game01 mobile table overlay removal — 3 December 2026

- **Confirmed screenshot/UI defect:** The fixed mobile sidebar (62px tall at the viewport bottom) overlays Tarneeb's felt/table, trick cards and player focus during active play on phones. The full-page screenshots showed the bar across the game surface; standard no-horizontal-overflow assertions did not catch this obstruction.
- **Targeted CSS fix:** [`3eda3f13`](https://github.com/ibraheemodeh/fattet-l3bet/commit/3eda3f13b49df1b5e34f6687fe86b755ee9950bc) hides the mobile sidebar only when `body[data-page="game"][data-active-game="tarneeb"]` at 650px and below, and removes the now-unneeded 65px main bottom padding. The actual Tarneeb game toolbar still contains its accessible `→ المجلس` return button; other games and desktop navigation remain unchanged.
- **Browser regression added:** [`f7cfa888`](https://github.com/ibraheemodeh/fattet-l3bet/commit/f7cfa88877a0cc9d13b15876690310d59bfa690b) updates `test/e2e/tarneeb_viewport_gate.py` to assert the dock is hidden at 320–650px with a return-to-lobby button, and remains visible at desktop widths 651px and above.
- **Direct Playwright preview, not GitHub acceptance:** The identical CSS guard was injected into the previously certified offline HTML for a local browser check. Chromium at widths 320, 390 and 650px reported hidden sidebar and one toolbar home button, while at 651 and 1366px it remained visible; all five widths had no document horizontal overflow. These direct checks do **not** replace the current exact-SHA Chromium/Edge CI verdict.
- **Owner acceptance:** Still pending fresh full-match visual review and explicit owner confirmation, followed by independent post-acceptance code audit and module separation. Preserve bids 7–13, the owner-approved kaboot scoring, and `fullAccepted=false`. No Game02/main/Windows/network changes.

## Game01 CI closure evidence — 3 December 2026

- **The previously pending gates have now completed successfully.** Exact executable-source push SHA [`f7cfa888`](https://github.com/ibraheemodeh/fattet-l3bet/commit/f7cfa88877a0cc9d13b15876690310d59bfa690b): [Tarneeb Chromium/Edge push #46986941469](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986941469) **SUCCESS**, [tested web preview push #46986941472](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986941472) **SUCCESS**, [Tarneeb PR #46986951517](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986951517) **SUCCESS**. The web-preview build-test-publish job succeeded, not just its freshness preflight.
- **Latest documentation-only branch HEAD `58528d9b`:** [Tarneeb PR #46987045140](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46987045140) **SUCCESS** and [general PR #46987045056](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46987045056) **SUCCESS**. General jobs `audit` and `test` passed; Windows was skipped and must not be reported as tested. [Tracker integrity push #46987036064](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46987036064) **SUCCESS**.
- **Verified browser job steps:** pinned checkout to actual PR source SHA, built standalone offline HTML, ran engine/render regression, Chromium desktop acceptance, mobile/tablet viewport checks, mid-trick save/restore, Microsoft Edge acceptance and responsive/restore checks; screenshot and owner-review HTML uploads succeeded. These are automated results, **not** proof of manual owner UX signoff or independent Jawaker all-pass parity.
- **Do not count** the cancelled [general PR #46986951439](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46986951439) as a success. A successful subsequent general run supersedes the evidence gap, not the cancellation itself.
- **Remaining gates:** independently settle Issue #49 / four-pass Jawaker behavior, inspect the latest screenshots and owner-review HTML with human on phone and desktop, obtain explicit owner approval. Only **after** owner approval perform independent function-by-function audit, module separation, complete matches/regression on one final source SHA, and then Game01 final closure. `fullAccepted=false`; no Game02, main, Windows, or network changes.

## Game01 terminal restore-phase consistency — 3 December 2026

- **Confirmed logic gap by code inspection:** `validSaved` checked that `over` requires a score at or above the target, but did not check the inverse: a `roundEnd` snapshot could carry a terminal score and still be accepted. The genuine `scoreRound` transition chooses `over` whenever either score reaches the target, so this forged phase would reopen a finished match on resume.
- **Regression added:** [`e3b075ca`](https://github.com/ibraheemodeh/fattet-l3bet/commit/e3b075ca52e58d1a493057751353ab8cb44d7ac8) extends `test/tarneeb-saved-round-chronology.test.cjs` to create a real completed score checkpoint, forge `roundEnd`, and demand rejection while preserving valid `over`.
- **Fix:** [`29300045`](https://github.com/ibraheemodeh/fattet-l3bet/commit/293000457a25a5a62eccee6ed77f2c91bcc501be) rejects `phase==='roundEnd'` if either team's score meets or exceeds `target`. No changes to 7–13 labels, 13 kaboot scoring, shuffle/deal, Jawaker all-pass interpretation, or other games.
- **Evidence status:** The regression was added and the source guard was committed; no exact-`29300045` GitHub CI run had been returned at the initial query. **Do not count it as passed until Node and Chromium/Edge verdicts are verified.** Previously green browser CI on `f7cfa888` cannot prove the new engine change.
- **Remaining blockers unchanged:** Independent Jawaker four-pass evidence, real owner mobile/desktop UX approval, then separate post-approval function audit, module split, and exact-final-SHA regression. `fullAccepted=false`; do not move to Game02 or main.

## Game01 saved next-trick leader integrity — 3 December 2026

- **Reproduced defect before fix:** Real engine `validSaved` accepted a save forged after the first collected trick to give the next turn to a seat other than the winner. It also accepted a one-card next trick led by a different seat (after moving cards so hand counts, card uniqueness and trick order remained internally consistent), and accepted erasing the previous trick while forging the next turn. All three were reproduced against the actual GitHub `src/engines/tarneeb.js` blob `57ac560694ae5c16258fb4fe4db62451cad80f98` in an isolated JavaScript V8 execution; original saves were accepted.
- **Regression first:** [`e4735e7903f2cc0e6308fc70e2b7d97ef3ce4d84`](https://github.com/ibraheemodeh/fattet-l3bet/commit/e4735e7903f2cc0e6308fc70e2b7d97ef3ce4d84) added `test/tarneeb-saved-trick-leader.test.cjs` with three tests covering forged restored turn, forged second-trick leader with self-consistent card inventory, missing previous-trick record, and legitimate second-trick progression.
- **Code fix:** [`5083fbd9733a1e4702a458562a476e32ee29bfea`](https://github.com/ibraheemodeh/fattet-l3bet/commit/5083fbd9733a1e4702a458562a476e32ee29bfea) in `Tarneeb.validSaved` requires the previous collected `lastTrick` to contain four cards and its calculated winner to lead the subsequent trick. It checks the upcoming turn when no card has been led, and the active trick's first player when one or more cards are present. It also validates this provenance when collecting a second-or-later trick. This is saved-state integrity only; gameplay, scoring, bidding and visual 7–13 labels are unchanged.
- **Direct source validation (not GitHub CI):** the exact source with this guard executed in V8 for 45 fully finished deterministic bot matches across target scores 31/41/61: 590 scored rounds, 42,367 valid saved-state checkpoints, zero false rejections. All three previously accepted forged cases were now rejected.
- **CI:** exact executable SHA `5083fbd9733a1e4702a458562a476e32ee29bfea` triggered Tarneeb Chromium/Edge, offline HTML build, save/reload DOM, and general PR tests; they were IN PROGRESS/PENDING at initial check. Do not claim these new tests passed until GitHub confirms conclusion `success`. This fix does not establish Jawaker four-pass parity.
- **Acceptance unchanged:** No owner UI/UAT signoff; `fullAccepted=false`, code audit/modularization **only after** explicit approval. No Game02, Windows, network or `main` work.


## Game01 saved last-trick provenance regression — 3 December 2026

- **Engine guard:** [`2c03667a`](https://github.com/ibraheemodeh/fattet-l3bet/commit/2c03667ae01cd79928e03a16fe321795f270f347) extends `validSaved` to reject a completed last-trick card repeated in a live hand/current trick, duplicate card IDs inside `lastTrick`, and nonclockwise last-trick seat order. This is save-integrity hardening, not a scoring or bidding rule change.
- **Tests:** [`fe66c13b`](https://github.com/ibraheemodeh/fattet-l3bet/commit/fe66c13b906a166e2cedc527e0e812fb81dbc4d6) covers replaying a card from a live hand and corrupting last-trick seat order without changing the winner; [`2a61c0ee`](https://github.com/ibraheemodeh/fattet-l3bet/commit/2a61c0ee4575c4223b728f2b47dc62cf27b0dbcc) adds a direct duplicate-within-last-trick regression.
- **Exact-source browser evidence:** both [run 47045187907](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47045187907) and [run 47045181351](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47045181351) concluded **SUCCESS** on `fe66c13b`, including Chromium/Edge and restore. They **do not** certify the subsequent test-only SHA `2a61c0ee`; wait for its exact-SHA CI.
- **General and release:** [general 47045187942](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47045187942) and [web 47045181340](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47045181340) were still **IN_PROGRESS** at this check on `fe66c13b`; no cancelled run is accepted as passing.
- **Remaining:** independently verify four-pass Jawaker behavior; owner desktop/mobile visual UAT and explicit approval; only then independent code audit/module split and full final-SHA retest. `fullAccepted=false`, no Game02/main/Windows/network work.

## Owner closure request / canonical failed-Kaboot score — 3 December 2026

- **Binding Game01 product rule:** a failed bid of 13 (Kaboot) deducts **13** points, not 16. The owner reconfirmed this while requesting final testing and Game01 closure. Current engine `scoreRound` uses `-s.bid` for a failed 13; new records are tagged `individual-13-v3`. Pre-v3 saved historical scores are deliberately retained for compatibility and must **not** be rewritten.
- **Source-parity exception, transparently recorded:** the currently accessible Jawaker published Tarneeb rules at https://blog.jawaker.com/tarneeb-rules/ (scoring section) explicitly specify **-16** on failed 13 and a *contract-based* +26 versus +16 distinction. Our owner-approved failed-13 **-13**, solo +26/shared +16, and displayed **7–13** are intentional Game01 differences. Do not represent these as verified literal Jawaker parity. All-four-pass redeal was owner-confirmed earlier, but not independently documented in the published Jawaker rules.
- **Exact engine/test source:** `f01a279635edf7ac9af1af677bef2dbb45298f27`. Two [Tarneeb Chromium + Edge acceptance runs](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47046201067) and [PR acceptance run](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47046194143) both completed **SUCCESS** at that exact SHA, including browser scenarios and the new follow-suit restored-trick regression.
- **Direct V8 source execution, separate from GitHub Actions:** loaded current `src/engines/cards.js` and `src/engines/tarneeb.js` as shipped. Completed **54 full matches / 460 scored rounds / 33,045 save validation checkpoints**, across scores 31/41/61, with **zero** invalid legitimate states or stalls. A complete failed-13 round scored **-13** and validated its v3 history. Four consecutive passes triggered a clean unscored redeal. The deterministic follow-suit corruption test fixture was checked.
- **Not yet certified at initial record:** [general npm test / audit run](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47046201053) and [tested web-preview publishing run](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47046194233) were still `in_progress` at last query; audit was SUCCESS. No completed GENERAL / WEB conclusion is inferred from browser success. Owner requested **close Game01**, but that is a closure direction, not proof of personal hands-on mobile UX. Do not set `fullAccepted=true` until exact-source gates, completion checklist, and post-acceptance audit/refactor requirements are actually satisfied.
- **Scope remains:** Game01 only; do not merge `main`, touch Windows/networking, or start Game02 before the gates truly close.

## Superseding owner decision: failed Kaboot = -16 — 3 December 2026

**LATEST OWNER INSTRUCTION, OVERRIDES ALL EARLIER -13 NOTES ABOVE.** Regular Tarneeb Game01 must deduct **16 points** for a failed bid of 13 (Kaboot), matching Jawaker's [published regular Tarneeb scoring rules](https://blog.jawaker.com/en/tarneeb-rules-en/). Other failed bids still deduct the number bid. This changes **only the failed 13 bid**: owner-approved solo +26 / partner-shared +16 successful 13 sweep and UI labels 7–13 remain untouched. Do not infer that all other Jawaker variants or UI/rule differences are resolved.

- Source change: [`dafa33f1`](https://github.com/ibraheemodeh/fattet-l3bet/commit/dafa33f147ff6ddd7c46cb0d08101f0bd76dd818) makes `scoreRound` apply -16 on failed 13.
- New history format `individual-13-v4` validates new -16; earlier `individual-13-v3` rows with -13 and older `individual-13-v2` / unversioned -16 remain loadable without retroactively editing earned scores. All other record scoring remains unchanged.
- Regression coverage includes `test/tarneeb-kaboot-failure-penalty.test.cjs`, `test/jawaker-tarneeb-official-scoring-oracle-web.test.cjs`, `test/jawaker-tarneeb-exhaustive.test.cjs`, `test/tarneeb-human-vs-bots-150-seeded-matches.test.cjs`, `test/tarneeb-jawaker-complete-html-playthrough.test.cjs`, `test/tarneeb-saved-state-integrity.test.cjs`.
- During first GitHub runs after the change, the engine correctly returned -16 but five assertions retained old -13 or a mistakenly replaced `individual-16-v4` tag. See failed [run 47047534308](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47047534308). Those regression expectations were repaired through [`72f4824a`](https://github.com/ibraheemodeh/fattet-l3bet/commit/72f4824a2a7af8b8de5bff0daeb096163dd498bf).
- **Direct independent runtime check (not CI):** true failed-13 round finished at -16, recorded `individual-13-v4`, restored as valid; old historical v3 -13 restored valid; forged new v4 -13 rejected.
- **CI gating:** require a SUCCESS conclusion for browser + Node + offline release on a SHA containing these fixes. Earlier CI failures are real and were tied to outdated test expectations. Never mark `fullAccepted=true` solely because source was changed; no `main` merge or Game02 before gate completion.
