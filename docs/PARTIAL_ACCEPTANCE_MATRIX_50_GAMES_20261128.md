# فتّة لعبت — سجل الاعتماد المرحلي للألعاب الخمسين

**قرار أحدث 29 نوفمبر 2026:** تُعتمد الألعاب تباعًا على نطاق **الويب المحلي ضد الكمبيوتر**؛ الشبكة العامة مؤجلة لما بعد 50. تم فتح اللعبة 05، وأي فقرة سابقة تمنعها حتى اعتماد HTTPS تعتبر تاريخية غير ملزمة. [خطة التنفيذ](OFFLINE_50_GAMES_EXECUTION_PLAN_20261129.md).

**تاريخ القرار:** 28 نوفمبر 2026  
**فرع التطوير:** `feature/rules-audit-50-20261126`  
**القاعدة:** لا نوقف تدقيق بقية الألعاب بسبب تعطل GitHub Actions، ولا نعتبر تشغيل المحرك وحده اعتمادًا نهائيًا.

## تعريف الحالات
- `PARTIALLY_APPROVED_OFFLINE` — اعتماد جزئي مثبت للاستخدام المحلي، مع تسجيل الاستثناءات وبوابة الاعتماد النهائي مفتوحة.
- `IN_PROGRESS` — تدقيق وتطوير نشط، لم تبلغ اللعبة مستوى قبول الطرنيب المحلي بعد.
- `PENDING_AUDIT` — اللعبة موجودة في المكتبة لكن لم تُدقق بعد إلى مستوى الاعتماد المرحلي.
- `FINAL_ACCEPTED` — اختبارات المستودع على أحدث SHA وقواعد اللعبة والواجهة والحفظ والمتصفحات تم التحقق منها مع إغلاق الاستثناءات.

**ممنوع:** الادعاء أن 50 لعبة مكتملة أو مطابقة لجواكر لمجرد وجودها داخل `src/catalog.js`.

## سجل الألعاب

