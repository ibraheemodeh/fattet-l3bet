# Game50 — تحديث وضع المنافسة المحلية (1 ديسمبر 2026)

**اعتماد مستقل ومحدود النطاق:** `LOCAL_TWO_SEAT_CPU_PROTOTYPE_TESTED`. تمت إضافة واجهة ومحرك لمنافسة محلية بين الإنسان والكمبيوتر. **هذا لا يعني اعتماد نسخة جواكر التنافسية أو خدمتها الشبكية**؛ يبقى `fullAccepted=false`.

- **SHA المصدر المختبر:** `a8d1420952cc02feb5c2ff5ebf5328f1722d799a`.
- **بوابة اللعبة الموجهة:** [GitHub Actions 46664156946](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46664156946) — **3/3 SUCCESS**: independent-rules وchromium-browser وedge-browser.
- **اختبارات Node الموجهة:** **23/23 PASS**، بما فيها 250 مباراة محاكاة كاملة، وحساب مستقل للنقاط والفوز، واختبار يمنع اختيار فائز غير صحيح قبل اكتمال نتيجة الخصم.
- **اختبار HTML فعلي:** Chromium وMicrosoft Edge، مباراتان لكل متصفح مع نقرة إنسان تحرز نقاطًا وحركة بوت حقيقية، 13 مقاس شاشة، والحفظ والاستعادة، دون أخطاء JavaScript. تسجيل Chromium: 10 نقاط للإنسان مقابل -90 للكمبيوتر في سيناريوهات الاختبار، ولا يقيس ذلك جودة البوت.

## ما أصبح منفذًا

1. شبكتان 25×10، نفس 40 موقعًا للألغام والمنطقة المكشوفة البدائية، مع أعلام وأرواح ونتائج مستقلة.
2. ثلاث أرواح وخسارة 100 نقطة عند اللغم، و10 نقاط للمربع الآمن المكتشف بعد المنطقة الابتدائية، وخمس دقائق ومكافأة الوقت المتبقي إن اكتملت اللوحة.
3. مقارنة حقيقية بين نتيجة طرف انتهى ورصيد طرف لا يزال يلعب، مع انتهاء مبكر عند تخطي النتيجة وانتهاء عند الوقت أو استنفاد الطرفين.
4. بوت محلي بسيط يختار مربعات مغلقة دون استغلال مكان الألغام المخفي. أوضاع التدريب القديمة والكلاسيكية ما زالت تعمل.

## فروقات مطابقة جواكر المتبقية

- موقع وتفاصيل فتح المنطقة الابتدائية وطريقة احتسابها، وتعادل النقاط، وتوقيت الحسم المبكر يحتاج **اختبار جواكر الفعلي**؛ الحالي تفسير محلي.
- لا توجد جلستان بشريتان حقيقيتان بخادم موثوق؛ الألغام موجودة في متصفح اللعب المحلي، فلا يوجد ضمان سرية شبكة عامة.
- HTTPS خارجي، إعادة الاتصال، منع الغش، الضغط، اختبار جهاز الهاتف الفعلي، اعتماد المستخدم النهائي لم يتم.
- يظل اعتماد الألعاب الخمسين الشامل مستقلًا عن نتيجة بوابة هذه اللعبة.

---

## التقرير التاريخي: وضع التدريب الفردي لخمس دقائق (لا يزال مدعومًا)
# Game 50 — Minesweeper / كانسة الألغام — Offline timed-practice audit

**Official Jawaker Arabic:** https://blog.jawaker.com/minesweeper-rules/  
**Official Jawaker English:** https://blog.jawaker.com/en/minesweeper-rules-en/  
**Review date:** 2026-12-01  
**Branch:** `feature/rules-audit-50-20261126`

## Officially published Jawaker mechanics
- Competing 2-player game played over **5 minutes**.
- **25 rows × 10 columns**, **40 mines**, matching mine placement and same initially exposed opening for both competitors.
- Each participant starts with **3 lives**; hitting a mine consumes one life and deducts **100 points** rather than instantly losing the game.
- Each safe square contributes **10 points**. Remaining seconds at completion add **1 point per second**.
- Flags and adjacent-number-based chording are supported.
- Results compare **both players**, including cases when all lives expire, time runs out, or a player solves the whole board.

