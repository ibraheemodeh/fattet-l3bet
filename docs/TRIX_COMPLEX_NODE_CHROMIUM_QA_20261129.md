# Trix Complex 04/50 — local Node and standalone Chromium QA evidence (2026-11-29)

Status: **IN_PROGRESS**, not PARTIALLY_APPROVED_OFFLINE. Game 05 not started.
Branch: `feature/rules-audit-50-20261126`.

## Exact source integrity

The local test workspace could not clone the private repository because github.com DNS was unavailable. Files were instead obtained through the connected GitHub API and manually reconstructed locally, **then verified byte-for-byte with Git blob hashes**:

| File | Verified Git blob SHA |
| --- | --- |
| `src/engines/cards.js` | `a2bf3e179f8a7f6b3b9d44133bab663321dcb487` |
| `src/engines/trix.js` | `8af974b013053f9c4f9794a3353ac942e1fd4df8` |
| `test/trix-complex-50-seeded-all-doubles-conservation.test.cjs` | `4f8ba7573c1c8ae6e1a08f77460e9e89853a9982` |
| `test/trix-complex-50-seeded-independent-trick-oracle.test.cjs` | `977942d8189b845331070cbc8c52a39031ba2875` |
| `test/trix-complex-50-seeded-save-resume-parity.test.cjs` | `431af0505cd55893f8d7cfe116a46e029e2e2ad5` |

## Node.js 22.16.0 — actually executed locally

Command: `node --test test/trix-complex-50-seeded-*.test.cjs`

**PASS: 3 tests, FAIL: 0, duration approximately 0.6 seconds.**

- 50 complete matches doubling every eligible K♥ and Q: all eight contracts, all expected 20 doubles per match, balance.
- 50 complete randomized matches with independently computed legal moves, trick winners, scoring bonuses/penalties, sequence placing and passes.
- 50 complete matches with repeated serialized JSON state interruptions, matching uninterrupted scores, results and winners. This tests the **engine's JSON persistence parity**, not actual browser storage.

These tests used exact verified GitHub source blobs, not modified source, and are now proven under Node, rather than only the earlier V8 alternate runner.

## Chromium interactive standalone QA harness

A separate self-contained HTML QA preview was assembled using the same two verified engine source files, with an independently authored small demo UI. The original `src/app.js` UI was **not** bundled or exercised.

Chromium Playwright via `page.set_content`: 320×740, 375×812, 768×900, 1366×900, 1920×1080. Per viewport: 3 manual interface clicks, simulated save/reload state restoration into a fresh page, one full eight-contract browser match, zero JavaScript page errors, zero document horizontal overflow. **5/5 viewport runs passed on this standalone harness only**.

Important limitations: file:// and localhost navigation are blocked by the browser sandbox. QA used an **injected in-memory localStorage shim** in the fresh test page instead of native persistent browser storage. This is **not** evidence that `src/app.js` save/restore or native `localStorage` worked. Chromium also did not test the full product UI, its normal build, responsive styles or screenshot against Jawaker. The HTML artifact and screenshots were created in the local task workspace, not checked into the repository.

## Remaining before partial approval

- Build and exercise actual `src/index.html` + `src/app.js` + CSS and dependencies in Chromium (or equivalent tested preview) on the correct SHA.
- Verify real localStorage persistence across browser reload with actual application, full human/bot game, controls, console errors, 320–1920 layouts, responsive card privacy.
- Assess exact Jawaker parity beyond published rules and resolve any remaining edge cases.
- Separate final gate: issue #33 GitHub Actions runner availability, npm test/build and Edge on the **latest commit**.

No changes to `main`, Windows, or merges. No final acceptance claim.

## 29 November — integration exercising original app.js (new)

A new automated regression was added at `test/trix-complex-original-app-ui-reload-integration.test.cjs` (commit `e233cea`).

