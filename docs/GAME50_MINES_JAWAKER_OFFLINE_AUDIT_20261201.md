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
