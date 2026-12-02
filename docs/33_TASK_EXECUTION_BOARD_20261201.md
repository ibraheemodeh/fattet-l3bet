# سجل تنفيذ 33 مهمة — فتّة لعبت

**المرجع:** قائمة الـ33 بنداً في تقرير المحادثة، وليس 33 لعبة من القائمة. **التاريخ:** 2026-12-01.
**فرع التطوير:** `feature/rules-audit-50-20261126` — **آخر مصدر اختُبر ونُشر ببوابات خضراء:** `5006ab8d6ed2899bc22255c5a95a246c1c1ebf41` ([Game40 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758421438)، [Web SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758421486)، [PR SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758439797)). **مرشح اختبارات الحفظ الأحدث:** `11a35166b283a387d7d572d6844ac28921f3e943` ([DOM save/resume 69/69](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46815691606)، [Web](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46815691552) قيد التأكد).
**قرار النطاق:** Web محلي/HTML أولاً، لا دمج `main`، لا Windows ولا لعب شبكي في هذه المرحلة.
**قاعدة التصنيف:** `مكتمل محلياً` ≠ قبول جواكر الشامل؛ `جزئي` يعني نجاح أجزاء فقط؛ `غير مكتمل` تعني بوابة أو إثباتاً حاسماً لم ينتهِ.

الملخّص: **8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل = 33 مهمة**.