| # | اللعبة | الحالة | الإثبات / المهمة |
|---:|---|---|---|
| 1 | طرنيب (`tarneeb`) | `FINAL_ACCEPTED_OFFLINE_WEB` | [#35](https://github.com/ibraheemodeh/fattet-l3bet/issues/35) · اختبار محلي / CI معلق · **اعتماد الويب المحلي النهائي الأحدث 29 نوفمبر:** [تقرير موثق](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/FIRST_THREE_FINAL_OFFLINE_WEB_ACCEPTANCE_20261129.md)، [Chromium+Edge PASS 46239237573](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46239237573) — مباراة كاملة في كل متصفح × 13 شاشة وحفظ/استئناف حقيقي، نتائج موثقة و0 أخطاء JS. **الاعتماد للشغل ضد الكمبيوتر فقط**؛ الشبكة العامة لم تعتمد بعد، [شبكة staging PASS 16 مباراة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46237700824). |
| 2 | طرنيب سوري ٤١ (`syrian`) | `FINAL_ACCEPTED_OFFLINE_WEB` | [#36](https://github.com/ibraheemodeh/fattet-l3bet/issues/36) · 3 مباريات Chromium (59 جولة)، 13 شاشة، حفظ/استئناف، CI معلّق · **اعتماد الويب المحلي النهائي الأحدث 29 نوفمبر:** [تقرير موثق](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/FIRST_THREE_FINAL_OFFLINE_WEB_ACCEPTANCE_20261129.md)، [Chromium+Edge PASS 46239237573](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46239237573) — مباراة كاملة في كل متصفح × 13 شاشة وحفظ/استئناف حقيقي، نتائج موثقة و0 أخطاء JS. **الاعتماد للشغل ضد الكمبيوتر فقط**؛ الشبكة العامة لم تعتمد بعد، [شبكة staging PASS 16 مباراة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46237700824). |
| 3 | ٤٠٠ (`400`) | `FINAL_ACCEPTED_OFFLINE_WEB` | [#38](https://github.com/ibraheemodeh/fattet-l3bet/issues/38) · 50 مباراة محرك و3 Chromium (60 جولة)، 13 شاشة، حفظ/استئناف، CI معلّق · **اعتماد الويب المحلي النهائي الأحدث 29 نوفمبر:** [تقرير موثق](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/FIRST_THREE_FINAL_OFFLINE_WEB_ACCEPTANCE_20261129.md)، [Chromium+Edge PASS 46239237573](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46239237573) — مباراة كاملة في كل متصفح × 13 شاشة وحفظ/استئناف حقيقي، نتائج موثقة و0 أخطاء JS. **الاعتماد للشغل ضد الكمبيوتر فقط**؛ الشبكة العامة لم تعتمد بعد، [شبكة staging PASS 16 مباراة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46237700824). |
| 4 | تركس كمبلكس (`trix-complex`) | `FINAL_ACCEPTED` | [#39](https://github.com/ibraheemodeh/fattet-l3bet/issues/39) · 50 مباراة محرك فعلية / 400 عقد في V8 (50 بذرة؛ 523–569 خطوة لكل مباراة؛ اكتمال 8 عقود وتوازن مجموع النقاط)، 50 مباراة V8 جديدة (400 عقد، 27,262 خطوة، 0 إخفاقات بفحص إتمام العقود ومجموع النقاط) + 5/5 فحوص V8 موجهة مستقلة للتدبيل وافتتاح J والتجاور؛ ملفات node:test نفسها NOT RUN، ولا Chromium أو حفظ/استعادة مثبتة  · 29 نوفمبر: اختبار التدبيل لـ50 مباراة نجح في V8 (all-doubles)، واختبار مستقل آخر لـ50 مباراة عشوائية نجح في V8 مع Oracle للحركات وأخذ اللمّات والتدبيل وتسلسل تركس؛ [f00fbf8](https://github.com/ibraheemodeh/fattet-l3bet/commit/f00fbf815ea1adcdc53b3217de104115913250aa) و[372982e](https://github.com/ibraheemodeh/fattet-l3bet/commit/372982e7df5dee45af9def0feed54a3d23f54d1c). اختبار الملفات جرى بمشغّل V8 وassert بديل فقط، وليس Node الرسمي؛ Chromium/DOM/الحفظ والاستعادة/Edge وCI لم تُفحص على أحدث SHA. الاعتماد لا يزال IN_PROGRESS  · Node.js 22: 3/3 اختبارات PASS فعلية بملفات Git blobs مطابقة (150 مباراة عبر 3 سيناريوهات، Oracle وحفظ/استعادة JSON). Chromium لمختبر HTML مستقل فقط: 5/5 أحجام شاشة، 15 ضغطة، خمس مباريات كاملة، 0 أخطاء JS أو overflow، باستخدام storage shim. **لم يختبر تطبيق src/app.js الفعلي أو localStorage الأصلي**؛ [تقرير الأدلة](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/TRIX_COMPLEX_NODE_CHROMIUM_QA_20261129.md). تبقى IN_PROGRESS حتى فحص التطبيق الحقيقي في Chromium مع حفظ واستعادة أصليين  · اختبار تكامل جديد يستخدم **src/app.js الأصلي** مع DOM/Storage محاكيين: خمس مباريات بشر/بوت كاملة، 90+ إعادة تشغيل/استئناف، 500+ إجراء مستخدم، خصوصية الأيدي/اكتمال 8 عقود/توازن النقاط: PASS في V8؛ [commit e233cea](https://github.com/ibraheemodeh/fattet-l3bet/commit/e233cea748f80f61dabd36c0dba8816acc68f58c). لا يُعد Node أو Chromium حقيقيًا ولا يسمح بالاعتماد حتى اختبار واجهة المنتج بالحفظ الفعلي  · 29 نوفمبر: توسع oracle مستقل إلى **500 مباراة كاملة PASS في Node.js** [f081912](https://github.com/ibraheemodeh/fattet-l3bet/commit/f081912e87709db9058a4a857298463d2dff57c4). أضيف [فحص Chromium للتطبيق الأصلي والتخزين الفعلي](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/scripts/qa/trix_real_chromium.py) لكنه **لم ينفذ/لم ينجح بعد** بسبب ERR_BLOCKED_BY_ADMINISTRATOR عند فتح أي URL في Chromium المحلي. تبقى IN_PROGRESS؛ لا انتقال إلى 05  · تحديث 29 نوفمبر: [تدبيل مغلق وفق تحديث جواكر 14-11-2025](https://blog.jawaker.com/en/closed-doubling-en/)؛ إصلاح [a193bf0](https://github.com/ibraheemodeh/fattet-l3bet/commit/a193bf04c224e17bb83d64b123a6f88b0d2d4ed8)؛ فحص fail-first ثم **7/7 Node PASS** (500 مباراة oracle + 50 كل التدبيلات + 50 JSON + 4 حالات مغلقة)، 8/8 V8 إضافية، 5/5 أحجام Chromium على HTML مختبر منفصل فقط وStorage shim. [التقرير](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/TRIX_COMPLEX_NODE_CHROMIUM_QA_20261129.md). **ما زالت IN_PROGRESS**: Chromium على التطبيق الأصلي وnative localStorage وEdge/CI لم يثبت نجاحها · 29 نوفمبر: أضيف فاحص Chromium **للتطبيق الأصلي المجمّع** يعمل عبر `page.set_content` دون تنقّل، بذاكرة localStorage محاكية، لفحص UI/5 شاشات/المباراة/استعادة الوثيقة؛ [69a6c29](https://github.com/ibraheemodeh/fattet-l3bet/commit/69a6c290c96db0f447f628c6646a017565490646). **لم يُشغّل الفاحص الكامل بعد؛ لا PASS ولا اعتماد جزئي**. لا يزال التخزين الأصلي غير مُثبت. · 29 نوفمبر: إصلاح تصنيف التعادل بين أصحاب أعلى رصيد دون اعتبار شريكين فائزين تعادلًا [9428583](https://github.com/ibraheemodeh/fattet-l3bet/commit/9428583fbb6d7472bd8447ae5a9b74e660068705)؛ 5/5 اختبارات جديدة [26679b7](https://github.com/ibraheemodeh/fattet-l3bet/commit/26679b7977ebffb996d0e34f6948555e37d4d5dd) و500 مباراة Oracle مستقلة على المحرك المعدّل: **PASS في V8 بمحاكاة node:test وليس Node الرسمي**. الحفظ الفعلي/Chromium الكامل غير مثبت، لذا لا اعتماد جزئي. · 29 نوفمبر: اختبار نتيجة المباراة داخل **src/app.js الأصلي** (DOM وتخزين محاكيان): 4/4 PASS في V8 للتعادل الفردي والفوز الفردي وفوز الشراكة وتعادل الفريقين؛ [bffc840](https://github.com/ibraheemodeh/fattet-l3bet/commit/bffc8407553941fef4d2dbfabb17e5da194ab11d). محاولة `page.route(...fulfill)` بمتصفح Chromium الحقيقي بقيت محظورة `ERR_BLOCKED_BY_ADMINISTRATOR`. **هذا ليس اختبار native localStorage ولا اعتمادًا جزئيًا** · 29 نوفمبر (أحدث فحص): **Node.js 22.16.0 حقيقي PASS 6/6** على الـSHA الحالي للمحرك: اختبار Oracle لـ500 مباراة كاملة + خمس حالات تعادل، بعد مطابقة Git blob SHA لأربعة ملفات؛ [توثيق التشغيل](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/TRIX_COMPLEX_NODE_CHROMIUM_QA_20261129.md). ما زال فحص التطبيق الأصلي في Chromium مع native localStorage غير مكتمل، لذا **IN_PROGRESS** · 29 نوفمبر: إصلاح **واجهة نهاية التعادل** في `src/app.js` [1844763](https://github.com/ibraheemodeh/fattet-l3bet/commit/1844763b887108bbb0fb7354c6487ae845d1f4fb): العنوان كان يقول إن الجلسة مستمرة ويُظهر كأس الفوز للمتعادل؛ اختبار fail-first فشل في حالتي تعادل ثم أصبح **4/4 PASS في V8 بمحاكاة DOM** بعد [b001961](https://github.com/ibraheemodeh/fattet-l3bet/commit/b00196139e733533e8d646c2aee846c6f08bf110). المتصفح الأصلي وlocalStorage الحقيقي غير مثبتين؛ **IN_PROGRESS** · 29 نوفمبر: جرت محاولة **Firefox/Edge/WebKit** لكن الثلاثة غير مثبتة في بيئة التنفيذ، والتنزيل فشل بسبب DNS. أضيف دعم اختيار المتصفح في فحص HTML وnative localStorage [0e4a77f](https://github.com/ibraheemodeh/fattet-l3bet/commit/0e4a77fe34056bcf235815d30a3c75ed9d2f1ba1)؛ **الاختبارات البديلة لم تنفذ، لا اعتماد جزئي** · 29 نوفمبر: **حزمة HTML مستقلة مبنية من أحدث مصدر مثبت SHA `370bbadf`** [ملف التجربة](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html)؛ 23 سكربت داخلي/كل 50 لعبة/إصلاحات 04 الأخيرة. من **نفس الحزمة** تم تشغيل 3 مباريات كاملة (24 عقدًا)، 386 تفاعلًا و47 استعادة محاكية في V8 بدون أخطاء. أضيف [اختبار متصفح فعلي](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/scripts/qa/trix_latest_html_browser_gate.py) لـ3 مباريات و13 شاشة وnative localStorage لكنه **لم ينفّذ بسبب سياسة المتصفح**؛ لذا **IN_PROGRESS** ولا اعتماد جزئي بالمستوى السابق. · **قرار اعتماد تقني محدود 29 نوفمبر:** 25/25 مباراة كاملة من **HTML النهائي نفسه** في V8 مع DOM/Storage محاكيين (200 عقد، 3188 تفاعل، 321 استعادة محاكية، 0 أخطاء)، وOracle 500 مباراة + 5 نتائج تعادل **6/6 PASS** في V8، محرك محفوظ على SHA مطابق. [تقرير نطاق الاعتماد](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/TRIX_COMPLEX_SCOPED_PARTIAL_TECHNICAL_APPROVAL_20261129.md). **ليس `PARTIALLY_APPROVED_OFFLINE`**: Chromium الحقيقي، 13 شاشة، localStorage أصلي وreload لا تزال غير مختبرة. لا اعتماد نهائي. · **القرار الأحدث 29 نوفمبر 2026:** **اعتماد جزئي محلي موثق للواجهة** `PARTIALLY_APPROVED_OFFLINE` على نسخة HTML مثبتة بالمصدر `370bbadf` والـblob `75beb06`: [GitHub Actions نجاح فعلي](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46233812332) — **3/3 مباريات Chromium حقيقية و24 عقدًا، 386 ضغطة واجهة، 13/13 مقاس شاشة بدون overflow، 12 reload على localStorage أصلي بأربع مراحل، 0 JS page errors، 11/11 Node tests، وفحص تطابق حزمة HTML بالمصدر PASS**. [شهادة القبول المحدود](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/TRIX_COMPLEX_OFFLINE_BROWSER_PARTIAL_ACCEPTANCE_20261129.md). المعلومات السابقة في هذه الخانة توثّق تاريخ العوائق قبل نجاح اختبار المتصفح؛ تم إغلاق **بوابة الاعتماد الجزئي فقط**، والنهائي وEdge والمطابقة الكاملة لا تزال مفتوحة. · **الاعتماد النهائي الأحدث — 29 نوفمبر 2026، نطاق لعبة 04 المنفردة Offline Web فقط:** [شهادة QA النهائية](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/TRIX_COMPLEX_FINAL_OFFLINE_ACCEPTANCE_20261129.md). [CI كامل](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46235389480) **732/732 PASS، audit + build PASS**؛ [Chromium وEdge النهائي](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46235385287) **SUCCESS** على نفس كود اللعبة: **4 مباريات لكل متصفح، 13 مقاس شاشة لكل متصفح، حفظ/استئناف native، تدبيل H13 مغلق وتدقيق مستقل لكل 13 لمة، وتشغيل تركس قبل كمبلكس**. الحالة السابقة في هذا السطر سجل تاريخي فقط؛ لا يشمل الاعتماد جواكر 100% أو multiplayer أو Windows أو ألعاب الشراكة. |
| 5 | تركس كمبلكس شراكة (`trix-complex-partner`) | `FINAL_ACCEPTED_OFFLINE_WEB` | **اعتماد محلي نهائي موثق بتاريخ 29 نوفمبر 2026:** [تقرير اللعبة 05](GAME05_TRIX_COMPLEX_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md)، [Chromium+Edge + التدبيل الحقيقي — SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46244885358)، 500 مباراة مستقلة، 4 مباريات لكل متصفح، 13 شاشة وحفظ أصلي، [المستودع 768/768 ناجح](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46244986817). شبكة الإنترنت العامة مؤجلة بعد 50 لعبة. |
| 6 | تركس شراكة (`trix-partner`) | `FINAL_ACCEPTED_OFFLINE_WEB` | [الاعتماد النهائي للعبة 06](GAME06_TRIX_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md)، [قواعد جواكر الرسمية](https://blog.jawaker.com/trix-rules/)؛ [500 مباراة × 20 طلبة، Chromium/Edge 4 مباريات كاملة لكل متصفح × 13 شاشة، H13 + Q تدبيل علني، native reload — SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46245792203)، [فحص المستودع الشامل 771/771 PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46246019268). **اعتماد محلي ضد الكمبيوتر**، وليس اعتماد شبكة عامة. |
| 7 | تركس (`trix`) | `FINAL_ACCEPTED_OFFLINE_WEB` | [اعتماد نهائي موثق للألعاب 07 و08](GAME07_GAME08_FINAL_OFFLINE_ACCEPTANCE_20261129.md)، [500 مباراة/10,000 عقد + Chromium/Edge أربع مباريات كاملة لكل متصفح + K/Q تدبيل](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46247644983)، [788/788 CI PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46247964905). دون شبكة عامة. |
| 8 | هاند (`hand`) | `FINAL_ACCEPTED_OFFLINE_WEB` | [اعتماد نهائي موثق للألعاب 07 و08](GAME07_GAME08_FINAL_OFFLINE_ACCEPTANCE_20261129.md)، [500 مباراة/2,500 جولة بمرجع مستقل](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46247503437)، [Chromium+Edge أربع مباريات لكل متصفح، 2–5 لاعبين](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46247644983)، [إنزال 57 نقطة عبر الواجهة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46247844034)، [788/788 CI PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46247964905). دون شبكة عامة. |
| 9 | هاند شراكة (`hand-partner`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 10 | هاند سعودي (`hand-saudi`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 11 | هاند سعودي شراكة (`hand-saudi-partner`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 12 | بناكل (`banakil`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 13 | كمبلكس سي سي (`complex-cc`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 14 | سي سي شراكة (`cc-partner`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 15 | كسرة (`kasra`) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير اعتماد كسرة](GAME15_KASRA_JAWAKER_AUDIT_20261129.md): 500 مباراة seeded مستقلة / 2,000 مملكة / 8,000 عقد، `npm test` و`build:web` PASS، **4 مباريات Chromium + 4 Edge**، 13 شاشة وحفظ/استعادة native localStorage وتدبيل H13 من الواجهة، 0 أخطاء JS. [CI PASS على SHA `e0620422`](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46306757706). **محلي ضد الكمبيوتر فقط**؛ الشبكة العامة مؤجلة. |
| 16 | كسرة شراكة (`kasra-partner`) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاختبارات](GAME16_KASRA_PARTNER_JAWAKER_AUDIT_20261129.md) · [CI PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46307838794) على SHA `e69e6f7`: 500 مباراة Oracle مستقلة، 2,000 مملكة و8,000 عقد، `npm test` و`build:web` PASS، 4 مباريات Chromium + 4 Edge، 13 شاشة، الحفظ الأصلي وتدبيل H13، دون JS errors. **ويب محلي ضد الكمبيوتر فقط**. اختلافات نسخة جواكر بالشراكة **غير مثبتة بنص رسمي**؛ لا ادعاء مطابقة 100%. |
| 17 | كوت بو أربعة (`kout4`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 18 | كوت بو ستة (`kout6`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 19 | بلوت (`baloot`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 20 | ليخة (`leekha`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 21 | بنت السبيت (`bent`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 22 | بصرة (`basra`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 23 | طرنيب مصري (`egyptian`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 24 | استيميشن (`estimation`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 25 | جاكارو (`jackaroo`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 26 | جاكارو كمبلكس (`jackaroo-complex`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 27 | داما (`dama`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 28 | تونج (`tonj`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 29 | كونكان (`concan`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 30 | دومينو (`domino`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 31 | دومينو شراكة (`domino-partner`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 32 | روندة (`ronda`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 33 | سعودي ديل (`saudi-deal`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 34 | مونوبو ديل (`monopo-deal`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 35 | أونو (`oono`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 36 | شطرنج (`chess`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 37 | لودو (`ludo`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 38 | بنك الحظ (`bank`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 39 | محبوسة (`mahbooseh`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 40 | طاولة ٣١ (`tawla31`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 41 | الشايب (`oldmaid`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 42 | شيش بيش (`shesh`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 43 | بنت السبعة (`sevens`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 44 | باتاك (`batak`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 45 | تيتو (`tito`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 46 | سوليتير (`solitaire`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 47 | أونو بلس (`oono-plus`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 48 | سوليتير العنكبوت (`spider`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 49 | الحية والسلم (`snakes`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |
| 50 | كاسحة الألغام (`mines`) | `PENDING_AUDIT` | بانتظار الفحص التفصيلي |

## عوائق عامة وحوكمة العمل
1. [#33](https://github.com/ibraheemodeh/fattet-l3bet/issues/33): GitHub Actions يفشل قبل بدء الخطوات/تخصيص runner. لا يعطل تطوير باقي الألعاب لكنه يمنع إغلاق بوابة CI النهائية.
2. اعتماد الطرنيب العادي جزئي فقط: لا يوجد إثبات رسمي واضح لسلوك «باس الجميع»، ولا نجاح اختبارات Edge على أحدث SHA.
3. للعبة الثانية مرجع جواكر: https://blog.jawaker.com/tarneeb-syrian41-rules/ — تم إصلاح القرعة العشوائية للموزّع وإعادة التوزيع ببذرة اختبار؛ اجتازت ست حالات اختبار مباشرة تشمل 50 مباراة، وتبقى واجهة HTML Chromium/Edge غير معتمدة.
4. لا تغييرات في Windows أو `main`، ولا دمج بدون قرار المستخدم واجتياز اختبارات كافية.

## آلية التحديث
يُحدّث السطر المعني فور توفّر أدلة اختبار فعلية، مع روابط Commits وIssues، وتبقى باقي الحالات كما هي. العمل يتقدم **بالترتيب المدرج هنا**.



## تحديث 29 نوفمبر 2026 — بوابة اللعبة 04

أُنجز اعتماد تركس كمبلكس المحلي الجزئي الآن على **Chromium الحقيقي** مع **3 مباريات كاملة و13 مقاس شاشة وحفظ واسترجاع أصلي**؛ [run 46233812332](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46233812332). الأربعة الأولى أصبحت `PARTIALLY_APPROVED_OFFLINE`، بينما **0 ألعاب معتمدة نهائيًا**. لا يدّعي هذا تحديثًا لنسخة Windows أو `main` ولا تطابق جواكر بنسبة 100%.


## 29 نوفمبر 2026 — اعتماد نهائي محدد النطاق للعبة 04

اللعبة 04 **تركس كمبلكس بدون شراكة** أصبحت `FINAL_ACCEPTED` **كإصدار ويب محلي منفرد** بعد فحص المصدر والبناء و732 اختبار Node ناجحًا وChromium/Edge الحقيقيين. لا يعني ذلك تطابق جواكر 100% أو اعتماد الألعاب الأخرى أو إصدار Windows. [الدليل](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/TRIX_COMPLEX_FINAL_OFFLINE_ACCEPTANCE_20261129.md).


## شرط مانع أحدث — الألعاب 01–04 قبل اللعبة 05

**قرار صاحب المشروع الملزم:** ممنوع بدء اللعبة 05 قبل توثيق `FULL_ACCEPTED_MULTIPLAYER_AND_BOTS` للألعاب الأربع 01–04. [معيار الاعتماد الكامل وتفاصيل اختبار الشبكة](https://github.com/ibraheemodeh/fattet-l3bet/blob/feature/rules-audit-50-20261126/docs/FOUR_GAME_FULL_ACCEPTANCE_GATE.md). كل اعتماد Offline سابق يبقى اعتمادًا لنطاقه فقط ولا يحل مكان اختبار أربعة لاعبين حقيقيين على شبكة. حاليًا لا توجد لعبة من الأربع معتمدة اعتمادًا كليًا عبر الشبكة. 



## قرار أحدث — الاعتماد المحلي النهائي للألعاب 01–03، 29 نوفمبر 2026

تم رفع الألعاب **01 طرنيب، 02 طرنيب سوري 41، 03 400** إلى `FINAL_ACCEPTED_OFFLINE_WEB` بناءً على مباريات كاملة حقيقية في Chromium وEdge (6/6)، قياسات 13 شاشة لكل لعبة/متصفح (78 فحصًا)، 20 استعادة أصلية، 0 أخطاء JS، [دليل المصدر والفحوص](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46239237573). اللعبة **04 تركس كمبلكس** تبقى `FINAL_ACCEPTED` للويب المحلي من اعتماد سابق.

**دقة الحالة:** هذه اعتماد نهائي **للنسخة المحلية ضد الكمبيوتر**. **الاعتماد الكلي على مستوى المشروع `FULL_ACCEPTED_MULTIPLAYER_AND_BOTS` ما زال صفرًا من أربع** إلى أن يُنشر السيرفر HTTPS فعليًا ويُختبر من خارج GitHub ويجتاز باقي بوابات الأمان والتزامن. **اللعبة 05 محظورة**.


## تحديث 29 نوفمبر 2026 — اكتمال اللعبة 05 محليًا

**5 من 50 ألعاب** أصبحت تحمل اعتماد `FINAL_ACCEPTED_OFFLINE_WEB` في نطاق اللعب ضد الكمبيوتر والويب المحلي. اللعبة 06 هي التالية في الجدول وليست معتمدة بعد؛ لا يوجد دمج في `main`. [تقرير اللعبة الخامسة](GAME05_TRIX_COMPLEX_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md).



## قرار 29 نوفمبر 2026 — اعتماد اللعبة 06

تركس شراكة (`trix-partner`) أصبحت `FINAL_ACCEPTED_OFFLINE_WEB` على المصدر الموثق، بعد 500 مباراة مستقلة/10,000 طلبة، وأربع مباريات حقيقية على Chromium وEdge، وتدبيل شيخ الكبة والبنات عبر الواجهة، و13 مقاس شاشة، و771 اختبارًا شاملًا ناجحًا. [التقرير](GAME06_TRIX_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md). **عدد الألعاب المعتمدة محليًا 6/50**، واللعبة 07 «تركس» هي التالية؛ شبكة الإنترنت العامة مؤجلة.