## Verified local mode and gaps
- The existing HTML app has an **optional solo five-minute practice** on the published 250-cell/40-mine/3-life scoring grid.
- It tests safe first click, random 40-mine placement, adjacent count, flood reveal, flagged squares, chording, mine hits, terminal scoring, and the immutable end state.
- The app opens the first clicked square and its safe ring; the official two-player same-map shared starting region is **not** implemented.
- The game does **not** give two participants the same generated board or compare their scores, so it cannot be certified as the official two-player competitive game.
- Extra untimed 9×9 classic and 25×10 local practice modes are **additional game modes**, not evidence of Jawaker competitive parity.
- No network rooms, ranking, remote reconnect, public HTTPS, physical-device UX or Windows acceptance has been claimed.

## Automated QA
- New independent seeded test: 500 complete five-minute local games, checks 250-square neighbor numbers, 40 mines, 3-life score, safe +10, hit −100, seconds bonus, terminal immutability, and save/restore.
- Browser gate: two complete five-minute local HTML sessions on each of Chromium and Microsoft Edge, 13 viewport widths, direct DOM interactions, native localStorage reload and screenshots.
- Workflow: https://github.com/ibraheemodeh/fattet-l3bet/actions/workflows/game50-mines-offline-acceptance.yml
- Individual run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46625936887

## Decision
Only **local solo timed-practice** may pass the offline acceptance gate after tests on the latest source SHA are green. The published Jawaker competitive mode remains **unimplemented**, and `fullAccepted=false` is mandatory. Successful local tests must not be described as complete official parity.

## 2026-12-01 — official score settlement and life-exit correction
**Source-pinned code/test SHA:** `d7069738334499bdc03681a8abbc014f4cb10317`.

The public Arabic rules explicitly say each safe square adds 10, each mine hit subtracts 100, each remaining second adds 1, and when a player exhausts all three lives their score is saved while the opponent continues until overtaking it or also running out of lives.

### Changes implemented
- The local two-seat mode now freezes the remaining-time bonus when a participant's run ends, including when their third life is exhausted. This applies the public article's unqualified +1-per-remaining-second rule literally; **the exact life-exit bonus timing still needs observation in the real Jawaker client**, so this is a documented implementation interpretation, not a claim of verified proprietary parity.
- After every safe reveal, the engine immediately compares the live player's score with the finished opponent's saved total. If the live score overtakes it, the match ends on that same action instead of waiting for the next one-second clock tick.
- The local UI now tells a player whose lives are exhausted that their score is saved and the computer opponent continues; the board remains disabled for that finished seat.

### Source-pinned verification
- Focused workflow [46691002007](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46691002007): **3/3 SUCCESS** — independent rules, Chromium, and Edge.
- **26/26 Node tests PASS**, zero failures. Includes 500 seeded five-minute solo sessions and 250 seeded two-seat local bot matches, plus regressions for life-exit time bonus, frozen saved score, and same-action score overtaking.
- Chromium and Edge each completed two local duel browser sessions, 13 viewport sizes, localStorage reload and CPU actions with **zero JavaScript errors**; each also ran the timed solo browser regression.
- The combined games 48–50 and full web-preview workflows are tracked separately; their results must not be inferred from this focused Game50 run.

### Still not accepted as full Jawaker parity
- Verify the exact initially revealed common region and the precise in-app timing/eligibility of the +1-per-second bonus after life exhaustion.
- Two real human clients, authoritative shared board, hidden-mine isolation, HTTPS, reconnect, anti-cheat/security/load tests and physical mobile UX remain outstanding.
- Keep `fullAccepted=false`; the verified scope is a local two-seat CPU prototype only.

## 2026-12-01 — persisted scoreboard regression closure
**Latest code/test SHA:** `15ee73f4862d52997c914d7a1555d03fc872804d`.

A further regression was found while reviewing the life-exit path: the participant's `boards[p].totalScore` was frozen correctly, but the derived persisted `s.scores` array could remain stale while the other participant continued. The engine now synchronizes the aggregate score before deciding whether the match is over. A seeded fixture verifies a player with two mine hits and 40 safe squares reaches a frozen total of 300 after the third hit and 200-second bonus; the other player remains active, the saved total does not decay, and the aggregate scoreboard remains `[300, 0]`.

