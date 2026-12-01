# فتّة لعبت — تسليم معاينة HTML محلية مختبرة (1 ديسمبر 2026)

## قرار البوابة
**PASS — إصدار HTML تجريبي للاختبار المحلي فقط.**
**NOT APPROVED — مطابقة جواكر الكاملة، Windows، الدمج في main، اللعب الشبكي، ورابط GitHub Pages العام.**

- مصدر الشيفرة الذي اجتاز بوابة HTML: `bf6651a95d9ea3616f3cf9f0587c7f4f9e464f7c`.
- سجل المصدر يتضمن لاحقًا تعديلات توثيقية فقط (`docs/**`) حتى SHA `1593a725df2a5b4c088d3e4af2fa2e5dc91c3592`; لم تُنشر شيفرة جديدة بعد بناء المصدر المختبر.
- بوابة **Tested Rules-Audit Web Preview**: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46697717401 — `SUCCESS`.
- `npm test` على المصدر المختبر: **1075 PASS / 0 FAIL**؛ فحص القائمة أكد **50 مدخلاً**.
- تشغيل بناء HTML وفحص الاستقلالية وغياب `<script src>` و`<link href>` الخارجيين: `SUCCESS`، الحجم بالبايت من سجل البناء **486,186 bytes**.
- إصدار فرع التنزيل `rules-audit-preview`: `58bb56385397e512c1955d3836dc778caa8ef4b8`.
- ملف المعاينة: [Fattet-L3bet.html](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/Fattet-L3bet.html)، blob SHA `067bd2ab047cb0fdd2cfa33c63a22d5f266c3e00`.
- دليل التشغيل على فرع التنزيل: [README.md](https://github.com/ibraheemodeh/fattet-l3bet/blob/rules-audit-preview/README.md).

## الأدلة المركّزة لنفس مصدر الشيفرة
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