- Fetched and executed **exact original `src/app.js`** blob `3ac22de281092c062535d1617593b58b96854750` in a JavaScript V8 isolated runtime with a small **mock DOM** and memory-backed `localStorage`; also fetched actual `src/catalog.js` blob `0f9850a531b81dee18902fa8232a2cf7f92827e2`, Cards and Trix engines.
- Used the application's **real registered click event handler**, real `render()`, `schedule()`, `save()`, boot restore logic and bot scheduling, rather than the previous standalone QA interface.
- **PASS:** 5 complete 8-contract human/bot matches; over 500 user-event actions and 75+ completely new application boot/restore/resume cycles, with all phases covered. Each round checked rendered game toolbar, all other players' hidden card IDs not present in playable hand buttons, save/reload equality, no `render()` errors, end-of-game records and score conservation.
- The exact test file was executed in V8 with `node:test`, `node:assert/strict`, `node:fs` and `node:path` substituted by a minimal compatible harness. The same new test has **NOT** been executed using Node itself; original product app was **NOT** loaded in Chromium.
- The mock cannot prove actual browser event propagation, layout, real `localStorage` persistence, accessibility or viewport fidelity. Chromium native and full app remain outstanding. No approval transition.

Therefore **IN_PROGRESS** remains appropriate. No main/Windows changes or merges.

## متابعة إضافية 29 نوفمبر — توسيع اختبار التطبيق الأصلي

