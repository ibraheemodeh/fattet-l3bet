# فتّة لعبت — تسليم HTML المستقل لـ50 لعبة (1 ديسمبر 2026)

## نتيجة بوابة المصدر

- **نتيجة التشغيل:** SUCCESS [GitHub Actions run 46722812211](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812211)
- **SHA المصدر الذي اختُبر:** `72f55a32fb8eec6ba692ea42bbd56f3bce668bb6`
- **نتيجة `npm test`: 1108/1108 PASS; 0 failures** (فحص `node --test` المستقل قبل البناء: 10/10 PASS).
- **Build:** `npm run build:web` PASS.
- **تحقق التوزيع:** `scripts/verify-web-preview.cjs` PASS: فهرس 50 لعبة، HTML عربي RTL مستقل، بدون طلبات JS/CSS خارجية أو اتصالات وقت التشغيل.
- **الحجم:** 490,971 بايت.

## ملفات الإصدار التي تم التأكد من وجودها

| الحزمة | المصدر المعتمد | إصدار الفرع | SHA ملف HTML |
|---|---|---|---|
| تنزيل HTML مستقل | [Fattet-L3bet.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html) | `dc987b85eb71ed5d115f8d8c7e3a3723a2fe5b9b` | `facfa65edea49a6a1151a93022368a842b7b6446` |
| ملف موقع GitHub Pages | [gh-pages/index.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/gh-pages/index.html) | `c3f7c6d943429c6d5436f1862cb733432787809e` | `facfa65edea49a6a1151a93022368a842b7b6446` |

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
- HTTP: **200 OK**، `Content-Type: text/html; charset=utf-8`؛ الحجم 490,971 بايت.
- SHA1 لـGit blob المستنتج من بايتات HTTP: `facfa65edea49a6a1151a93022368a842b7b6446`، وهو مطابق لـGit blob `gh-pages/index.html`.
- [بناء ونشر GitHub Pages 46718794619](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46718794619): SUCCESS.
- ما يزال الاعتماد البشري للـUX والمطابقة الكاملة مع جواكر خارج نطاق هذه الشهادة.

## تأكيد النشر الحي للإصدار الأحدث

- إصدار `72f55a32` يضم إصلاح قواعد الدامة المنشورة لجواكر (الحركة العادية للأمام فقط، وحالة فوز شيخين أمام شيخ واحد مع استثناء أي أحجار عادية).
- [CI 46722812211](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812211): **1108/1108 npm tests PASS**، فهرس 50 لعبة، Build HTML مستقل بلا طلبات شبكة أثناء التشغيل، نشر `rules-audit-preview` و`gh-pages` ناجح.
- **فحص الموقع العام بعد تحديثه:** أُعيد تشغيل [فحص HTTP العام 46719817876](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46719817876) بنجاح في المحاولة الثانية؛ المهمة `142920549119` عادت **200 OK** و`text/html` و`490971` بايت، Git blob SHA `facfa65edea49a6a1151a93022368a842b7b6446` **مطابق لبايتات** `gh-pages/index.html` الحالية.
- [Game27 focused CI 46722812125](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46722812125): **3/3 PASS**، ويشمل Chromium/Edge.
- الصورة ذات 102 لقطة السابقة تعود للنسخة السابقة لتحديث الدامة؛ لا تُعتمد صورها دليلاً على التحديث الأخير، وإن كانت بقية الواجهات غير متأثرة وظيفياً.
- لا يزال ختم واجهة المستخدم البشري وإثبات التماثل الكامل مع جواكر ومراحل الشبكة/Windows خارج هذه الشهادة.
