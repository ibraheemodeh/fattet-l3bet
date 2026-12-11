# فتّة لعبت — تسليم HTML المستقل لـ50 لعبة (1 ديسمبر 2026)

## نتيجة بوابة المصدر

- **نتيجة التشغيل:** SUCCESS [GitHub Actions run 46728707615](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707615)
- **SHA المصدر الذي اختُبر:** `f333ec1ef2b6c1471deeab7cce34ad442c200071`
- **نتيجة `npm test`: 1118/1118 PASS; 0 failures** (فحص `node --test` المستقل قبل البناء: 10/10 PASS).
- **Build:** `npm run build:web` PASS.
- **تحقق التوزيع:** `scripts/verify-web-preview.cjs` PASS: فهرس 50 لعبة، HTML عربي RTL مستقل، بدون طلبات JS/CSS خارجية أو اتصالات وقت التشغيل.
- **الحجم:** 491,992 بايت.

## ملفات الإصدار التي تم التأكد من وجودها

| الحزمة | المصدر المعتمد | إصدار الفرع | SHA ملف HTML |
|---|---|---|---|
| تنزيل HTML مستقل | [Fattet-L3bet.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html) | `558e33ea8aed8b1a0b72cc638a110ad6cd30e1f8` | `82867de08dbb9d769f463cddc4e71584a200acb5` |
| ملف موقع GitHub Pages | [gh-pages/index.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/gh-pages/index.html) | `0788f130e7fa46677f88fce48bd48dec22a8207f` | `82867de08dbb9d769f463cddc4e71584a200acb5` |

**تم التحقق من تطابق SHA ملف HTML في الفرعين بالضبط، وليس مجرد تطابق الاسم أو الحجم.** فرع `main` لم يمس؛ النشر يتم عبر فرع `gh-pages` مستقل.

## تحميل واستخدام

1. افتح رابط [ملف HTML المختبر](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html).
2. استخدم زر **Download raw file** في GitHub لحفظ `Fattet-L3bet.html`.
3. افتح الملف المحفوظ في Chrome أو Edge؛ يعمل دون خادم وتخزَّن حالة اللعب محلياً.

## مجال اعتماد التسليم والقيود

- نجاح الاختبارات والبناء يسمح **باعتماد نسخة HTML المحلية كمخرَج مختبر**، لكنه لا يعني المصادقة على التطابق الكامل مع جواكر.
- لا يوجد اعتماد 50/50 للعب الشبكي أو حسابات جواكر الأصلية أو مطابقة واجهاتها وأصولها. يبقى `fullAccepted=false` لكل لعبة (0/50).
- **تم تأكيد الرابط العام فعلياً**: [فحص GitHub Actions للعنوان العام](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876) أعاد HTTPS 200 و`text/html; charset=utf-8`، وأثبت مطابقة SHA ملف `index.html` العام مع GitHub؛ URL: https://ibraheemodeh.github.io/fattet-l3bet/. هذه شهادة توافر/تطابق ملف، لا مراجعة بشرية لتجربة الألعاب.
- اختبارات الجوال الحقيقي، UX البشري النهائي، الأمان الشبكي، الإنتاج وWindows خارج اعتماد هذا التسليم، وبعضها مؤجل صراحةً حسب خطة 33 مهمة.
- ملفات `docs/` الأحدث من SHA المصدر مخصصة للتوثيق فقط، ولا تغيّر بايتات الإصدار المختبَر.

## تحقق مباشر من GitHub Pages بعد النشر

