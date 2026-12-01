# فتّة لعبت — تسليم معاينة HTML محلية مختبرة (1 ديسمبر 2026)

## قرار البوابة
**PASS — إصدار HTML تجريبي للاختبار المحلي فقط.**
**NOT APPROVED — مطابقة جواكر الكاملة، Windows، الدمج في main، اللعب الشبكي، ورابط GitHub Pages العام.**

## الإصدار الأحدث المختبر — 1079 اختبارًا (1 ديسمبر 2026)
- **الشيفرة المختبرة:** `866a86c2cdd85e252287be89d1a479c42c935518` (تلتها تعديلات توثيقية فقط حتى وقت التقرير).
- **نتائج الفحص الكامل:** [بوابة نشر HTML رقم 46701211396](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46701211396) **SUCCESS — 1079/1079 PASS، صفر إخفاقات**؛ و[بوابة الاختبارات والتدقيق الأمني 46701226503](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46701226503) **SUCCESS**، مع تخطّي خطوة Windows.
- **ملف HTML المحلي النهائي لهذه الدفعة:** [Fattet-L3bet.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html) بحجم **486,343 bytes** وفق سجلات CI، وblob SHA `232f83e1702f9b272e737f7b6427f858a3331977`؛ فرع النشر `rules-audit-preview` عند SHA `d0ccceb5cbabfdc5ffadcb3b1cd908c81e99a773`.
- **بوابة 48–50:** [منطق 112/112، Chromium، Edge = 3/3 PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46701211373).
- **لعبة 50:** [39/39 واختبار المتصفحين = 3/3 PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46701211727)، ويشمل تسميات الأزرار الميسّرة دون كشف أرقام الخلايا المغلقة.
- **اللعبة 36:** [بوابة القواعد والمتصفحين 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46701211542) و[500 مباراة شطرنج مستقلة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46701212046)، كلاهما SUCCESS.
- **اللعبة 09:** منع التكرار اللانهائي عند نفاد المخزون (3 دورات ثم نتيجة صفرية محلية) **حل احتياطي غير مثبت بقواعد جواكر**، وليس اعتمادًا رسميًا لهذا السلوك.
- **قرار الاعتماد:** صالح للتنزيل والاختبار المحلي، **50/50 نطاق أوضاع محلية تاريخيًا، 0/50 اعتماد مطابقة رسمية كاملة**. لا دمج في `main`، لا Windows، لا اعتماد للعب الجماعي العام أو GitHub Pages. مطلوب فحص المستخدم المباشر.

## الإصدار السابق المحفوظ مرجعيًا — 1075 اختبارًا


- مصدر الشيفرة الذي اجتاز بوابة HTML: `bf6651a95d9ea3616f3cf9f0587c7f4f9e464f7c`.
- سجل المصدر يتضمن لاحقًا تعديلات توثيقية فقط (`docs/**`) حتى SHA `1593a725df2a5b4c088d3e4af2fa2e5dc91c3592`; لم تُنشر شيفرة جديدة بعد بناء المصدر المختبر.
- بوابة **Tested Rules-Audit Web Preview**: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717401 — `SUCCESS`.
- `npm test` على المصدر المختبر: **1075 PASS / 0 FAIL**؛ فحص القائمة أكد **50 مدخلاً**.
- تشغيل بناء HTML وفحص الاستقلالية وغياب `<script src>` و`<link href>` الخارجيين: `SUCCESS`، الحجم بالبايت من سجل البناء **486,186 bytes**.
- إصدار فرع التنزيل `rules-audit-preview`: `58bb56385397e512c1955d3836dc778caa8ef4b8`.
- ملف المعاينة: [Fattet-L3bet.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html)، blob SHA `067bd2ab047cb0fdd2cfa33c63a22d5f266c3e00`.
- دليل التشغيل على فرع التنزيل: [README.md](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/README.md).

