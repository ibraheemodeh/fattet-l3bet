# سجل تنفيذ 33 مهمة — فتّة لعبت

**المرجع:** قائمة الـ33 بنداً في تقرير المحادثة، وليس 33 لعبة من القائمة. **التاريخ:** 2026-12-01.
**فرع التطوير:** `feature/rules-audit-50-20261126` — **المصدر المختبَر الجاري:** `52697abf898ee3c427fd093df02303e385bde68f`.
**قرار النطاق:** Web محلي/HTML أولاً، لا دمج `main`، لا Windows ولا لعب شبكي في هذه المرحلة.
**قاعدة التصنيف:** `مكتمل محلياً` ≠ قبول جواكر الشامل؛ `جزئي` يعني نجاح أجزاء فقط؛ `غير مكتمل` تعني بوابة أو إثباتاً حاسماً لم ينتهِ.

الملخّص: **8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل = 33 مهمة**.

| الرقم | المهمة | الحالة | دليل أو فجوة | المرجع |
|---:|---|---|---|---|
| 1 | CI وGitHub Actions | **مكتمل محلياً** | أصلحنا تسرّب `roundLimit`، نجح فحص JSON المسبق و`npm test` الشامل: **1097/1097 PASS** على SHA `52697abf`. نجاح الإصدار المحلي لا يثبت أهلية شبكة الإنتاج | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46716590816) |
| 2 | مطابقة قوانين 50 لعبة مع جواكر | **جزئي** | 50/50 نطاق محلي؛ 0/50 مطابقة كاملة لجميع الخدمات | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 3 | تدقيق التدبيل في تركس | **جزئي** | نجح اختبار الإعلان المرئي والتدبيل في Chrome/Edge؛ لا اعتماد لكل الحالات غير المنشورة | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46710448749) |
| 4 | فروقات البلوت | **جزئي** | اختبارات محلية موجودة؛ تدقيق تفصيلي نهائي مطلوب | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 5 | قواعد الهاند | **جزئي** | فحص محرك 08 ناجح؛ خصائص الشبكة غير مختبرة | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46710448749) |
| 6 | الكونكان والبناكل | **جزئي** | قبول محلي مع استثناءات موثقة لقواعد غير منشورة | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 7 | تركس وكسرة | **جزئي** | بوابات قواعد محلية ناجحة؛ التطابق الكامل غير مثبت | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 8 | الداما والطاولة والمحبوسة | **جزئي** | ألعاب محلية موجودة؛ تحتاج مقارنة الحالات النادرة | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 9 | الدومينو والروندة | **جزئي** | بوابات محلية؛ الحالات الخاصة غير مختومة | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 10 | سعودي ديل ومونوبو ديل وبنك الحظ | **جزئي** | نطاق محلي فقط، فجوات مرجعية بحاجة إغلاق | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 11 | أونو وأونو بلس | **مكتمل محلياً** | 2/3/4 لاعبين، حفظ، Restart، مباريات كاملة على Chromium/Edge | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46712906609) |
| 12 | سوليتير وسبايدر | **جزئي** | تجربة HTML محلية؛ المراجعة الشاملة للواجهات متبقية | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 13 | الحية والسلم | **مكتمل محلياً** | قبول قواعد وتدفق محلي؛ بدون ادعاء لعب شبكي | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 14 | كاسحة الألغام | **مكتمل محلياً** | قبول وضع التدريب المحلي فقط | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 15 | إصلاح كافة فروقات الألعاب | **جزئي** | إصلاحات فعلية تتواصل؛ سجل الفجوات لم يُغلق | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 16 | اختبارات محركات 50 لعبة | **مكتمل محلياً** | ملفات اختبارات متعددة مثبتة؛ لا يعني مطابقة جواكر التامة | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 17 | مباريات كاملة | **جزئي** | سيناريوهات Chrome/Edge مثبتة لألعاب مختارة؛ لا يوجد أربع عملاء شبكة | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46714549502) |
| 18 | اختبارات HTML في المتصفحات | **جزئي** | Chromium وEdge لألعاب مختارة ناجحة، بوابة 50 لعبة الشاملة معلقة | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46716590816) |
| 19 | الحفظ والاستعادة | **جزئي** | حالات عديدة موثقة؛ نصلح انحدار JSON في Auction | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46716590816) |
| 20 | كل أحجام الشاشات | **جزئي** | 13 مقاساً في عدة ألعاب؛ أجهزة فعلية متبقية | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46714549502) |
| 21 | تصميم GUI | **جزئي** | أزرار أونو 2/3/4 وجولات باتاك 1/3/5/10؛ مراجعة بصرية عامة متبقية | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46714549502) |
| 22 | اختبار بشري نهائي | **غير مكتمل** | لم يوقع مستخدم بشري اعتماد UX شامل | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 23 | الأداء والاستقرار | **جزئي** | اختبارات تحميل محلية عبر بذور؛ أحمال واقعية لم تُحسم | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 24 | الأمان | **جزئي** | فحوص محلية موجودة؛ حماية اللعب الشبكي ضمن مرحلة لاحقة | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 25 | نسخة HTML النهائية | **مكتمل محلياً** | نسخة مستقلة متحقّق منها تضم **50 لعبة / 490614 بايت**، تصدير ناجح إلى `rules-audit-preview`؛ تثبيت SHA مطابق في `gh-pages`، لا ادّعاء مطابقة جواكر الشاملة | [تقرير الإصدار](./WEB_50_STANDALONE_HTML_RELEASE_20261201.md) |
| 26 | نشر GitHub Pages | **مكتمل محلياً** | **HTTPS GET 200 من الموقع العام**؛ فحص GitHub Actions مستقل أكد MIME `text/html` وتطابق SHA1 Git blob `75a9b047...` وحجم 490614 بايت مع `gh-pages/index.html`. لا يعني اعتماد UX أو 100% قواعد جواكر | [دليل الموقع الحي](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876) |
| 27 | سجل قبول 50 لعبة | **مكتمل محلياً** | 50/50 سجلات تحتوي روابط GitHub Actions ناجحة، تم التحقق من SHA المطابق عبر API؛ كل 50 ما زالت `fullAccepted=false` | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 28 | اعتماد Web النهائي | **غير مكتمل** | يتطلب بوابة شاملة ناجحة ومراجعة UX وتحقق نسخة التنزيل | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46716590816) |
| 29 | اللعب الشبكي | **مؤجل** | بحسب قرار المرحلة: بعد قواعد وتدقيق 50 لعبة | قرار نطاق المرحلة |
| 30 | الأمان الشبكي | **مؤجل** | يعتمد على تنفيذ الشبكة وبيئة خادم فعلية | قرار نطاق المرحلة |
| 31 | الخادم والنشر الشبكي | **مؤجل** | لا تتداخل هذه المرحلة مع نشر HTML المحلي | قرار نطاق المرحلة |
| 32 | تطبيق Windows | **مؤجل** | لا تعديل Windows قبل اكتمال اختبارات الويب | قرار نطاق المرحلة |
| 33 | الحسابات والهواتف | **مؤجل** | تؤجل لما بعد النطاق المحلي المعتمد | قرار نطاق المرحلة |