- [تشغيل فحص HTTPS العام 46719817876](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876): **SUCCESS** (3/3 فحوص وحدة + فحص HTTP حي).
- العنوان المختبر: [https://ibraheemodeh.github.io/fattet-l3bet/](https://ibraheemodeh.github.io/fattet-l3bet/)
- HTTP: **200 OK**، `Content-Type: text/html; charset=utf-8`؛ الحجم 491,992 بايت.
- SHA1 لـGit blob المستنتج من بايتات HTTP: `82867de08dbb9d769f463cddc4e71584a200acb5`، وهو مطابق لـGit blob `gh-pages/index.html`.
- [بناء ونشر GitHub Pages 46730405752](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46730405752): SUCCESS.
- ما يزال الاعتماد البشري للـUX والمطابقة الكاملة مع جواكر خارج نطاق هذه الشهادة.

## سجل الإصدار السابق: تصحيح الدامة

- إصدار `72f55a32` يضم إصلاح قواعد الدامة المنشورة لجواكر (الحركة العادية للأمام فقط، وحالة فوز شيخين أمام شيخ واحد مع استثناء أي أحجار عادية).
- [CI 46722812211](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812211): **1108/1108 npm tests PASS**، فهرس 50 لعبة، Build HTML مستقل بلا طلبات شبكة أثناء التشغيل، نشر `rules-audit-preview` و`gh-pages` ناجح.
- **فحص الموقع العام بعد تحديثه:** أُعيد تشغيل [فحص HTTP العام 46719817876](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876) بنجاح في المحاولة الثانية؛ المهمة `142920549119` عادت **200 OK** و`text/html` و`490971` بايت، Git blob SHA `facfa65edea49a6a1151a93022368a842b7b6446` **مطابق لبايتات** `gh-pages/index.html` الحالية.
- [Game27 focused CI 46722812125](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812125): **3/3 PASS**، ويشمل Chromium/Edge.
- الصورة ذات 102 لقطة السابقة تعود للنسخة السابقة لتحديث الدامة؛ لا تُعتمد صورها دليلاً على التحديث الأخير، وإن كانت بقية الواجهات غير متأثرة وظيفياً.
- لا يزال ختم واجهة المستخدم البشري وإثبات التماثل الكامل مع جواكر ومراحل الشبكة/Windows خارج هذه الشهادة.

## أحدث إصدار منشور: إصلاح الروندا والواجهة (2026-12-01)

- **SHA المصدر المختبَر:** `f333ec1ef2b6c1471deeab7cce34ad442c200071`.
- [اختبارات الإصدار ونشره 46728707615](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707615): **SUCCESS**، `npm test` **1118/1118 PASS، 0 FAIL**، و`build:web` + اختبارات استعادة JSON + التحقق من `HTML` المستقل كلها ناجحة.
- المصدر الآن يضم تعديل قواعد الروندا: المكافأة الخاصة الأخيرة مشروطة بالأكل الفعلي، وعدم الأكل يمنح منافس الموزّع المكافأة، كما لا يُحتسب فوز بلا أساس؛ ويفصل شريط نقاط الروندا عن لوحة اللعب لمتصفحي الهاتف والكمبيوتر.
- **ملف التنزيل:** `rules-audit-preview/Fattet-L3bet.html`؛ commit `558e33ea8aed8b1a0b72cc638a110ad6cd30e1f8`.
- **ملف الموقع:** `gh-pages/index.html`؛ commit `0788f130e7fa46677f88fce48bd48dec22a8207f`.
- **Git blob SHA مطابق 100% بالفرعين:** `82867de08dbb9d769f463cddc4e71584a200acb5`، الحجم **491992 بايت**.
- [Pages deployment 46730405752](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46730405752): **SUCCESS**.
- [HTTP live SHA recheck 46719817876 attempt 3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876): job `142940189500` **SUCCESS**؛ الموقع العام استجاب **200** و`text/html; charset=utf-8` وأعاد **491992 بايت**، والهاش المحسوب من المحتوى العام طابق `82867de08dbb9d769f463cddc4e71584a200acb5`.
- [Game32 Ronda focused CI 46728707761](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46728707761): 500 مباراة seeded وكلا متصفحي Chromium/Edge ناجحة؛ الوظيفة الشاملة المستقلة ما زالت قيد الفحص عند صياغة هذه الإضافة.
- **حدود الشهادة:** لا تزال `fullAccepted=false` لجميع الألعاب، ولم يُوقّع المالك اعتماد كل واجهات الاستخدام ولم يبدأ تنفيذ الشبكة أو Windows.