- Focused workflow [46692344904](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46692344904): **3/3 SUCCESS** (independent-rules, Chromium, Edge).
- **27/27 Node tests PASS**, zero failures; includes the new persisted-aggregate-score regression.
- Chromium and Edge: two local duel browser sessions each, 13 viewports, native reload and bot actions, zero JavaScript errors; timed solo browser regressions also passed.
- The combined Games48–50 and full repository web-preview workflows are running separately on this SHA. Do not infer their completion from the focused Game50 success.

### 2026-12-01 — combined Games48–50 source-pinned browser acceptance
- On the same code/test SHA `15ee73f4862d52997c914d7a1555d03fc872804d`, combined run [46692344856](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46692344856) completed **3/3 SUCCESS**: independent logic, Chromium, and Edge.
- Both real browser jobs replayed the local HTML flows for Games48, 49 and 50 successfully. This does not convert any local-practice result into full official/network parity.
- Whole-repository `npm test` and the final standalone preview publish are tracked in separate run [46692345291](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46692345291); at this point `npm ci` and `npm run build:web` passed and `npm test` was still running.


## 2026-12-01 — covered-cell number metadata privacy regression
- **Source/test SHA:** `9ac86a38ce3967cddef4150ac74c2fc45d5c7829`.
- Confirmed local UI information disclosure: unopened cells in the Mines duel and solo HTML contained `data-n` attributes with the hidden adjacent-mine count. This attribute was not displayed as text but could be inspected through the DOM.
- Fixed `src/app.js` so `data-n` appears **only for opened non-mine cells**, and it is absent for unopened cells in both the two-seat local and solo-practice modes. Implemented regression assertions in `test/game50-mines-duel-ui.test.cjs` and real Chromium/Edge browser scripts in `scripts/qa/game50_mines_duel_browser_gate.py`.
- [Source-pinned Game50 focused CI: 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46693583795). **29/29 Node focused tests PASS**, including the two new DOM metadata tests. Chromium and Edge both passed the updated gates.
- **Scope limit:** the local saved state and JavaScript memory still retain the full mine map; this is **not** a secure online human-vs-human anti-cheat implementation. Only a server-authoritative per-client redaction model could address that future network requirement. `fullAccepted=false`.
- Full repository tests, release preview publication and public-host verification are separate acceptance gates; a focused Game50 pass does not assert they have completed.

### 2026-12-01 — concealed clue metadata removed from rendered HTML
**Latest focused test SHA:** `9ac86a38ce3967cddef4150ac74c2fc45d5c7829`.

A final DOM review found that covered cells in both the local duel and timed solo views carried a `data-n` attribute containing the hidden adjacent-mine count. The visible cell was blank, but inspecting the DOM exposed a clue before reveal. The HTML now emits `data-n` only for opened safe cells; covered cells and opened mine cells do not carry it. This removes the accidental UI metadata leak. It does **not** claim protection from inspecting localStorage or bundled local game state; a local CPU prototype is not an authoritative multiplayer security boundary.

- Added Node/DOM tests for concealed cells in both duel and solo modes, plus real-browser assertions in Chromium and Edge.
- Focused Game50 workflow [46693583795](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46693583795): **3/3 SUCCESS**, **29/29 Node tests**, Chromium and Edge, 13 viewports each, zero browser JavaScript errors.
- Combined Games48–50 last passed 3/3 on SHA `15ee73f4862d52997c914d7a1555d03fc872804d`; the latest DOM-specific change is covered by the focused Game50 workflow above.
- Whole-repository `npm test` and latest standalone preview publication are still running under [46693583823](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46693583823).


## 2026-12-01 — classic vs 40-mine scoreboard UI regression
- A confirmed display bug in the common game-toolbar score label showed **10 mines** for all Mines variants, even though solo timed, untimed Jawaker-inspired practice and local two-seat CPU competition use 40 mines. Fixed the display to derive the number from the actual engine board `s.bombs` (10 classic / 40 practice / 40 duel).
- One new four-mode DOM regression was included in the source change alongside the `src/app.js` fix, avoiding partial-release intermediate commits: SHA `c23591d5a6935a0da9b02d6894a8804091aba238`.
- [Game50 focused Node + Chromium + Edge workflow 46694693603: **3/3 SUCCESS**](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46694693603); 30/30 focused Node tests PASS, including the board-count display and prior hidden-number redaction regressions.
- Whole-repository `npm test`, the standalone HTML preview publication and physical device review must be tracked on their own source-pinned runs. `fullAccepted=false` and multiplayer remains deferred.