## أبواب القبول الحرجة الحالية

1. تثبيت إصلاح **JSON round-trip** في `src/engines/auction.js`: متغير `roundLimit` لا يُضاف إلى كوت/إستيميشن/مصراوي. الاختبار `test/game44-batak-configurable-rounds.test.cjs` والبوابة الجديدة يتحققان منه.
2. انتظار نتيجة **`npm test`** ذات المصدر `52697abf`. نجاح اختبار Game44 الموضعي وحده لا يسمح بنشر النسخة.
3. إذا نجحت الاختبارات، تنشر workflow النسخة **المختبرة نفسها** إلى `rules-audit-preview/Fattet-L3bet.html` ثم `gh-pages/index.html` دون دمج `main`. لا يتم إعلان رابط Pages عاملاً إلا بعد فحص تحميله فعلياً.
4. إغلاق قبول الاستخدام البشري والتحقق من عناصر واجهة كل لعبة قبل القول بأن التطابق الكامل مع جواكر محقق. يبقى **0/50 `fullAccepted=true`**.

## أدلة أساسية

- [Game44 Batak 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46714549502)
- [Game35 OONO 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46712906609)
- [Game47 OONO Plus 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46711092771)
- [Game07/08 4/4 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46710448749)
- [إصدار HTML الجديد — يتطلب نجاح البوابة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46716590816)