| الرقم | المهمة | الحالة | دليل أو فجوة | المرجع |
|---:|---|---|---|---|
| 1 | CI وGitHub Actions | **مكتمل محلياً** | على مصدر `5006ab8d` اكتملت Game40 3/3 وPR وWeb release بنجاح. فحص الحفظ الشامل الجديد على `11a35166` نجح **69/69** محلياً في CI؛ يتطلب فرز بوابة PR/Preview الأحدث بصورة مستقلة. | [Game40](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758421438) · [PR](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758439797) · [Web](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758421486) · [69/69](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46815691606) |
| 2 | مطابقة قوانين 50 لعبة مع جواكر | **جزئي** | 50/50 نطاق محلي؛ 0/50 مطابقة كاملة لجميع الخدمات | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 3 | تدقيق التدبيل في تركس | **جزئي** | نجح اختبار الإعلان المرئي والتدبيل في Chrome/Edge؛ لا اعتماد لكل الحالات غير المنشورة | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46710448749) |
| 4 | فروقات البلوت | **جزئي** | اختبارات محلية موجودة؛ تدقيق تفصيلي نهائي مطلوب | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 5 | قواعد الهاند | **جزئي** | فحص محرك 08 ناجح؛ خصائص الشبكة غير مختبرة | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46710448749) |
| 6 | الكونكان والبناكل | **جزئي** | قبول محلي مع استثناءات موثقة لقواعد غير منشورة | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 7 | تركس وكسرة | **جزئي** | بوابات قواعد محلية ناجحة؛ التطابق الكامل غير مثبت | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 8 | الداما والطاولة والمحبوسة | **جزئي** | Game27 Dama 3/3 ناجح. Game39 Mahbooseh [Run 46753329089] **3/3 SUCCESS**: 500 مباراة، فحص مستقل 2,985 حالة من CI (1,099 نردين مختلفين)، وChromium/Edge مباراتان كاملتان و13 مقاس؛ تجربة محلية سابقة فحصت 3,046 حالة. بقية فروقات الطاولة والمحبوسة غير معتمدة | [Game39 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46753329089) · [Game27](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812125) |
| 9 | الدومينو والروندة | **جزئي** | الروندا أغلقت **3/3 CI** على SHA `f333ec1e`: 500 مباراة seeded، **22 اختباراً مركزاً**، 1118/1118 regression، وChromium/Edge مع 13 viewport والحفظ؛ ما زال بند الدومينو وبعض الحالات غير المنشورة غير معتمد كلياً | [Game32 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707761) |
| 10 | سعودي ديل ومونوبو ديل وبنك الحظ | **جزئي** | نطاق محلي فقط، فجوات مرجعية بحاجة إغلاق | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 11 | أونو وأونو بلس | **مكتمل محلياً** | 2/3/4 لاعبين، حفظ، Restart، مباريات كاملة على Chromium/Edge | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46712906609) |
| 12 | سوليتير وسبايدر | **جزئي** | تجربة HTML محلية؛ المراجعة الشاملة للواجهات متبقية | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 13 | الحية والسلم | **مكتمل محلياً** | قبول قواعد وتدفق محلي؛ بدون ادعاء لعب شبكي | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 14 | كاسحة الألغام | **مكتمل محلياً** | خمس مباريات من أزرار HTML حتى الفوز أو الخسارة: وضع كلاسيكي، تدريب مؤقت، وخسارة ثلاث أرواح بالتدريب العادي والمؤقت؛ سجلات الفوز والخسارة لم تتكرر بعد إعادة التحميل، والنقاط والأعلام محفوظة. **44/44 اختبارًا مستقلاً ناجحًا مع Chromium وEdge.** الاعتماد الشبكي والبشري لم يحدث. | [Game50 CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46825311338) |
| 15 | إصلاح كافة فروقات الألعاب | **جزئي** | بعد إصلاح الدامة، صُحّحت مكافآت 9a3a Rey/AS للروندا مع حالتي عدم الأكل؛ واختبار legacy كان يفترض القاعدة الخاطئة فصُحّح بدلاً من الرجوع للخطأ | [تدقيق الروندا](./GAME32_RONDA_JAWAKER_AUDIT_20261130.md) |
| 16 | اختبارات محركات 50 لعبة | **مكتمل محلياً** | ملفات اختبارات متعددة مثبتة؛ لا يعني مطابقة جواكر التامة | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 17 | مباريات كاملة | **جزئي** | سيناريوهات Chrome/Edge مثبتة لألعاب مختارة؛ لا يوجد أربع عملاء شبكة | [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46714549502) |
| 18 | اختبارات HTML في المتصفحات | **جزئي** | **50/50 لعبة، 102 صورة** على موقع Pages العام بعد آخر إصدار، [Run 46751609869] أخضر: 0 JavaScript errors و0 horizontal overflow و0 تداخل Navbar/Title؛ اختبارات Chrome/Edge المتخصصة موجودة، لكن لا يقابل ذلك اعتماد اللعب البشري لجميع الـ50 | [50-game public QA](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46751609869) |
| 19 | الحفظ والاستعادة | **جزئي** | **138/138 اختبار DOM SUCCESS** على SHA `bd32ee18`. تشمل 50 لعبة و18 إعدادًا، وحركة قانونية قبل حفظ المباراة لكل الـ18 نمطًا البديل، استئناف وتحريك جديد ثم إعادة تحميل ثانية؛ بالإضافة إلى 46 لعبة بمحرك بوت و4 ألعاب فردية بحركات واجهة حقيقية، واختبارات فساد profile/records/settings. لا تثبت هذه البوابات وحدها انقطاع الطاقة الحقيقي أو ترحيل جميع إصدارات حفظ قديمة. | [138/138 DOM](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46823092746) |
| 20 | كل أحجام الشاشات | **جزئي** | 50/50 لعبة على 1366 و390 بكسل دون overflow، واختبارات 13 عرض شاشة لـGame20 وGame21 في Chromium وEdge نجحت. إصلاح فاحص الصور خفّض انزياح شريط التنقل من **15/51 إلى 0/51** صور جوال؛ أجهزة فعلية أوسع لم تُعتمد بعد | [102 صورة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46751609869) · [Game20](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749100493) |
| 21 | تصميم GUI | **جزئي** | أصلحنا تداخل زوايا بطاقات J/Q/K على الهاتف باختبار Edge/Chromium هندسي 3/3، ومسافة تعليمات التبادل في لّيخة/بنت السبيت. تمت إعادة تصوير 102 لقطة من الموقع الحي دون عيوب عرض آلية؛ موافقة UX بشرية ما زالت لازمة | [Game20](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749100493) · [Visual 50](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46751609869) |
| 22 | اختبار بشري نهائي | **غير مكتمل** | أُنشئت قائمة استلام بصرية 50/50 لعبة مع ربط 102 لقطة شاشة بمقاسات الكمبيوتر والجوال؛ ما زالت جميع التواقيع البشرية 0/50، ولا اعتماد نهائياً من دون تجربتها | [قائمة الاعتماد البصري](./VISUAL_50_HUMAN_ACCEPTANCE_CHECKLIST_20261201.md) |
| 23 | الأداء والاستقرار | **جزئي** | اختبارات تحميل محلية عبر بذور؛ أحمال واقعية لم تُحسم | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 24 | الأمان | **جزئي** | أغلقنا ثغرة `tar@7.5.24` من نوع High في dev بإصدار `tar@8.0.4` ومطابقة القفل، ثم نجح audit في PR: **0 Critical، 0 High، 6 Moderate** لكل التبعيات؛ الإنتاج 0/0/0. يرفض Web release فحص High قبل النشر. حماية main لم تُفعّل وما زال ترخيص Windows مؤجلًا | [PR audit](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46754093854) · [Security patch](https://github.com/ibraheemodeh/fattet-l3bet/commit/84e639f9a2f0777e7aa74807fb510b05f341fedd) |
| 25 | نسخة HTML النهائية | **مكتمل محلياً** | آخر إصدار Web كامل مثبت للمصدر `5006ab8d` بوابة **SUCCESS** دون دمج main؛ تغييرات المصدر منذ `65319960` كانت اختبارات/اعتماد وأمن وCI دون تعديل محركات/واجهة التنفيذ، لذا بقي Git blob لملف HTML **`1b6d9438e2931d1b79012d5aa0b90e875e9b54fc`** مطابقاً بين Preview وPages. إصدار الاختبار الأحدث `11a35166` ينتظر حكم بوابته. | [إصدار 5006](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758421486) |
| 26 | نشر GitHub Pages | **مكتمل محلياً** | بوابة النشر على مصدر `5006ab8d` SUCCESS ومحتوى `gh-pages/index.html` متطابق Git blob مع `rules-audit-preview/Fattet-L3bet.html`. [102 صورة QA](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46751609869) سابقة نجحت؛ لا يُفترض قبول UX بشري. | [Release](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758421486) |
| 27 | سجل قبول 50 لعبة | **مكتمل محلياً** | 50/50 سجلات تحتوي روابط GitHub Actions ناجحة، تم التحقق من SHA المطابق عبر API؛ كل 50 ما زالت `fullAccepted=false` | [سجل الألعاب](./jawaker-50-acceptance-machine-register.json) |
| 28 | اعتماد Web النهائي | **غير مكتمل** | إصدار الروندا الجديد نجح 1118/1118 ونُشر، وتحقق HTTP وSHA من الموقع الحي؛ لا اعتماد نهائياً قبل مراجعة UX بشرية وإغلاق فروقات قواعد جواكر غير المنشورة ومتطلبات الإنتاج | [آخر إصدار](./WEB_50_STANDALONE_HTML_RELEASE_20261201.md) |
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

## متابعة تقدم 50 واجهة — 1 ديسمبر 2026

- [CI فحص الموقع الحي](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876): 3/3 اختبارات وحدة، HTTPS 200، حجم 490614 وSHA متطابق.
- [CI فحص 50 لعبة بصرياً](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46720321250): **SUCCESS**؛ 50/50 واجهة محمّلة، **102 لقطة شاشة** لمكتبة الألعاب والخمسين لعبة على سطح المكتب/الهاتف، **0 JavaScript errors**، **0 document horizontal overflow**.
- الصور المتاحة في Artifact `public-50-games-desktop-mobile-visual-qa` ضمن التشغيل أعلاه، وبداخلها `summary.json`. الفحص البصري الآلي لا يحل محل مراجعة المستخدم للقطات.
- [Game27 Dama CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46720954120): تطابق الحركة الأمامية وفق جواكر، 500 مباراة seeded oracle و4 Golden regressions اجتازت؛ Edge مع مباراتين كاملتين PASS؛ بقية فحوص SHA الجديد ما زالت قيد العمل حين كُتب هذا السطر.

## إغلاق بوابة الدامة المصححة — 1 ديسمبر 2026

- [Game27 3/3 CI SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812125)، مصدر `72f55a32`.
- `npm test`: **1108/1108 PASS**؛ 500 seeded matches، 13 focused tests، مباراتان كاملتان لكل Chrome/Edge مع 13 viewport واستعادة الحفظ.
- نجاح اللعب المحلي للدامة لا يرفع مهمة **#8** فوق «جزئي» لأن الطاولة والمحبوسة وفروقات دامة غير المنشورة لم تُحسم. ولا يرفع **#22** أو **#28** إلى مكتمل بسبب شرط اعتماد UX البشري.
- شهادة إصدار HTML العام الجديد منفصلة عن شهادة Game27، وتُراجع في Run 46722812211.

## شهادة إعادة نشر وتحقق HTTPS — 1 ديسمبر 2026

- **آخر إصدار 50 لعبة:** `72f55a32fb8eec6ba692ea42bbd56f3bce668bb6`، [CI 46722812211](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812211) **SUCCESS: 1108/1108** اختبارات.
- **فرع النسخة المختبرة:** `rules-audit-preview` عند commit `dc987b85eb71ed5d115f8d8c7e3a3723a2fe5b9b`.
- **فرع GitHub Pages:** `gh-pages` عند commit `c3f7c6d943429c6d5436f1862cb733432787809e`.
- **Git blob المطابق حرفياً في الملفين:** `facfa65edea49a6a1151a93022368a842b7b6446`، الحجم **490971** بايت.
- **إعادة فحص الموقع الخارجي:** [Run 46719817876 attempt 2](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876)، job `142920549119`، HTTP **200** و SHA **facfa65e** مطابق بعد النشر؛ لا نستنتج اعتماد UX من نجاح HTTP.
- **Game27 Dama:** [3/3 CI 46722812125](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812125)، تمت مراجعة 500 مباراة seed، 13 golden cases وتصحيح نهاية الشيخين.
- **غير المغلق من قائمة الـ33:** الاختبار البشري #22 والاعتماد النهائي #28، وبنود الفروقات القانونية الجزئية، والخمسة المؤجلة بقرار المستخدم.

## دفعة تصحيح الروندا 32 — 1 ديسمبر 2026

- مراجعة المصدر الرسمي [Jawaker Ronda](https://blog.jawaker.com/ronda-rules/) أكدت مكافأة **9a3a Rey** عندما يأكل الموزّع بورقة 12، ومكافأة المنافس **9a3a AS** عندما يأكل الموزّع بورقة 1 أو يفشل في الأكل بأي ورقة.
- صُحّح `src/engines/ronda.js` وست حالات ذهبية جديدة `test/game32-ronda-final-throw-bonus.test.cjs`.
- صُحّح الاختبار القديم `test/jawaker-rule-checkpoints.test.cjs` الذي كان يعتبر الرمي دون أكل مكافأة للموزّع؛ إصلاح الاختبار لم يغيّر القاعدة القانونية.
- صار هناك شريط مستقل لنتيجة كل لاعب في `src/views/expanded.js` و`src/styles.css` وفحص 13 viewport عبر Chromium وEdge. صور HTML الفعلية مثبتة في Artifacts.
- [آخر بوابة Ronda 46728707761](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707761)؛ فحوص القواعد المركزة ناجحة؛ `npm test` ونتيجة الإصدار النهائي تُتحقق منفصلة في [Preview 46728707615](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707615).
- إجمالي تصنيف 33 مهمة **لا يتغير** حتى تنتهي بوابات القبول؛ لا يرتفع `fullAccepted` لأي لعبة تلقائياً.

## تأكيد نشر الروندا المصححة — 1 ديسمبر 2026

- [CI إصدار الويب 46728707615](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707615): **SUCCESS — 1118/1118**؛ source SHA `f333ec1ef2b6c1471deeab7cce34ad442c200071`.
- `rules-audit-preview/Fattet-L3bet.html` و`gh-pages/index.html`: Git blob SHA **`82867de08dbb9d769f463cddc4e71584a200acb5`**، الحجم **491992** بايت.
- [Pages deployment 46730405752](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46730405752): SUCCESS.
- [Public HTTPS smoke 46719817876 attempt 3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876): **SUCCESS**، HTTP 200، البصمة مطابقة لمحتوى الموقع العام فعلياً.
- [Ronda 3-job focused CI 46728707761](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707761): 500 seeded + Chrome/Edge كاملة؛ اختبارات `npm test` داخل بوابة الروندا نفسها ما زالت قيد إغلاق الحالة عند كتابة هذه الملاحظة.
- التصنيفات ثابتة **8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل**. اختبار الإنسان وتطابق جواكر الكامل غير مثبتين.

## قفل فحص الروندا والمراجعة البصرية العامة — 1 ديسمبر 2026

- Game32: [3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707761) على مصدر `f333ec1ef2b6c1471deeab7cce34ad442c200071`: **500 مباراة كاملة، 22 اختباراً مركزاً، 1118/1118 اختباراً شاملاً**، Chromium وEdge ناجحان.
- بعد نشر `gh-pages` الجديد، أعيدت [بوابة 50 لعبة/102 صور](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46720321250) بنجاح على **الموقع الحي**، وتحقق اختبارها من Git blob `82867de08dbb9d769f463cddc4e71584a200acb5`. النتيجة: **50/50 واجهات ظاهرة، 102 صور، 0 JS errors، 0 document overflow**.
- السجل الآلي للعبة 32 صار يحيل إلى source SHA وحادثة CI الأخيرة بدلاً من السجل التاريخي القديم؛ **0/50** من `fullAccepted`، و**50/50** من `offlineAccepted`.
- بنود UX/القواعد الجزئية **ليست جاهزة للرفع إلى مكتملة** قبل الاستلام اليدوي للمستخدم وإغلاق باقي الألعاب.


## دفعة استمرار البلوت وCI — 1 ديسمبر 2026

- **#4 قواعد البلوت (جزئي):** إصلاح تضارب فائز `قهوة + كبوت` في `src/engines/baloot.js`: فائز الكبوت الذي أحرز اللمات الثماني يجب أن يفوز بالمباراة عند القهوة. أضيفت اختبارات صن/حكم/تيتو `test/jawaker-baloot-coffee-sweep-winner.test.cjs` مع تحديث oracle المستقل `test/game19-baloot-500-seeded-independent-oracle.test.cjs`؛ commit `d85826a1`.
- **#16 و#17 (تقدم جزئي):** تجربة [Game19 على `bbad55d7`](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46740988453) وثّقت اجتياز **500 مباراة بلوت كاملة** والاختبارين البصريين Chromium/Edge؛ كانت مرحلة `npm test` العامة قيد التشغيل ثم أُلغي التشغيل القديم بسبب مراجعات أحدث. لا يُعد ذلك نجاحاً للبوابة النهائية على آخر SHA.
- **#1 (CI، مكتمل في نطاق مصدر HTML السابق، مراجعة إصدار جديد جارية):** أصبحت بوابة البلوت تعيد التشغيل عند تغيير `baloot.js` أو اختباراته، وتحظر تشغيلات متزامنة قديمة باستخدام `concurrency`. وأُزيل التكرار الثالث لاختبارات الألعاب الخمسين داخل Game19 مع بقائها إلزامية في بوابة PR وبوابة Web preview. Commit `e2716bd8`.
- **#1/#25/#26 (بوابة الإصدار الجديدة):** فحص `git ls-remote` يرفض نشر HTML إذا تغير أي ملف تنفيذي أو CI خارج `docs/**` بين المصدر المختبر و`HEAD`، قبل تصدير النسخة وقبل الدفع إلى `gh-pages`. يسمح فقط بتحديثات التوثيق غير المؤثرة، ويمنع خطأ الرفض الكاذب بعد تحديث اللوحة. Commits `6fe95800` و`8fc68804`. لا تعلن نجاح النشر حتى تنتهي [بوابة HTML على آخر مصدر مؤثر](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46742076827).
- **#1 (تشغيلات الشطرنج):** بوابتا الشطرنج الثقيلتان تتحفزان فقط عند تغيير المصادر والاختبارات والتبعيات المؤثرة في Game36، بدل كل تعديل عام؛ يبقى `npm test` شاملاً في بوابات الإصدار. Commits `528579bb` و`718e3c59`.
- **#24 أمان**: `main` غير محمي (`protected=false`) وGitHub Rulesets فارغة (`[]`) حسب فحص API. جرى توثيق ذلك في [Issue #30](https://github.com/ibraheemodeh/fattet-l3bet/issues/30)؛ يجب تفعيل Branch Protection/Ruleset قبل الدمج. لم يجر أي دمج إلى `main`.
- **التصنيف ثابت** **8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل** و**0/50 `fullAccepted=true`**. اعتماد الإنسان للبند #22 والتطابق الشامل للبند #28 غير متحققين.



## متابعة الكونكان Game29 — 2 ديسمبر 2026

- **#6/#15 (قواعد الكونكان):** بعد إعلان تجميع الكونكان في الجولة الخامسة يجب منع `opening()` العادي قبل تجهيز تجميع الـ14 ورقة القانوني. عولج السبب في `src/engines/rummy.js` عبر `committedConcanOpening()` لفحص **10 + 4** أو **11 + 3** فقط، والبحث عن مجموعتين دون تكرار بطاقة. Commit [`161583aa`](https://github.com/ibraheemodeh/fattet-l3bet/commit/161583aa684e0c9c0314833aea6028d3a1b6ef8e).
- **#16/#17 (اختبارات رجوعية):** أضيفت حالات `test/jawaker-concan-declared-bot-completion.test.cjs` لمنع الإعلان ثم تنزيل خاطئ، ولإنهاء كونكان طبيعي **10 + 4** و**11 + 3 مع جوكرين** دون إفساد نتيجة الجولة. Commit [`f10f76fa`](https://github.com/ibraheemodeh/fattet-l3bet/commit/f10f76fa8797aa6eb95adb2811959ed84b258fc8).
- **#1 (CI):** `.github/workflows/game29-concan-offline-acceptance.yml` صار يتشغل آلياً على تعديل محرك الكونكان/اختباراته، مع إلغاء التشغيلات القديمة. يبقى فحص `npm test` الشامل في بوابتي الويب وPR، لتجنب تكرار الحمل داخل بوابة Game29. Commit [`323ad610`](https://github.com/ibraheemodeh/fattet-l3bet/commit/323ad610c0d44fc19d899980ea6f0c6ea90a6243).
- **نتيجة تأكدت مباشرة:** في [Game29 Run 46744647362](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46744647362) اكتملت `independent-rules-and-regressions` بنجاح (500 مباراة/5 جولات × أوضاع)، واكتملت `chromium-full-ui` بنجاح. فحص `edge-full-ui` ظل جارياً عند كتابة التقرير. [بوابة HTML](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46744647270) و[بوابة PR](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46744664505) لم تصدرا حكم نجاح نهائياً بعد.
- **النطاق والحالة:** 0/50 مطابقة جواكر كاملة، وتصنيف المهام **8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل**. يبقى `main` دون دمج، مع فصل اعتماد الويب المحلي عن الاعتماد الرسمي الكامل.


## نتيجة بوابة Game29 وتحسين واجهته وحماية CI — 2 ديسمبر 2026

- **#6/#15/#16/#17:** [Game29 Concan 46744647362](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46744647362) أصبحت **SUCCESS 3/3** على `323ad610`: فحص محرك 500 مباراة كاملة/خمس جولات + Chromium وEdge. هذا **قبول تقني محلي** لتلك السيناريوهات وليس تطابقًا نهائيًا شاملًا مع جواكر.
- **#21 (GUI):** أضيف تنبيه `role="status"` مرئي بعد إعلان تجميع الكونكان في الجولة الخامسة، يوضح الشرط **10+4 أو 11+3** ثم يختفي عند تثبيت الافتتاح. التعديلات `src/views/expanded.js` و`src/styles.css` على `8a666526` و`6af250ee`، واختبار DOM حقيقي `test/jawaker-concan-declared-bot-completion.test.cjs` عند `49f7c602`. اختبارات هذه الدفعة ما زالت تحتاج حكم CI مستقل.
- **#1 (خلل في ترتيب إلغاء CI):** اكتُشف أن المجموعة `rules-audit-preview-publication` الواحدة سمحت لتشغيل أقدم يبدأ متأخرًا ويلغي تشغيل SHA أحدث، ومن ذلك [46745283066](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46745283066) لـ`49f7c602`. أصلحنا `concurrency` لتكون حسب `ref+sha` بدل مشاركة جميع الـSHA في مجموعة إلغاء واحدة، وأضفنا `freshness` قبل الاختبارات الثقيلة لتجاوز المصادر القديمة غير المطابقة. ما تزال فحوص SHA والنشر اللاحق تمنع دفع مصدر تنفيذي تجاوزه فرع التطوير. التعديل [`5c878e4d`](https://github.com/ibraheemodeh/fattet-l3bet/commit/5c878e4dfb94c1c6c8635bfd601aed8ab76cd4fa).
- **#21/#6 — إغلاق الاختبارات المركّزة الجديدة:** [Game29 بعد تعديل واجهة الإعلان 46745283196](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46745283196) **3/3 SUCCESS** (قواعد/500 مباراة، Chromium، Edge)، ويشمل اختبار DOM لإظهار/إخفاء تلميح تجميع 14 ورقة. هذا إثبات قبول **محلي آلي**، لا يستبدل استلام المستخدم البصري أو كل حالات جواكر.
- **آخر فحص للإصدار:** [بوابة Web على `5c878e4d`](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46745537110) بدأت ولم تحصل على نجاح نهائي عند تدوين هذه السطور. لا يُعلن نشر النسخة الأخيرة حتى نجاحها والتحقق من بصمة Pages.
- **بوابات الاعتماد الثابتة:** `8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل`، `0/50 fullAccepted`، دون دمج `main` أو تفعيل Windows.


## متابعة 2 ديسمبر 2026 — مراجعة الصور وإصلاح التباعد وممر CI

- **#1/#16:** بوابة PR على SHA `5c878e4dfb94c1c6c8635bfd601aed8ab76cd4fa` [Run 46745554980](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46745554980) **SUCCESS**؛ سجل npm test يثبت **1131/1131 PASS، صفر إخفاق** مع نجاح تدقيق التبعيات. لا يثبت ذلك نجاح نشر المصدر نفسه.
- **#25/#26:** بوابة إصدار الويب على المصدر `5c878e4d` [Run 46745537110](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46745537110) انتهت **FAILURE في خطوة stale-source verification** لأن كود الواجهة تغيّر بعدها. الاختبارات العامة لنفس المصدر نجحت في PR؛ لا يجوز وصف ذلك بفشل قواعد الألعاب أو بنشر آخر HTML. المصدر المنشور التاريخي المثبت هو `8fc688045f...`، وملفا `rules-audit-preview/Fattet-L3bet.html` و`gh-pages/index.html` مطابقان SHA `4b5a74b6e0d7e20cbff4602d4a9cc00c138e9fb2`.
- **#18/#20/#21:** نزّلنا أرشيف [102 لقطة Mobile/Desktop](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46720321250) وفحصنا واجهات الـ50 لعبة. سجّلنا فجوات عرض حقيقية/محتملة في [Issue #28](https://github.com/ibraheemodeh/fattet-l3bet/issues/28): تعليمات تبادل ورق اللّيخة ملاصقة للطاولة، ازدحام زخرفة J/Q/K في البطاقات الصغيرة، واحتمال حجب عنوان كاسحة الألغام بشريط التصفح (يتطلب إعادة إنتاج).
- **#21 (إصلاح GUI محدد):** Commit [`b1f6a978`](https://github.com/ibraheemodeh/fattet-l3bet/commit/b1f6a9785d44da4483490829637f1e0d71e45cd1) أضاف `penalty-exchange-hint` بفاصل 18px وحساب Browser لقياس الفجوة **≥12px في 13 viewport** داخل `game20_leekha_offline_browser_gate.py` و`game21_bent_sabeet_offline_browser_gate.py`. لم تمس قواعد نقاط اللعب.
- **#1 (اختبار متخصص):** Commit [`15370d88`](https://github.com/ibraheemodeh/fattet-l3bet/commit/15370d886e6cf1dd762a93f785265a1330917331) فعّل تشغيل Game20 وGame21 آلياً عند تغيير محركاتهما/فحوصهما دون تكرار `npm test` العام. التشغيلات الجديدة: [Leekha 46747831846](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46747831846)، [Bent 46747831691](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46747831691)، [Web Preview 46747832099](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46747832099). **لم يكن النجاح النهائي قد ثبت عند كتابة هذه الفقرة.**
- **الاعتماد:** تظل `8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل`، و`0/50 fullAccepted`. `main` وWindows بلا تعديل، والقبول البشري الشامل لم يكتمل.


## متابعة 2 ديسمبر 2026 — فحوص Mobile الدقيقة للّيخة وبنت السبيت

- **#20/#21 (13 مقاس):** جرى بناء فحص DOM فعلي لموضع تعليمات تبادل الأوراق؛ [Leekha Run 46747831846](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46747831846) **3/3 SUCCESS** على SHA `15370d88`: قواعد/500 مباراة، Chromium، Edge، وقياس الفجوة ≥12px على المقاسات المطلوبة.
- **Bint/Bent Game21:** [Run 46747831691](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46747831691) أصبح **SUCCESS 3/3** على SHA `15370d88`، شاملاً 500 مباراة وقواعد النقاط وChromium وEdge مع قياس فصل تلميح التبادل في 13 viewport. لا يرفع وضع لعبة 21 إلى fullAccepted لأن اعتماد جواكر الكامل وUX البشري مفتوحان.
- **#21 (J/Q/K mobile visual overlap):** أرشيف الصور العام المثبت أظهر تداخل الزخرفة الملكية مع رتب الزوايا في 20 و29. عالجت [`1aa9192f`](https://github.com/ibraheemodeh/fattet-l3bet/commit/1aa9192f4cf867e8c3964471adf1872a5613f3fa) الوسط والزوايا في البطاقات الصغيرة، وأضفت Browser geometry regression.
- **اكتشاف خلل بالاختبار الحقيقي:** سجل [Game20 run 46748694092](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46748694092) سجّل فشل Edge عند **320px** مع `bottomOverlap=true`، `topOverlap=false`، من تكرار حرف Q المقلوب أسفل البطاقة، في حين اجتاز oracle القواعد. **الخلل بصري حقيقي لا خطأ في تسجيل النقاط.**
- **#21 إصلاح ثانٍ:** [`65319960`](https://github.com/ibraheemodeh/fattet-l3bet/commit/65319960cc7ce81ca7e49d73a5f14c474dde75e5) يخفي تكرار الرتبة السفلى للبطاقات الملكية الصغيرة بعرض شاشة ≤650px، ويحافظ على الرتبة والرمز أعلى البطاقة والرتبة الواضحة وسطها. اختبار المتصفح يؤكد عدم التداخل عند 320/390/1366 وغياب التكرار السفلي على الهاتف. [Run 46749100493](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749100493) بدأ ولم يثبت نجاحه النهائي بعد.
- **#1/#25 فحص الإصدار النهائي:** [Web Preview 46749100541](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749100541) اجتاز freshness في بدء تشغيل آخر نسخة كود `65319960`، لكنه لم يثبت `npm test` أو النشر أو تطابق GitHub Pages عند كتابة التقرير. يُحظر وصف الإصدار الجديد منشورًا حتى النجاح والبصمة.
- **التصنيف الرسمي لم يتغير:** **8 مكتمل محليًا / 18 جزئي / 2 غير مكتمل / 5 مؤجل**، `0/50 fullAccepted`، ولا دمج إلى `main`.


## إغلاق فحص Mobile J/Q/K — 2 ديسمبر 2026

- **#21/#20 (قبول آلي للعرض):** [Run 46749100493](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749100493) على SHA `65319960cc7ce81ca7e49d73a5f14c474dde75e5` نجح **3/3**: `independent-rules-and-regressions` (500 مباراة لّيخة)، `chromium-full-ui`، `edge-full-ui`، بما فيها اختبار geometry الذي فشل قبل الإصلاح عند 320px.
- **Game21/Bent 3/3:** [Run 46747831691](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46747831691) نجح على `15370d88` (500 مباراة، Chromium وEdge، 13 عرض شاشة للابتعاد عن حافة طاولة اللعب).
- **أرشيف صورة تحقق:** [Game20 artifacts](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749100493) يتضمن Screenshot Chromium/Edge بعد الإصلاح، لكن الصورة المُلتقطة ضمن الاختبار هي Desktop فقط؛ لا يُستنتج منها قبول Mobile بصري بشري حتى إعادة فحص الأرشيف العام.
- **الاعتماد العام:** إغلاق هذا الخلل الآلي لا يغلق #21 أو #22 أو #28 نهائياً؛ تبقى حالة الـ33 `8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل` و`0/50 fullAccepted`.
- **إصدار الويب SHA الأحدث:** [Run 46749100541](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749100541) قيد التنفيذ، ولم يثبت بعد أن `gh-pages` يحتوي نسخة `65319960`. لا تدمج `main`.


## دفعة 2 ديسمبر 2026 — إصدار HTML مُثبت وإغلاق خلل التقاط الصور

- **#1/#16/#25/#26 (بوابة الإصدار البرمجي):** مصدر `65319960cc7ce81ca7e49d73a5f14c474dde75e5` أنهى [PR run 46749118826](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749118826) **SUCCESS** بنتيجة `npm test 1131/1131 PASS, fail=0, cancelled=0, skipped=0` وتدقيق audit ناجح؛ Windows skipped. ثم [Web release run 46749100541](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46749100541) **SUCCESS**، مع ملف HTML واحد. README فرع `rules-audit-preview` يربط صراحة المصدر السابق بتشغيل النشر نفسه.
- **#25/#26 (مطابقة النشر):** `rules-audit-preview/Fattet-L3bet.html` و`gh-pages/index.html` متطابقان ببصمة Git blob SHA `1b6d9438e2931d1b79012d5aa0b90e875e9b54fc` (محتوى 468,459 محرف كما أرجعه موصل GitHub). نسخة Pages المُنتجة من المصدر `65319960` **مختبرة ومنشورة**.
- **#18/#20/#21 (مشكلة QA البصري لا Mines):** قرأنا الصور القديمة الأصلية: 15 من 51 صور جوال ظهر فيها شريط التنقل متأخرًا عن أعلى الصفحة (Mines Y=87px وConcan Y=57px). أصلحنا أداة التصوير `scripts/qa/all_50_public_ui_visual_gate.py` لإعادة `scrollY=0` قبل كل لقطة وتوثيق `navTop` والتحقق من عدم تداخل عنوان اللعبة. Commit [`cbf917ce`](https://github.com/ibraheemodeh/fattet-l3bet/commit/cbf917ce2b2e3c49c789ef6c2b44011f311e7efb) **QA-only** لا يغير HTML التنفيذي.
- **التحقق المستقل النهائي لفحص الصور:** [Public 50 run 46751609869](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46751609869) **SUCCESS**؛ نزلنا artifact ID `15542956042` وقرأنا `summary.json` وراجعنا صور Mines/Concan/Leekha. **50/50 ألعاب ظاهرة، 102/102 PNG، 100 ملاحظة مقاسات، `issues=[]`، صفر أخطاء JavaScript، صفر horizontal overflow، صفر scrollY شاذ أو nav/title overlap**. مقارنة تحليل البكسل: صور الجوال الجديدة **0/51** بشريط تنقل مزاح بعد أن كانت **15/51**؛ وعنوان Mines صار واضحًا في الصورة الجديدة. هذا يُغلق عيب **تسجيل صور الاختبار**، ولا يثبت وحده الاختبار البشري.
- **بوابة القبول العامة:** يبقى `0/50 fullAccepted`، والعدّ المتشدد للمهام `8 مكتمل محليًا / 18 جزئي / 2 غير مكتمل / 5 مؤجل` دون رفعه تلقائيًا. `main` لم يُدمج وBranch Protection غير مفعلة. ما زالت مقارنة جواكر حالة بحالة، المراجعة البشرية، ثم دمج PR بعد الحماية مفتوحة.


## تدقيق محبوسة Game39 — 2 ديسمبر 2026

- المصدر المرجعي الرسمي: https://blog.jawaker.com/mahboseh-rules/، وتوضيح أولوية النرد الأكبر https://blog.jawaker.com/tawla-fix/ .
- **الفحص المباشر المستقل قبل الدمج:** مقارنة `Backgammon.legal()` بحساب مستقل لا يستعمل `Backgammon.raw()` أو `sequences()` على **3,046 حالة لعب قابلة للوصول** و24 بذرة ثابتة، منها **1,111 حالة بنردين مختلفين**: **0 اختلافات**. اختبار مُخصص يثبت 15 حالة اختيار النرد الأعلى عندما لا يمكن استعمال الاثنين، وحالة يجب فيها استعمال النرد الأصغر أولاً للتمكن من استعمال النردين.
- **الاختبار المُضاف:** `test/game39-mahbooseh-dice-priority-independent.test.cjs` مرتبط بـ`.github/workflows/game39-mahbooseh-offline-acceptance.yml`. Commit [`2d61d69f`](https://github.com/ibraheemodeh/fattet-l3bet/commit/2d61d69f588cada0fa0ecaa35d9cef1cc046fc13).
- **CI المصدر الجديد:** [Game39 run 46753329089](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46753329089)، [Web run 46753329074](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46753329074)؛ نتائجهم ليست نهائية عند تحرير هذه الفقرة. محرك اللعبة **لم يُعدّل** في هذه الدفعة، و`main` بقي كما هو.
- **الحالة:** #8 يبقى جزئيًا؛ لا يُعتبر نرد المحبوسة وحده قبولًا كاملًا لقواعد لعبة 39. قائمة الـ33 لم تتغير أعدادها: **8 / 18 / 2 / 5**، `0/50 fullAccepted`.


## استجابة لثغرة npm tar الجديدة — 2 ديسمبر 2026

- **كشف حقيقي لا تخمين:** [PR 46753343888](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46753343888) كشف `tar@7.5.24` بمستوى `High:1` بين `devDependencies`، لكن نتيجة `npm audit --omit=dev` كانت `High:0 / Critical:0`. الجذران `app-builder-lib@26.18.0` و`node-gyp@12.4.0`. الثغرات المعلنة في ديسمبر 2026 تتطلب `tar>=8.0.0`، و8.0.4 الإصدار الأمني الحالي. شواهد: https://github.com/isaacs/node-tar/security/advisories/GHSA-mpg7-vg3p-wc3m و https://www.npmjs.com/package/tar .
- **تجربة ترقية معزولة:** أنشأنا فرع صيانة مؤقتًا `security-tar8-lockfile-regen-20261202` لا يلمس `main`، وشغّلنا `npm pkg set overrides.tar=8.0.4` ثم `npm install --package-lock-only` و`npm ci --ignore-scripts` و`npm audit --audit-level=high` و`npm run build:web`. [Run 46753758877](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46753758877) **SUCCESS**.
- **تطبيق الملف المقفل المعتمد من CI:** [Run 46753934593](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46753934593) **SUCCESS** ودفع الملفات المولّدة إلى فرع التطوير حصريًا في commit [`84e639f9`](https://github.com/ibraheemodeh/fattet-l3bet/commit/84e639f9a2f0777e7aa74807fb510b05f341fedd). تحقق GitHub API أن `overrides.tar=8.0.4` و`package-lock.json/packages/node_modules/tar.version=8.0.4` مع SHA-512 integrity من سجل npm المولّد آليًا، دون تغيير `dependencies.chess.js` أو بناء Windows.
- **حماية إصدار الويب:** [`884732fc`](https://github.com/ibraheemodeh/fattet-l3bet/commit/884732fcb47058e7f8e161a5bb7f736f02d14a7b) يضيف خطوة `npm audit --audit-level=high` مباشرة بعد `npm ci` في سير نشر HTML، دون تجاوز تبعيات التطوير. [Web Run 46754084830](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46754084830)، [PR Run 46754093854](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46754093854) لم يصدر حكمهما النهائي عند توثيق هذه الفقرة.
- **حد القبول:** رفض أي دمج قبل نجاح PR والنشر وتفعيل حماية `main`. إصدار Windows مؤجل؛ تغيير نسخة tar transitive قد يستدعي اختبار توافق Windows مستقبلاً، ولا يجوز إعلان ذلك متحققًا الآن. كما تبقى `0/50 fullAccepted` وعداد 33 نقطة `8 / 18 / 2 / 5`.


## تأكيد Game39 والـHigh Audit — 2 ديسمبر 2026

- **Game39 فحص مركّز نهائي:** [Run 46753329089](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46753329089) **3/3 SUCCESS** (independent-rules وChromium وEdge). سجل Node لمصدر `2d61d69` وثّق **2,985 حالة مقارنة مستقلة** و**1,099 حالة نردين مختلفين** و111 اختبار استعادة، بصفر فروقات. فحص V8 مباشر مختلف بيئياً قارن **3,046 حالة** و**1,111 حالة مختلطة** أيضًا بصفر فروقات. **عنوان الاختبار البرمجي يقول >3000 رغم أن شرطه الفعلي ≥2500 والسجل في Node هو 2985؛ يجب تصحيح وصف العنوان في التعديل البرمجي القادم دون تحويله إلى ادعاء أداء زائف.**
- **ثغرة Dev مرتفعة أُغلقت:** [PR audit 46754093854](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46754093854) **SUCCESS**؛ كامل الحزم `Critical=0,High=0,Moderate=6`، الإنتاج فقط `0/0/0`. هذه نتيجة على lockfile `tar@8.0.4`. لا تعني صفر مخاطر أو مراجعة Windows.
- **النشر المقفل:** إصدار Web بالمراجعة الأمنية الجديدة [46754084830](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46754084830) نجح في freshness و`npm audit --audit-level=high` ويجري `npm test` عند كتابة السطر؛ لا تعلن نشر المصدر `884732fc` قبل نجاح البوابة والتحقق من بصمة Pages/Preview.
- **لا تغيير لتقسيم المهام:** 8 مكتمل محليًا / 18 جزئي / 2 غير مكتمل / 5 مؤجل، و0/50 fullAccepted.


## متابعة Game39 — مسك الحجر والمقارنة مع المرجع الرسمي (2 ديسمبر 2026)

- **مصدر القاعدة:** [Jawaker Mahbooseh Rules EN — Special Rules](https://blog.jawaker.com/en/mahboseh-rules-en/) يحدد الفوز الفوري عند حبس **آخر حجر ما زال على خانة بداية الخصم**، وليس مجرد حبس أي حجر منفرد على لوحة اللعب؛ و[تعديل أولوية النرد](https://blog.jawaker.com/tawla-fix/) يلزم النرد الأكبر عند تعذر استعمال النردين.
- **إغلاق الدفعة السابقة:** المصدر `765ab74743bef45376797ffc78260a706458d58a` نجح في [Game39 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46755236223)، [PR](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46755257473) و[Web preview/publish](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46755236227). أضاف 15 حالة إلزامية للنرد الأكبر للاعب الثاني وصحح عنوان عينة الاستقلال من «أكثر من 3000» إلى شرط الاختبار الحقيقي `>=2500`. على المصدر الأسبق قارن CI مستقل 2,985 حالة دون اختلاف؛ لا يجوز الادعاء بوجود أكثر من 3000 حالة في CI نفسه.
- **اختبارات مسك الحجر الجديدة:** Commit [`bd7dd5b6`](https://github.com/ibraheemodeh/fattet-l3bet/commit/bd7dd5b65397aa9291509ae13f9d8f4a469ea682) أضاف اختبارًا متناظرًا للمقعدين: الحبس على **خانة بداية الخصم** يؤدي للفوز الفوري مع حفظ واستعادة الحالة؛ الحبس على **غير خانة البداية** لا يؤدي إلى فوز زائف. الاختبارات تؤكد حفظ مجموع الأحجار وتطابق النتيجة بعد JSON round-trip. **لا تُعتبر هذه الدفعة ناجحة حتى تثبت بوابة GitHub الخضراء على SHA نفسه**: [Game39](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46756853740)، [PR](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46756866704)، [Web](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46756853661).
- **الاعتماد:** تبقى المهمة #8 جزئية. `0/50 fullAccepted` ومجموع المهام `8/18/2/5`. لا دمج `main` ولا تبديل حالة الاعتماد دون دليل جديد.

## فجوة Game40 طاولة 31 — قاعدة الإغلاق النادرة

- تنص [قوانين جواكر بالعربية](https://blog.jawaker.com/31-rules/) و[الإنجليزية](https://blog.jawaker.com/en/31-rules-en/) على حالة فوز نادرة بإغلاق الخانات الست الأولى قبل وصول الخصم. محرك `backgammon.js` الحالي لا يملك حالة النهاية هذه للنوع `tawla31`، واختبار Game40 يعترف بأن شروطها غير محسومة نصيًا.
- فُتحت [Issue #49](https://github.com/ibraheemodeh/fattet-l3bet/issues/49) لتثبيت مانع الاعتماد وإلزام الحصول على معيار قابل للتحقق قبل تعديل القاعدة، ثم اختبارات فوز صحيح/فوز زائف وحفظ/استعادة لكلا اللاعبين. لا يُستبدل هذا الغموض بقاعدة مخترعة.
- **الحالة دون تغيير:** #8 جزئي؛ لا اعتماد شامل Game40، ولا دمج `main`.

## Game40 — حساب مستقل للحركات القانونية (2 ديسمبر 2026)

- على [قوانين جواكر المنشورة](https://blog.jawaker.com/31-rules/) أضفنا في [`2cc1a1d9`](https://github.com/ibraheemodeh/fattet-l3bet/commit/2cc1a1d9fca7f08a54ceb257f5ff59cb629e6886) ثلاثة اختبارات لكلا المقعدين: لا خروج من رأس البداية قبل عبور الحجر الأول، إلزام النرد الأعلى حين تتاح خطوة واحدة، وإلزام الأصغر أولاً حين يتيح استعمال النردين؛ تحقق عدم تعديل الحالة عند الحركات المرفوضة والحفظ/الاستعادة.
- أضفنا في [`5006ab8d`](https://github.com/ibraheemodeh/fattet-l3bet/commit/5006ab8d6ed2899bc22255c5a95a246c1c1ebf41) `test/game40-tawla31-independent-legal-move-oracle.test.cjs`، الذي **لا يستدعي** `backgammon.raw` أو `sequences` أو `apply` لحساب القائمة المتوقعة، بل يعدد مسارات النرد وشروط الإغلاق والبيت المستقلة ثم يقارنها بالحركات الفعلية. رُبط الملف ببوابة `game40-tawla31-offline-acceptance.yml`.
- **نتيجة مثبتة على [Game40 Run 46758421438](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46758421438): 3/3 SUCCESS (independent-rules + Chromium + Edge). Job القواعد 13/13 PASS**؛ **4317** حالة مقارنة بلا فروقات، تشمل **1517** موقفًا بنردين مختلفين و**208** وضعيات رأس البداية المقفول و**120** فحص JSON reload. المقعدان: **2135 / 2182** حالات. يشمل نفس Job اختبارات 500 مباراة سابقة وبناء Web. لا تتطلب نتيجة Chromium/Edge أو PR/Preview التخمين؛ تحقق كل بوابة على حدة.
- **الفجوة غير المغلقة:** [Issue #49](https://github.com/ibraheemodeh/fattet-l3bet/issues/49) للانتهاء النادر بإغلاق الست خانات الأولى بحاجة تحقق دقيق من جواكر قبل التنفيذ. لذلك **#8 جزئي**، و**0/50 `fullAccepted=true`**، والمجموع **8/18/2/5**، ولا دمج إلى `main`.

## بند #19 — فحص الاستعادة من واجهة HTML على جميع الألعاب (2 ديسمبر 2026)

- [`e62a51a6`](https://github.com/ibraheemodeh/fattet-l3bet/commit/e62a51a616ca20451cbacea249ac9bd76c9a682c) أضاف `test/all-50-dom-save-resume.test.cjs` وGitHub Actions مستقلة `all-50-dom-save-resume.yml`: إنشاء مباراة حقيقية لكل لعبة من قائمة 50، التأكد من تخزين JSON، إعادة فتح تطبيق DOM بسياق JavaScript جديد، الضغط على استئناف، إثبات فتح طاولة اللعبة الصحيحة وانعدام شاشة "تعذر الاستعادة"، ومطابقة البيانات المحفوظة دون تغيير. تشمل 18 إعداداً إضافياً (طرنيب، كونكان، هاند، أونو، لودو، باتاك، سوليتير، كاسحة الألغام، إلخ).
- **التشغيل الأول** [46815612379](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46815612379) كان **68/69**، وليس نجاحاً كاملاً: اختبار لودو 3 لاعبين أخطأ باستخدام طول `positions` الثابت (4 مقاعد على اللوحة) بدل `players=3`. لم يظهر هنا فساد حفظ فعلي. أصلحنا معيار الفحص وأضاف تحققاً من أن المقعد غير النشط لا يحصل على قطعة بدء في الوضع السريع؛ commit [`11a35166`](https://github.com/ibraheemodeh/fattet-l3bet/commit/11a35166b283a387d7d572d6844ac28921f3e943).
- **نتيجة GitHub Actions المؤكدة:** [Run 46815691606](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46815691606) **SUCCESS، 69/69 PASS، 0 FAIL، 0 SKIP** (50 طاولة + 18 إعداد + اختبار inventory). لا تمثل اختبارات حفظ منتصف مباراة لجميع الحالات ولا تدقيق UX بشري؛ تبقى #19 جزئية.
- ملفات HTML المنشورة والمعاينة تحمل Git blob موحدًا `1b6d9438e2931d1b79012d5aa0b90e875e9b54fc` وقت التدقيق. اختبارات الحفظ الجديدة لا تغير مصدر العرض/المحركات نفسه. لا دمج لفرع `main`، ولا رفع `fullAccepted`؛ إجمالي 33 مهمة يبقى 8 مكتمل محلياً / 18 جزئي / 2 غير مكتمل / 5 مؤجل.

## بند #19 — تحصين تحميل الملف المحلي عند تلف اسم اللاعب (2 ديسمبر 2026)

- تدقيق `src/app.js` كشف خطأ إقلاع محتملًا: ملف `localStorage` قد يحتوي `profile.name` ليس نصًا، بينما ترسم `shell()` الاسم بواسطة `.slice()`. هذا يسبب استثناءً عند رسم الصفحة، وتكون شاشة الاسترداد عرضة للاستثناء نفسه. **فحص صحة الملف النشط المبكر لا يكفي** لمواجهة تلف حقل الاسم.
- أُصلح ذلك في [Commit `daf27eb5`](https://github.com/ibraheemodeh/fattet-l3bet/commit/daf27eb50622756190c4e106318b3863f62decbf): تطبيع `profile.name` المحفوظ فقط إلى اسم افتراضي صالح عند `null`/رقم/مصفوفة/كائن/نص فارغ، مع حد طول 24 محرفًا؛ **المباراة السليمة الأخرى لا تُحذف ولا تُعاد تهيئتها**.
- أضيف اختبار رجوعي جديد إلى `test/all-50-dom-save-resume.test.cjs` يشمل ست قيم معطوبة واسمًا طويلًا، ويتحقق من ظهور الصفحة وزر الاستئناف والحفاظ على حالة الطرنيب المحفوظة.
- **لا اعتماد مسبق:** بوابة الإصلاح على [Commit `daf27eb5`](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46815989416) وبوابة [PR](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46815995923) و[Web](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46815989288) كانت في الانتظار/قيد التشغيل عند إضافة هذا السجل. يلزم التأكد من PASS قبل إعلان إصدار HTML جديد.
- التصنيف لا يتغير: #19 **جزئي**، إجمالي **8/18/2/5**، `0/50 fullAccepted`، ولا دمج `main`، ولا تعديل Windows.
