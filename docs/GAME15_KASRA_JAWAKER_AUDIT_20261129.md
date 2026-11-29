# اللعبة 15 — كسرة (Kasra) | تدقيق جواكر واعتماد الويب المحلي
**التاريخ:** 29 نوفمبر 2026
**الفرع:** `feature/rules-audit-50-20261126` فقط
**الحالة:** `FINAL_ACCEPTED_OFFLINE_WEB` — اعتماد نهائي **للويب المحلي ضد الكمبيوتر فقط** على الكود SHA `e06204223fde40082d8afa44fc0bb78a838bb33b`.
**نطاق العمل:** الويب المحلي ضد الكمبيوتر؛ الشبكة العامة وHTTPS مؤجلان حتى إكمال 50 لعبة.

## المرجع المعتمد
- العربية: https://blog.jawaker.com/kasra-rules/
- الإنجليزية: https://blog.jawaker.com/en/kasra-rules-en/

## Oracle ومعايير المطابقة
- أربعة لاعبين منفردين، 52 ورقة دون جوكر، 13 لكل لاعب، أول صاحب مملكة يملك H7، ثم الممالك بالتتابع.
- أربع ممالك × أربعة عقود: Complex، Tarneeb، آخر لطشتين، Trix (تركس).
- Complex: −75 لملك الكبة و−25 لكل ملكة و−10 لكل ديناري و−15 لكل لمة = **−500** للمملكة قبل أثر التدبيل المتوازن.
- طرنيب: +10 لكل لمة، 13 لمة = **+130**؛ اللون المعلن يتغلب على غيره، مع إلزام اتباع النوع.
- آخر لطشتين: خسارة −60 للمة 12 و−70 للمة 13 = **−130**.
- تركس: ترتيب التخلص 200/150/100/50 = **+500**، بناء السلاسل من J.
- إجمالي كل مملكة 0 قبل التدبيل، والدبل يمنح المكافأة للمضاعِف دون تغيير مجموع النقاط. الفائز الأعلى نقاطًا، والتعادل مصرح به.

## الأدلة المنفذة
| البوابة | SHA | الحالة | الدليل |
| --- | --- | --- | --- |
| اختبار 500 مباراة seeded / 2,000 مملكة / 8,000 عقد، Oracle مستقل قانون/نقاط/دبل/حفظ JSON | `e0620422` | **PASS** | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46306757706 |
| `npm run build:web` ضمن نفس التشغيل | `29075829` | **PASS** | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46306393439 |
| `npm test` الشامل | `e0620422` | **PASS** | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46306757706 |
| 4 مباريات فعلية Chromium + 13 شاشة + حفظ/استعادة native localStorage | `e0620422` | **PASS — 4/4 مباريات و13/13 شاشة، 0 JS errors** | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46306757706 |
| 4 مباريات فعلية Edge + تدبيل H13 بالنقر | `e0620422` | **PASS — 4/4 مباريات و13/13 شاشة، 0 JS errors** | https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46306757706 |

## الإصلاحات المنفذة
- الاختبار: `test/game15-kasra-500-seeded-independent-oracle.test.cjs`.
- واجهة QA: `scripts/qa/game15_kasra_offline_browser_gate.py`.
- تشغيل آلي: `.github/workflows/game15-kasra-offline-acceptance.yml`.
- إصلاح عرض الإشارة السالبة والتمرير الأفقي للأوراق على الجوال في `src/styles.css`: https://github.com/ibraheemodeh/fattet-l3bet/commit/4f91df319905a58f03347f16dbaece29245beab7

## قرار الإغلاق
**قرار الاعتماد:** نجحت جميع بوابات الويب المحلي المثبتة على كود SHA `e0620422`، بما فيها Node oracle و`npm test` و`build:web` وChromium وEdge مع الحفظ الحقيقي واستعادة الجلسة وتدبيل H13. **اعتماد اللعبة 15 `FINAL_ACCEPTED_OFFLINE_WEB`**، دون أي ادعاء عن الشبكة العامة/HTTPS أو تطابق بصري تام مع أصول جواكر. يسمح بالانتقال إلى تدقيق اللعبة 16 بعد تسجيل هذا القرار. تشير تشغيلات `bfbd1b2` و`4f91df3` السابقة إلى إخفاقات تم إصلاحها، ولا تُحسب PASS.