**التحديث عند تغيّر أي حالة:** لا ترفع بند «غير مكتمل» إلى «مكتمل» من دون Run أخضر أو اختبار UX موثق؛ لا ترفع قيمة `fullAccepted` من دون تدقيق كل شروط القبول في السجل.

## تحديث المهمة 27 — 1 ديسمبر 2026

- ثبتنا رابط تشغيل ناجح ومطابق لـ`acceptanceSourceSha` لكل واحدة من الألعاب **50/50**.
- الألعاب **01–10**: تحقق مباشر من 7 تشغيلات GitHub ناجحة وربطها بالسجل في Commit `38ca5d7339a10aa13d691a797eed24f600397512`.
- الألعاب **43–50**: تحقق مباشر من 6 تشغيلات ناجحة وربطها بالسجل في Commit `76eba1fc71511712b41471524fff03d905c89d9d`.
- الألعاب **11–42**: كانت تملك روابط قبول مصدرية بالفعل قبل هذا التدقيق.
- تأكيد مانع للمبالغة: **50/50** `offlineAccepted=true` و **0/50** `fullAccepted=true`؛ ليس اعتماد الشبكة أو المطابقة الكاملة لجواكر.
- تحديثات CI اللاحقة مستمرة بالطبع، لكن **مهمة اكتمال السجل الحالي وإسناد الأدلة انتهت**.

## تحديث إصدار الويب النهائي محلياً — 1 ديسمبر 2026

- **النتيجة النهائية:** [Run 46716590816](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46716590816) SUCCESS؛ **1097/1097** اختباراً شاملة، صفر إخفاق.
- **المصدر المختبَر:** `52697abf898ee3c427fd093df02303e385bde68f`.
- **نسخة التنزيل:** [rules-audit-preview/Fattet-L3bet.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html) بفرع `e385a6b9d33e824a1a30f08e29b238ddfa6d464e`.
- **نسخة النشر:** [gh-pages/index.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/gh-pages/index.html) بفرع `ab725f160906d7d3896274eed5f1001d4e15d369`.
- **التحقق القاطع:** كلا الملفين يحملان Git blob SHA واحداً `75a9b0471da725852c1cd40311502a20242f812a`، الحجم 490,614 بايت، بدون تبعيات JS/CSS خارجية وقت التشغيل.
- **مهمة #1:** مكتملة بالنسبة لإصلاح CI ونجاح ممر الإصدار المحلي (لا اعتماد أمني لشبكات الإنتاج).
- **مهمة #25:** مكتملة بالنسبة لنسخة HTML المستقلة المختبرة في النطاق المحلي فقط.
- **مهمة #26:** أغلقت بعد نجاح فحص HTTP الخارجي الحقيقي وتطابق Git SHA للنسخة المنشورة، عبر تشغيل مستقل موثّق.
- **مهمتا #22 و#28:** ما زالتا غير مكتملتين حتى اعتماد UX بشري ومعايير المشروع النهائية.
- **التفاصيل والدليل:** [تقرير إصدار HTML](./WEB_50_STANDALONE_HTML_RELEASE_20261201.md).

## إغلاق المهمة 26 — إثبات عمل العنوان العام

- أُضيف `scripts/qa/pages_public_smoke.cjs` و`test/pages-live-smoke.test.cjs` و`.github/workflows/pages-public-smoke.yml` لفحص الموقع الحي لا فرع GitHub فقط.
- [Run 46719817876](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876) **SUCCESS**؛ 3/3 فحوص وحدة؛ HTTPS GET على `https://ibraheemodeh.github.io/fattet-l3bet/` عاد **HTTP 200** و`text/html; charset=utf-8`.
- الهاش من المحتوى العام = SHA `75a9b0471da725852c1cd40311502a20242f812a`، مطابق بدقة للملف المعتمد بفرع `gh-pages`، الحجم **490614 بايت**.
- `pages build and deployment` [Run 46718794619](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46718794619) نجح في مرحلتي build وdeploy.
- هذه الشهادة تخص **التوافر والتطابق البايتّي فقط**، لا تقييم الواجهة بالعين أو توافق قواعد جواكر الخاصة. تبقى مهمتا 22 و28 غير مكتملتين.