## الأدلة المركّزة للإصدار السابق
- اللعبة 50، كاسحة الألغام: [بوابة مستقلة Node/Chromium/Edge 3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717285)، **37 PASS / 0 FAIL**؛ إخفاء قيم الخانات المغطاة، عرض النقاط الحية والنهائية، التدريب الفردي والمنافسة المحلية ضد الكمبيوتر.
- الألعاب 48–50 مجتمعة: [3/3 SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717359).
- لعبة 36 الشطرنج: [اختبارات القواعد والواجهة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717367) و[oracle مستقل](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717343) بنتيجة SUCCESS.
- لعبة 49 الحية والسلم: [بوابة متصفح/منطق مستقلة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697716867) SUCCESS، مع خريطة محلية تجريبية غير مثبتة بأنها خريطة جواكر.
- لعبة 46 سوليتير: [بوابة مستقلة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717376) SUCCESS.

## طريقة تجربة الملف
1. افتح رابط `Fattet-L3bet.html` أعلاه في GitHub.
2. اختر **Download raw file** للحصول على ملف HTML.
3. افتح الملف المحمّل محليًا باستخدام Chrome أو Edge.
4. اختر لعبة من المكتبة، ثم جرّب بدء مباراة وحفظها واستعادتها؛ لا حاجة إلى اتصال إنترنت أثناء اللعبة.

## القيود والعوائق الصريحة
- هذا **إصدار لاختبار المستخدم**، وليس إعلان إكمال مطابقة جواكر بنسبة 100%. سجل اعتماد النطاق المحلي 50/50؛ **سجل الاعتماد الكلي الكامل 0/50** وفق المتطلبات الأوسع.
- بعض قواعد جواكر غير منشورة أو لم تُحسم عمليًا، ومنها تفاصيل الحية والسلم (المواقع، Reverse، trap)، وأنماط نقاط أو مضاعفات في ألعاب أخرى.
- لا يوجد اعتماد نهائي لمراجعة تجربة المستخدم على جهاز المستخدم.
- فرع `gh-pages` يحتوي إصدارًا أقدم؛ لم يثبت أن https://ibraheemodeh.github.io/fattet-l3bet/ يعرض هذا الملف الجديد، لذلك **لا تقدَّم روابط GitHub Pages على أنها النسخة المختبرة**.
- لا لعب جماعي حقيقي على خادم HTTPS أو تأكيد reconnect/anti-cheat عام، ولا تعديل/إطلاق Windows، ولا دمج في `main`.
- بعد مراجعة المستخدم للملف والمقارنة العملية بقواعد جواكر، تُسجل الفروقات المثبتة لكل لعبة وتُصلح باختبار أحمر قبل التعديل وأخضر بعده. عند اعتماد الويب فقط يفتح قرار الانتقال إلى مراحل أخرى.


## نشر GitHub Pages ثابت ومُزامن — 1 ديسمبر 2026
- [x] **بعد نجاح 1079/1079 اختبارًا**، نُسخ ملف `rules-audit-preview/Fattet-L3bet.html` دون تعديل إلى `gh-pages/index.html`. GitHub Pages commit `85eb1caf7ac3c1de986fbf8ba36b006073a93321`.
- [x] جرى التحقق من تطابق المحتوى **حرفيًا**: blob SHA لكلا الملفين `232f83e1702f9b272e737f7b6427f858a3331977`، بما في ذلك أوصاف كاسحة الألغام الجديدة وإصلاح هاند شراكة.
- [x] GitHub Pages [build/deploy/report **3/3 SUCCESS**](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46703384460). سجل `actions/deploy-pages@v5` يؤكد `Reported success!` ويعرض `Evaluated environment url: https://ibraheemodeh.github.io/fattet-l3bet/`.
- [ ] **التحقق المستقل من وصول المستخدم الفعلي إلى الموقع** (شريحة خارجية على الإنترنت) لم يتم من داخل بيئة العمل بسبب عدم إمكانية فتح العنوان؛ لا يتم الادعاء بأن جلسة خارجية قد اختبرت الموقع. اختبار تشغيل اللعبة محليًا في Chrome وEdge وتوقيع المستخدم على GUI لا يزال مستقلًا.
- [ ] هذا نشر **HTML ثابت** فقط، وليس غرف لعب جماعي أو خادم تنافسي. `fullAccepted=false` لجميع الألعاب الخمسين، ولا دمج في `main` ولا تعديل Windows.
