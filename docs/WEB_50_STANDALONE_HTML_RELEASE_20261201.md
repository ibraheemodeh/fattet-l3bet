# فتّة لعبت — تسليم HTML المستقل لـ50 لعبة (1 ديسمبر 2026)

## نتيجة بوابة المصدر

- **نتيجة التشغيل:** SUCCESS [GitHub Actions run 46716590816](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46716590816)
- **SHA المصدر الذي اختُبر:** `52697abf898ee3c427fd093df02303e385bde68f`
- **نتيجة `npm test`: 1097/1097 PASS; 0 failures** (فحص `node --test` المستقل قبل البناء: 10/10 PASS).
- **Build:** `npm run build:web` PASS.
- **تحقق التوزيع:** `scripts/verify-web-preview.cjs` PASS: فهرس 50 لعبة، HTML عربي RTL مستقل، بدون طلبات JS/CSS خارجية أو اتصالات وقت التشغيل.
- **الحجم:** 490,614 بايت.

## ملفات الإصدار التي تم التأكد من وجودها

| الحزمة | المصدر المعتمد | إصدار الفرع | SHA ملف HTML |
|---|---|---|---|
| تنزيل HTML مستقل | [Fattet-L3bet.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html) | `e385a6b9d33e824a1a30f08e29b238ddfa6d464e` | `75a9b0471da725852c1cd40311502a20242f812a` |
| ملف موقع GitHub Pages | [gh-pages/index.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/gh-pages/index.html) | `ab725f160906d7d3896274eed5f1001d4e15d369` | `75a9b0471da725852c1cd40311502a20242f812a` |

**تم التحقق من تطابق SHA ملف HTML في الفرعين بالضبط، وليس مجرد تطابق الاسم أو الحجم.** فرع `main` لم يمس؛ النشر يتم عبر فرع `gh-pages` مستقل.

## تحميل واستخدام

1. افتح رابط [ملف HTML المختبر](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html).
2. استخدم زر **Download raw file** في GitHub لحفظ `Fattet-L3bet.html`.
3. افتح الملف المحفوظ في Chrome أو Edge؛ يعمل دون خادم وتخزَّن حالة اللعب محلياً.

## مجال اعتماد التسليم والقيود

- نجاح الاختبارات والبناء يسمح **باعتماد نسخة HTML المحلية كمخرَج مختبر**، لكنه لا يعني المصادقة على التطابق الكامل مع جواكر.
- لا يوجد اعتماد 50/50 للعب الشبكي أو حسابات جواكر الأصلية أو مطابقة واجهاتها وأصولها. يبقى `fullAccepted=false` لكل لعبة (0/50).
- تحديث فرع `gh-pages` موثق وناجح، لكن **فتح الرابط العام للموقع لم نستطع تأكيده**؛ رابط `https://ibraheemodeh.github.io/fattet-l3bet/` يتطلب تأكيد خدمة Pages والإعدادات والتحميل الفعلي من متصفح خارجي.
- اختبارات الجوال الحقيقي، UX البشري النهائي، الأمان الشبكي، الإنتاج وWindows خارج اعتماد هذا التسليم، وبعضها مؤجل صراحةً حسب خطة 33 مهمة.
- ملفات `docs/` الأحدث من SHA المصدر مخصصة للتوثيق فقط، ولا تغيّر بايتات الإصدار المختبَر.