### 2026-12-01 — scoreboard mine-count label corrected
**Latest code/test SHA:** `c23591d5a6935a0da9b02d6894a8804091aba238`.

The global scoreboard previously hard-coded the label "10 mines" for every Minesweeper mode, including the Jawaker 40-mine board. It now renders the actual configured `s.bombs` count. A DOM regression checks the classic 10-mine mode, 40-mine competitive mode, five-minute timed mode, and local two-seat mode.

- Focused Game50 workflow [46694693603](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46694693603): **3/3 SUCCESS**, **30/30 Node tests**, Chromium and Edge, 13 viewport sizes each, zero browser JS errors.
- The combined Games48–50 workflow [46694693594](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46694693594) has independent logic and Chromium green; Edge is still running.
- Full repository `npm test` and latest HTML preview publication are running separately in [46694693527](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46694693527).

### 2026-12-01 — final-three combined browser gate after scoreboard correction
- On source/test SHA `c23591d5a6935a0da9b02d6894a8804091aba238`, combined Games48–50 workflow [46694693594](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46694693594) completed **3/3 SUCCESS**: independent logic, Chromium, and Edge.
- This combined run includes the latest Game50 scoreboard-label correction and the hidden-number DOM fix, in addition to the prior Game48/49 regression/browser gates.
- Whole-repository `npm test` and tested-preview publication are still running separately in [46694693527](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46694693527); do not treat the combined 48–50 pass as whole-repository release approval.


## 2026-12-01 — final solo result panel source-pinned acceptance
- **Tested code SHA:** `bf6651a95d9ea3616f3cf9f0587c7f4f9e464f7c`; [focused Game50 workflow 46697717285](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717285) finished **3/3 SUCCESS** (independent-rules, Chromium, Microsoft Edge).
- **37/37 focused Node tests PASS; 0 failed.** Includes new solo timed score and result panel (actual `totalScore` including remaining seconds), untimed score toolbar, classic 10 vs local practice 40 mines, and local human-vs-CPU final score. Both real-browser jobs completed successfully with final-score HTML assertions.
- The preceding source `1324358d250b791b5f0ad68cf94e40574cb4d7aa` had a confirmed **real** solo result-panel defect: the generic view omitted the score slot when `s.scores` was absent. Fix `bf6651a` now supports the solo Mines score fields without altering score calculation.
- [Combined Game48–50 workflow 46697717359](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717359) on the same code SHA finished **3/3 SUCCESS** (logic, Chromium, Edge).
- The separate full `npm test`, standalone download branch publication, physical-device UX, official Jawaker-specific rule ambiguities, security and real-human multiplayer remain outside this focused signoff. `fullAccepted=false`.


## 2026-12-01 — Arabic screen-reader cell label regression
- Source SHA `866a86c2cdd85e252287be89d1a479c42c935518`: covered cells now announce only position and closed status, flags announce flagged state, opened safe squares announce actual adjacent-mine count, and revealed mines after the result announce their appearance. A single `mineCellAccessibleLabel` supplies all local Game50 modes.
- Privacy property: covered cells retain **no** `data-n` attribute and their `aria-label` contains neither the adjacent-mine count nor location (the actual board still resides in client JavaScript, so this is **not** network-level anti-cheat).
- New solo and local-duel DOM regression cases and a real browser assertion cover the accessible labels; test setup was corrected to make the first reveal from an **unflagged** square, after which 40 mines exist.
- [Focused Game50 run 46701211727: **3/3 SUCCESS**](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46701211727), **39/39 Node PASS**, Chromium and Edge complete.
- The full-repository test and latest standalone download export are separate [preview run 46701211396](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46701211396); do not imply that HTML has been refreshed until that run succeeds.
- Accessibility automation does **not** substitute for a manual screen-reader review on actual end-user devices. `fullAccepted=false`, Windows and `main` unchanged.