- تم تشغيل نسخة موسّعة من اختبار التكامل نفسه داخل V8 باستخدام mock DOM وذاكرة localStorage؛ **PASS: 50 مباراة كاملة** للعبة تركس كمبلكس، مع حدود فحص **750+ إعادة تشغيل/استئناف** و**5000+ إجراء بشري**. هذا تشغيل اختبار محاكاة، **ليس تشغيل Node.js الفعلي أو Chromium**.
- تم تثبيت نفس التوسعة في ملف الاختبار على فرع التطوير: [commit 8380e1a](https://github.com/ibraheemodeh/fattet-l3bet/commit/8380e1ad01792ebfd4a1c55e9c3166572fc3dfb0). لا يوجد تعديل بمحرك اللعبة أو الفرع main.
- العائق المتبقي قبل الاعتماد الجزئي: تجربة التطبيق الفعلي داخل Chromium/Edge مع التخزين الحقيقي، وأحجام شاشات مختلفة، وفحص مستقل للقواعد الخاصة. الحالة تبقى `IN_PROGRESS`.

## 29 November — expanded Node oracle + real-Chromium acceptance runner

- Expanded the **actual independent Node.js** oracle test from 50 to **500 full randomized matches**. Locally executed `node --test` using exact Git engine blobs; 1/1 test PASS, ~0.55 s, no failures. New test blob `a87d72734ae25546d07ba75e2068c76651170e0d`, commit [`f081912`](https://github.com/ibraheemodeh/fattet-l3bet/commit/f081912e87709db9058a4a857298463d2dff57c4).
- Created `scripts/qa/trix_real_chromium.py`, commit [`a406ea2`](https://github.com/ibraheemodeh/fattet-l3bet/commit/a406ea29aa80eb58b0f771037c271494d966e9c2). It is an **acceptance harness**, not a passed test result. It builds/serves the original app HTML on localhost, tests 5 viewport sizes, real `localStorage` across reload, one complete interactive human/bot match, score conservation, and JavaScript page errors.
- Invocation in a normal environment: `npm run build:web && python scripts/qa/trix_real_chromium.py` with Python Playwright and Chromium installed; can set `PLAYWRIGHT_CHROMIUM` to the browser binary. No Windows application build or changes.
- **Blocked here**: Chromium is installed, but this sandbox's policy returns `net::ERR_BLOCKED_BY_ADMINISTRATOR` for `file://`, `http://localhost`, `http://127.0.0.1`, external URLs, and `data:` navigations; network restriction is independent of repository Actions. Therefore the runner's browser assertions **have NOT been executed on original app** and must not be marked PASS.

The game remains **IN_PROGRESS** until an original app, native-browser-storage, responsive-layout Chromium run succeeds. #33 remains a separate final CI blocker.

## 29 November — Jawaker 2025 closed doubling regression fixed (Game 04)

Official rules were checked against:
- https://blog.jawaker.com/trix-complex-rules/ (K♥/Queens doubling, score transfer)
- https://blog.jawaker.com/en/closed-doubling-en/ (**14 November 2025 update**: doubled cards are secret until the round starts)

**Fail-first evidence:** two local Node tests against the old engine failed because `s.doubles` immediately showed declared cards during the four-player doubling phase.

**Implementation:** engine commit [`a193bf0`](https://github.com/ibraheemodeh/fattet-l3bet/commit/a193bf04c224e17bb83d64b123a6f88b0d2d4ed8) adds a pending `s.pendingDoubles` buffer for `trix-complex` and `trix-complex-partner`. `s.doubles` stays empty until all four declarations are completed; when the phase switches to `play`, choices are revealed in the engine and scoring is unchanged. The buffer is JSON-serializable to support intermediate save/reload. Other variants are intentionally unchanged pending their **own** parity audits.

**Tests updated/added:** [`00b0349`](https://github.com/ibraheemodeh/fattet-l3bet/commit/00b03497d77e171c47841e743a095b00f63c388d) (500-match independent oracle), [`08d3c2c`](https://github.com/ibraheemodeh/fattet-l3bet/commit/08d3c2c7a4e5811ebbd3027d15b934aecb4e32ac) (contract reveal timing), [`c0abc12`](https://github.com/ibraheemodeh/fattet-l3bet/commit/c0abc12c1de2ad5d0bbce65c5658ba1bec163341) (2025 closed-double regression, individual/partnership and JSON roundtrip).

**Actually executed (after patch):**
- Node v22.16.0: **7/7 PASS** — 500-match independent oracle, 50-match all-doubled conservation, 50-match JSON interruption/replay, and four new closed-doubling tests. Exact Git blobs for tested engine (`18a78f0c8b53e2631ef7d3b2aa0d3f7164e0bac1`), 500-match test (`63aa883e4e9468a3de798b73adc4537ea06b5ba4`), and new closed-doubling regression (`0a7f3193816de831c1a6d4877f13741ba0ede3c3`) were verified locally.
- V8 using **exact current GitHub files** and an assertion shim: **8/8 PASS** — contract validation, closed reveal, and updated 500-match oracle. This is not a substitute for Node integration or Chromium.
- Standalone HTML QA harness was rebuilt with the **updated engine**; Chromium `page.set_content` smoke verification at 320,375,768,1366,1920: **5/5 PASS**, 3 UI clicks and one completed 8-contract match per viewport, no JS errors/overflow. The storage is still **a shim**, not browser-native.
- Original product app `src/app.js` has **not** been tested end-to-end in native Chromium on a real origin, because browser navigation is administratively blocked. The patched full-repo `npm test` + `build:web` + Edge CI remain pending.

**Acceptance: IN_PROGRESS**. This closed-doubling improvement is *not* a claim of final/100% Jawaker parity or UI approval. No changes to main, Windows, or merges.

## 29 November — original-app Chromium in-memory harness (new, NOT YET RUN)

Added `scripts/qa/trix_original_app_inmemory_chromium.py` in [commit 69a6c29](https://github.com/ibraheemodeh/fattet-l3bet/commit/69a6c290c96db0f447f628c6646a017565490646), on the audit branch only. Unlike the previous standalone Chromium demo, this harness loads the **real bundled app** from `dist/Fattet-L3bet.html` into Chromium using `page.set_content` on `about:blank`, avoiding forbidden URL navigation. It is designed to exercise actual `src/app.js` event handlers and rendered UI, five viewport sizes, complete eight-contract gameplay, card visibility, closed doubling confidentiality, and re-initialization with serialized game state.

Run: `npm run build:web && python scripts/qa/trix_original_app_inmemory_chromium.py`.

**Important distinction:** the harness replaces `localStorage` with a clearly labelled in-memory adapter and simulates reopening via a *new Chromium document*, not a genuine native browser reload or native persistent storage. It cannot approve the native-storage acceptance requirement even if it passes. Only Python syntax and the isolated Chromium `about:blank`/shim technique have been smoke-checked in the local environment; the **full original-app harness has not run** because the private project's complete bundled HTML is unavailable locally. No `PASS` is claimed for actual UI, five viewports or full game. Native-origin navigation remains blocked by `ERR_BLOCKED_BY_ADMINISTRATOR`. Game 04 stays `IN_PROGRESS`; game 05 not started.

## 29 November — match-outcome draw correction (game 04)

**Fail-first:** on the GitHub engine blob before the fix, a completed four-kingdom Trix Complex match whose final top score was tied between players 0 and 1 returned `winners=[0,1]` but no `draw` flag. The app's `after()` only treated all-four-way ties as draws, so a joint leader including the human could incorrectly be recorded as a sole win.

**Fix:** [engine commit 9428583](https://github.com/ibraheemodeh/fattet-l3bet/commit/9428583fbb6d7472bd8447ae5a9b74e660068705) sets `s.draw` whenever the highest **individual scores** (or highest **two team totals** for partnership) are tied; unchanged `s.winners` still lists every tied leader / both winning partners. This respects the existing app record handling without classifying both members of a winning partnership as a draw.

**Regression:** [test commit 26679b7](https://github.com/ibraheemodeh/fattet-l3bet/commit/26679b7977ebffb996d0e34f6948555e37d4d5dd) adds `test/trix-complex-draw-outcome-regression.test.cjs`: two-way individual draw, unique individual winner, three-way individual draw, unique partnership winner, and equal partnership team scores. Test states reach the actual final Trix sequence play and `end()`, with score conservation.

**Actually executed on fetched current Git blobs** (engine `71fbd2b31b2e812c874d69cd999b2203ffabec65`, new test `0af7986298518b291adddfa9efcf8b2f811bf81e`): all **5/5 new tests PASS** in isolated V8 with a small `node:test` / `assert` adapter; the existing **500-match independent oracle PASS** in the same V8 runner against the patched engine, covering moves, doubles, trick winners, sequence and conservation. This was **NOT** an official Node `node --test` execution, nor full-repo CI/Chromium. Game 04 remains `IN_PROGRESS` until original-app Chromium/native `localStorage` evidence and the remaining acceptance gates are satisfied.

## 29 November — actual app result-record regression (Game 04)

The previous engine fix for ties was now checked through the **actual original `src/app.js` save/after/record/render event path** (not merely via engine state). Four seeded final-sequence scenarios were executed using the current GitHub source blobs with mocked DOM and storage:

1. Individual 2-player tie at top: record `draw=true`, `won=false`.
2. Individual unique human winner: record `draw=false`, `won=true`.
3. Partnership win by seats 0 and 2: record `draw=false`, `won=true`.
4. Partnership equal team totals: record `draw=true`, `won=false`.

**4/4 PASS** in isolated V8 with a Node API adapter; each included original app restore-banner click, actual final-card click callback, one result record, and zero logged render errors. New persistent test: [`test/trix-complex-original-app-draw-record-regression.test.cjs`](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/test/trix-complex-original-app-draw-record-regression.test.cjs), [commit `bffc840`](https://github.com/ibraheemodeh/fattet-l3bet/commit/bffc8407553941fef4d2dbfabb17e5da194ab11d). Git blobs: app `3ac22de281092c062535d1617593b58b96854750`, engine `71fbd2b31b2e812c874d69cd999b2203ffabec65`, regression `f7128d36dd98f86143e3465eb59b6df20d443d4f`.

**Browser probe:** an actual Chromium test with a minimal HTML document confirmed that `page.set_content`, inline JavaScript modules and a memory-backed storage adapter operate as expected. However a navigation intercepted via Playwright `page.route(...fulfill)` still returned `net::ERR_BLOCKED_BY_ADMINISTRATOR`: this environment **does not permit native-origin navigation**, even if the response body is provided locally. This probe was on synthetic HTML, **not the product UI**. The original-app Chromium full-game test and true native-storage reload remain **NOT RUN**.

**Decision:** Game 04 remains `IN_PROGRESS`. No partial acceptance, game 05 not started, CI/Edge final checks remain open.

## 29 November — real Node.js 22.16.0 rerun against current engine SHA

Local `git clone` could not resolve github.com. To avoid a false positive from reconstructed/modified source, the current GitHub texts were materialized directly into a temporary Node workspace and individually compared with `git hash-object` to the repository's **exact** blob SHAs:

| Source file | Verified blob SHA |
| --- | --- |
| `src/engines/cards.js` | `a2bf3e179f8a7f6b3b9d44133bab663321dcb487` |
| `src/engines/trix.js` | `71fbd2b31b2e812c874d69cd999b2203ffabec65` |
| `test/trix-complex-50-seeded-independent-trick-oracle.test.cjs` | `63aa883e4e9468a3de798b73adc4537ea06b5ba4` |
| `test/trix-complex-draw-outcome-regression.test.cjs` | `0af7986298518b291adddfa9efcf8b2f811bf81e` |

**Actually executed, not simulated:** `node --test test/trix-complex-50-seeded-independent-trick-oracle.test.cjs test/trix-complex-draw-outcome-regression.test.cjs` using Node.js **v22.16.0**. TAP: **6 tests PASS, 0 FAIL**; approximately 0.56 seconds on this run. One test exercises **500 complete randomly seeded Trix Complex matches** against an independent oracle covering legal moves, trick scoring, hidden doubling, sequence and total score conservation; the other five validate individual/partnership draw outcome cases.

This upgrades the previously V8-only post-fix evidence to **real Node proof on the patched engine and exact committed test files**. It is still a targeted subset, **not** `npm test` of the full repository, and **not** the full HTML/Chromium, native `localStorage`, Edge or CI. Those remain open before partial/final approval as defined above. **Game 04 remains `IN_PROGRESS`, game 05 not started.**

## 29 November — real original result-screen fix (Game 04)

**Fail-first UI defect found:** when a Trix Complex match ended with equal highest score, `src/app.js` showed “تعادل، والجلسة مكملة” (“draw, session continues”) even though `phase='over'`. The result badge also showed the ♜ win trophy if the human was among tied winners. This contradicted the engine's now-correct `draw=true` and the saved result record.

**Implementation:** [commit `1844763`](https://github.com/ibraheemodeh/fattet-l3bet/commit/1844763b887108bbb0fb7354c6487ae845d1f4fb) changes the finished-draw title to **“تعادل، انتهت المباراة”** and reserves the ♜ medal for a **non-draw completed human victory**. `roundEnd` message and unique victory handling remain unchanged.

**Permanent regression:** [commit `b001961`](https://github.com/ibraheemodeh/fattet-l3bet/commit/b00196139e733533e8d646c2aee846c6f08bf110) extends the original `src/app.js` simulated-DOM test to check visible result HTML, not only persisted win/draw data. Fail-first on the previous original UI: **2 PASS / 2 FAIL** (both draws showed the wrong completion message). After the UI fix: **4 PASS / 0 FAIL**, covering two individual outcomes and two partnership outcomes. Actual current blobs: app `e296791954bba3f3975dba9a414c1acc828f7006`, test `cee2b0ddc3bab1d351b01a78013d0093b9b860d4`.

**Recheck:** an additional 500-full-match independent oracle against the patched engine blob `71fbd2b31b2e812c874d69cd999b2203ffabec65` passed in isolated V8 with Node API adapters (current test blob `63aa883e4e9468a3de798b73adc4537ea06b5ba4`). These specific reruns were **not** native Node or full Chromium. Prior real Node results are documented in the preceding section.

**Browser blocker confirmed as administrator policy:** this testing environment has Chromium policy `URLBlocklist: ["*"]`, which blocks all navigation to local or external URLs, including localhost with direct-proxy flags. We did not attempt to bypass this policy. The isolated `page.set_content` approach can help test script logic on a blank page, but cannot establish a genuine origin or native `localStorage` persistence.

**Status remains `IN_PROGRESS`**. Neither original browser product nor native storage has been verified; no transition to partial approval or game 05.

## 29 November — alternative-browser attempt (Firefox, Edge, WebKit)

The user requested a different browser because this environment's managed Chromium has a navigation block. An actual environment check showed:

| Playwright backend | Result here | Reason |
| --- | --- | --- |
| `firefox` | NOT RUN | Firefox browser executable is absent (`BrowserType.launch: Executable doesn't exist`) |
| `webkit` | NOT RUN | WebKit browser executable is absent (same Playwright launch error) |
| `edge` | NOT RUN | Microsoft Edge distribution is absent (`Chromium distribution 'msedge' is not found`) |
| `chromium` | BLOCKED for origin navigation | Installed; local/external URL navigation is denied by administrator policy |

Attempting to reach the Playwright browser download CDN also failed DNS resolution (`Could not resolve host: cdn.playwright.dev`), so we could not install Firefox during this run. **No alternative-browser match, storage test, or UI test passed.**

A real change was committed to `scripts/qa/trix_real_chromium.py`: [commit `0e4a77f`](https://github.com/ibraheemodeh/fattet-l3bet/commit/0e4a77fe34056bcf235815d30a3c75ed9d2f1ba1). The same real-HTML/native-localStorage QA can now select `QA_BROWSER=firefox`, `webkit`, `chromium` or `edge` (Playwright's installed Microsoft Edge channel). To run in an unrestricted environment with Node, Python and Playwright:

```sh
npm run build:web
python -m playwright install firefox
QA_BROWSER=firefox python scripts/qa/trix_real_chromium.py
```

On Windows PowerShell, set `$env:QA_BROWSER='firefox'` before running the Python script. For already-installed Microsoft Edge use `QA_BROWSER=edge` (or PowerShell `$env:QA_BROWSER='edge'`). The script's native `page.reload()`, `localStorage`, viewport and eight-contract assertions remain, and are **not yet verified in Firefox/Edge**.

Decision remains `IN_PROGRESS` for game 04. No change to main, Windows build, or game 05.

## 29 November — exact latest-source offline HTML candidate (user-requested game 04 parity with 01–03)

**Completed deliverable, NOT YET native-browser approved:** [`gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html`](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html), final build [commit `1bb6837`](https://github.com/ibraheemodeh/fattet-l3bet/commit/1bb6837ef1a918395c505dc012295d4e2946fa62). The file was assembled from all **25 source inputs pinned to one immutable commit** `370bbadf70379fa7eced7630184243b7ae814731`, following the repository's `scripts/bundle.cjs` embedding rules. Contains 22 classic inline JavaScript scripts, one inline application module (including bundled Chess code), inline CSS and no external JS/CSS. **407,047 JavaScript string code units**; final Git blob SHA `75beb068a68a870322d427e01a656b6fc462b6f8`.

- Syntax compilation of **22/22 classic scripts and the assembled module**: PASS.
- All 50 catalog entries are present; the current Game 04 implementation is included (closed doubling `pendingDoubles`, corrected draw/winner scoring, corrected finished-draw result view).
- Git comparison from the source snapshot `370bbadf` through QA addition `d306785` shows **only the new HTML candidate and new QA runner** were added; no application source changed after the source snapshot.

**Actually executed on the scripts extracted from the final HTML artifact in V8, with the application's original event handlers, bots, render and mocked DOM/storage**:

| Offline app simulation | Result |
| --- | --- |
| 3 complete human/bot games through original bundled `app.js` | **PASS 3/3** |
| Contracts | **24**, eight per match |
| Human UI click handler actions | **386** |
| Serialized mock-storage application reboots/resumes | **47** |
| All expected phases seen | contract/double/play/collect/roundEnd/sequence |
| Conservation of total game scores | 0 at match end for all three |
| JavaScript render/error logger errors | **0** |
| Private opponent card IDs rendered as human hand buttons | **0** |
| Exact final offline HTML blob tested | `75beb068a68a870322d427e01a656b6fc462b6f8` |

**Important limitation:** This run used a simulated DOM, timer queue and storage, NOT Chromium, Firefox, native `localStorage`, real page reload, 13 responsive viewports or physical human clicks in a browser. It does **not** satisfy the native-browser gate from games 01–03.

A **reproducible real-browser acceptance runner for this exact new HTML** was added at [`scripts/qa/trix_latest_html_browser_gate.py`](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/scripts/qa/trix_latest_html_browser_gate.py), [commit `d306785`](https://github.com/ibraheemodeh/fattet-l3bet/commit/d30678530aa76d60f9ea4b841e7228277fb7198a). It is designed to test **3 full matches, 13 viewports (320–1920), native `localStorage` reload across contract/double/play/sequence, privacy, eight-contract history, scores and one end-of-game record per match**. It has **NOT BEEN EXECUTED successfully** here due managed Chromium's `net::ERR_BLOCKED_BY_ADMINISTRATOR`; Firefox, WebKit and Edge binaries are not installed.

To use it in an unrestricted environment with Python Playwright/Chromium:
```sh
python -m playwright install chromium
python scripts/qa/trix_latest_html_browser_gate.py
```
For Firefox or Microsoft Edge set `QA_BROWSER=firefox` or `QA_BROWSER=edge` and install the browser.

A source-integrity checker was added at [`scripts/qa/check_trix_latest_html.cjs`](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/scripts/qa/check_trix_latest_html.cjs), [commit `684f7b7`](https://github.com/ibraheemodeh/fattet-l3bet/commit/684f7b7cb8a1c2908b84ded021207fb519bec48b). This is read-only, reconstructs the expected standalone file from checked-out sources and verifies exact equality, source freshness and SHA-256; **its native Node execution has not been claimed in this run**. Invoke with `node scripts/qa/check_trix_latest_html.cjs`.

**Acceptance decision:** Game 04 remains `IN_PROGRESS` rather than silently granting the 01–03 browser-level partial approval. **The latest-source standalone artifact itself is ready for local trial**, but its real-browser check must PASS first to get `PARTIALLY_APPROVED_OFFLINE` under the same rules. CI/Edge/#33 are separate final-acceptance issues. No main/Windows/merge changes.
