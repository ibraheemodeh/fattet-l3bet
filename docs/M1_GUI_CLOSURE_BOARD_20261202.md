# M1 GUI — لوحة إغلاقات الواجهات (2 ديسمبر 2026)

> **نطاق العمل:** HTML/Web فقط، دون تعديل `main` أو إصدار Windows أو اللعب الشبكي. كلمة «نجاح» هنا تعني اجتياز **اختبار محدد موثق**، وليس موافقة المالك على جودة الواجهة أو تطابق كل قواعد جواكر.

## آخر تحديث تنفيذي — 2 ديسمبر 2026، واجهات 320px

- **سوليتير 46:** إصلاح القصّ على 320px مدموج [PR #63](https://github.com/ibraheemodeh/fattet-l3bet/pull/63)، والاختبار الشامل الذي يمنع رجوعه مدموج **[PR #65](https://github.com/ibraheemodeh/fattet-l3bet/pull/65)** بالـCommit `fe3ba44cad4b5939fd337b8b1707737fe11f685b`. الفحص الشامل: **1317/1317 نجاح**، Chrome/Edge ناجحان.
- **العنكبوت 48:** أُغلق PR #64 المتعارض، وأُعيد تنفيذ التمرير الأفقي المعلن ومنطقة التركيز بلوحة المفاتيح في **[PR #66](https://github.com/ibraheemodeh/fattet-l3bet/pull/66)**؛ دُمج بالـCommit `67d6720d75fdc6aaa34a50c9b0c64ef2d9a2dbf1`، **1318/1318** اختبارات ناجحة وChrome/Edge ناجحان. **إثبات النشر العام للتعديل الجديد منفصل**.
- **مكتبة الألعاب 320px:** [PR #68](https://github.com/ibraheemodeh/fattet-l3bet/pull/68) **مُدمج ومختبر** في Web عند `23de2d83273dadc79eda7b716fd248c348ffab7f` بعد **1318/1318 اختبار شامل ناجح** وفحص أمان ناجح، و[Chromium+Edge 46870550805](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46870550805) **ناجحان**: 50 بطاقة عربية مُسماة، تخطيط أفقي مضغوط على 320/360px دون تداخل نص/صورة، منطقة العنوان **174px بدل 70px** في المحاولة الأولى، وإطلاق أول وآخر لعبة بما فيها تأكيد استبدال الحفظ؛ مقاسات 390px والكمبيوتر لم تتغير. أُغلق [PR #67](https://github.com/ibraheemodeh/fattet-l3bet/pull/67) غير مدموج لأنه تعارض مع CSS العنكبوت. **نشر HTML الجديد [46871833572](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46871833572) ما زال قيد التحقق**.
- **مبدأ الإغلاق:** «اجتاز اختبار المتصفح» ≠ «نُشر» ≠ «المالك اعتمد». اعتماد المالك النهائي للواجهات ما زال **0/50**، والمراجعة الكاملة لقواعد جواكر **0/50**. فرع `main` وWindows والشبكة دون تعديل.

---
## حالة إغلاق كل نطاق

| نطاق واجهة المستخدم | الحالة المثبتة | الدليل | ما لا يثبته الاختبار |
|---|---|---|---|
| فتح مكتبة الألعاب والألعاب الـ50 على الموقع العام | **نجاح آلي 50/50** | [Chrome public 50-game mobile QA](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46854843175)؛ 102 صورة و0 أخطاء مرصودة | لا يثبت إنهاء 50 مباراة بشرية |
| الإعدادات والنسخ الاحتياطي والحفظ والعودة للجلسة عبر الجوال | **نجاح آلي 50/50** | [Live public 50 mobile Settings/backup/reload/resume](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46851046381) | لم يُختبر على هاتف فعلي بكل أنواع المتصفحات |
| نشر HTML وتحميله وتطابقه مع صفحات GitHub Pages | **نجاح آخر مصدر منشور سابق** `c1ac5e65` | [Web release 46857139288](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46857139288)؛ [Live desktop QA 46862318137](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46862318137) HTTP200 وبصمة منشورة `fb9fa9b3` | لا يعادل توقيع قبول المستخدم |
| لودو Game37 على 390px | **مُصلح ومنشور ومختبر**؛ لوحة 332px من شاشة 390px | [PR #57](https://github.com/ibraheemodeh/fattet-l3bet/pull/57) و[public Ludo regression #58](https://github.com/ibraheemodeh/fattet-l3bet/pull/58) | لا يثبت تطابق قوانين اللعب |
| سعودي ديل/مونوبو ديل/بنك الحظ على 390px | **مُصلح ومنشور ومختبر**؛ 4 ملخصات ممتلكات بصفّين، ارتفاعها 181px | [PR #55](https://github.com/ibraheemodeh/fattet-l3bet/pull/55) و[PR #59](https://github.com/ibraheemodeh/fattet-l3bet/pull/59)؛ [Chrome/Edge](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46855823748) | لا يغطي تداولًا كاملاً وبطاقات نادرة |
| الشطرنج Game36 على 320/390/560/1366 | **مُصلح ومُدمج في التطوير؛ النشر العام قيد التحقق**؛ جميع الخانات ظاهرة، ساعتان ملونتان بوضوح، أزرار 44px | [PR #60](https://github.com/ibraheemodeh/fattet-l3bet/pull/60)، [1,315 اختبارًا](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46861310891)، [Chrome/Edge screenshots](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46861310840) | الموقع العام لن يحمل إصلاح الشطرنج إلا بعد نجاح [Web publish 46862852202](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46862852202) |
| واجهات جميع الألعاب الـ50 على 1366×768 و1920×1080 | **مدمج في فرع الويب ومختبر آليًا (PR #61)** | [PR #61](https://github.com/ibraheemodeh/fattet-l3bet/pull/61)، [تشغيل فعلي: 50/50 لكل مقاس والمتصفحين](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46862318137)، 204 صور | صور البداية ليست اختبارات مبارة كاملة |
| فحص عرض الجوال 320/390 لكامل المكتبة | **نجاح مركّز Chrome/Edge؛ PR #62 لم يُدمج بعد** | [PR #62](https://github.com/ibraheemodeh/fattet-l3bet/pull/62) و[Chrome/Edge CI 46863579692](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46863579692)؛ 102 صورة لكل متصفح | لا يثبت مطابقة قواعد الألعاب أو تجربة هاتف فعلي |
| سوليتير Game46 على شاشة 320px | **مُدمج إلى Web ومختبر آليًا؛ النشر العام قيد التحقق** | [PR #63](https://github.com/ibraheemodeh/fattet-l3bet/pull/63) و[Chromium/Edge 46865018987](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46865018987): العمود السابع داخل اللوح (292px من أصل 305px)، النمط العادي والمؤقت، 4 مقاسات، اختبار سحب المخزون | **1,317/1,317 اختبار شامل ناجح**، [PR #63](https://github.com/ibraheemodeh/fattet-l3bet/pull/63) مدموج في Web على `0c161d56`، فحص النشر العام [46866506738](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46866506738) لم يكتمل وقت التحديث |
| العنكبوت Game48 على شاشات الجوال | **إرشاد التمرير + منطقة قابلة للتركيز وقراءة الشاشة في PR #64، تحت الاختبار الشامل** | [PR #64](https://github.com/ibraheemodeh/fattet-l3bet/pull/64): 10 أعمدة، تلميح مرئي، لوحة مفاتيح، [Chromium/Edge 46866419495](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46866419495) ناجحان | بحاجة نتيجة CI الشامل والنشر العام |
| المراجعة البشرية الفعلية للواجهة على كمبيوتر وجوال | **مفتوح — 0/50 اعتماد مالك** | [مهمة الواجهة #28](https://github.com/ibraheemodeh/fattet-l3bet/issues/28) | لا يمكن أن تحل الاختبارات الآلية محل تجربة المستخدم |
| مطابقة قواعد جواكر بالكامل لكل الـ50 | **مفتوح — 0/50 اعتماد شامل** | [Issue #34](https://github.com/ibraheemodeh/fattet-l3bet/issues/34)، [طاولة 31 #49](https://github.com/ibraheemodeh/fattet-l3bet/issues/49) | واجهة سليمة لا تعني قواعد متطابقة |

## كيف تُغلق المهمة بصدق؟

- **إغلاق إصلاح جزئي:** يجب إثباته بفرع وCommit وروابط CI ناجحة، ثم نشر HTML مطابق عند تعديل الكود التنفيذي.
- **إغلاق اختبار استجابة الشاشة:** متصفح فعلي والمقاس المطلوب وصورة فعلية ولا أخطاء JS أو قصّ عناصر، مع إمكانية فتح اللعبة بالنقر.
- **إغلاق واجهة M1 ككل:** يحتاج مراجعة مالك المشروع لجميع الألعاب، بما فيها الإجراءات الواقعية داخل الجولة والنهاية وإمكانية النقر والوصول؛ لا نُغلق [#28](https://github.com/ibraheemodeh/fattet-l3bet/issues/28) قبل هذا الاعتماد.
- **إغلاق قواعد الألعاب:** يتم عبر ملف قبول مستقل لكل لعبة؛ استثناء [طاولة 31 #49](https://github.com/ibraheemodeh/fattet-l3bet/issues/49) لا يجوز استنتاجه من تصوّرنا.

## العمل التنفيذي التالي

1. التأكد من النشر العام لإصلاح الشطرنج، ومقارنة البصمة مع مصدره `1a856605`.
2. **تم دمج** فحص الكمبيوتر [PR #61](https://github.com/ibraheemodeh/fattet-l3bet/pull/61) عند Commit `238d507f9d9fab7eb93d03e0b1ee8b589b08762c` بعد **1313/1313 اختبار ناجح** ونجاح متصفحي Chrome/Edge؛ إعادة التأكد من آخر نسخة منشورة بعد إصلاح الشطرنج ما تزال مطلوبة.
3. [PR #62](https://github.com/ibraheemodeh/fattet-l3bet/pull/62) **أُنشئ ونُفذ** فحص كل الـ50 على 320/390px ضد HTML محلي؛ Chromium وEdge 50/50 ناجحان مع 102 صورة لكل متصفح وصحة الخانات الداخلية للشطرنج/الداما ولودو؛ الدمج ينتظر الفحص الشامل.
4. تسليم صور الواجهة للمالك للاختبار البشري وتوثيق ملاحظاته، مع إبقاء اعتماد قواعد جواكر منفصلًا.


5. بعد اعتماد [PR #63](https://github.com/ibraheemodeh/fattet-l3bet/pull/63) وإصدار HTML الجديد، تقوية فحص الـ50 على 320px لكشف قص عمود سوليتير السابع، لأن غياب التمرير الأفقي وحده غير كاف.


6. [PR #65](https://github.com/ibraheemodeh/fattet-l3bet/pull/65) يضيف فحصًا دائمًا لعدم خروج أي من أعمدة سوليتير السبعة عن لوح 320/390px ضمن بوابة اختبارات الـ50؛ اجتاز Chromium وEdge وتبقى نتيجة CI الشاملة قبل الدمج.

**آخر تثبيت في جدول الإغلاق:** 2 ديسمبر 2026. تُحدَّث الحالات حسب الدليل عند كل دمج/نشر؛ لا تُحوّل «قيد التنفيذ» إلى «مكتمل» بالافتراض.
