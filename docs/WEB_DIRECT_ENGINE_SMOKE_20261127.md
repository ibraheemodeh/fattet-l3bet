# نتيجة تشغيل فحص أولي مستقل لمحركات الألعاب الخمسين — 27 نوفمبر 2026

**النتيجة المؤكدة:** اجتازت **46/46 لعبة متعددة اللاعبين** محاكاة مباراة كاملة واحدة لكل لعبة على نسخة المحركات الحالية. الألعاب الفردية الأربع ليست مشمولة بهذا الرقم.

**الكود المراجع:** الفرع `feature/rules-audit-50-20261126`؛ أساس المحركات عند `3d17a4a5ffe30af12690be46c108adec951bc894` (تغييرات الخطة التالية لا تغيّر المحركات).  
**نوع التنفيذ:** محرك JavaScript داخل عزلة V8 باستخدام ملفات `src/engines/*.js` و`src/catalog.js` المقروءة مباشرة من GitHub؛ لا يوجد runner من GitHub Actions، ولا متصفح آلي، ولا تشغيل Windows.  
**المعيار:** في كل لعبة متعددة اللاعبين بدأ `create` بإعداد `variant` الخاص بها، ثم تم تدوير `bot` و`next` حتى `phase='over'` بحد أقصى 21000 خطوة. استخدمت بذرة مولّدة من رقم اللعبة مع استعادة JSON كل 47 خطوة، وتحققت من وجود نتيجة نهائية وأن النقاط الرقمية لا تحتوي `NaN`.

## النتائج التفصيلية

| Game ID | Steps to completion | Result |
|---|---:|---|
| `tarneeb` | 860 | PASS |
| `syrian` | 1819 | PASS |
| `400` | 2239 | PASS |
| `trix-complex` | 557 | PASS |
| `trix-complex-partner` | 537 | PASS |
| `trix-partner` | 1365 | PASS |
| `trix` | 1353 | PASS |
| `hand` | 384 | PASS |
| `hand-partner` | 381 | PASS |
| `hand-saudi` | 504 | PASS |
| `hand-saudi-partner` | 354 | PASS |
| `banakil` | 383 | PASS |
| `complex-cc` | 283 | PASS |
| `cc-partner` | 283 | PASS |
| `kasra` | 1076 | PASS |
| `kasra-partner` | 1102 | PASS |
| `kout4` | 798 | PASS |
| `kout6` | 1248 | PASS |
| `baloot` | 483 | PASS |
| `leekha` | 559 | PASS |
| `bent` | 739 | PASS |
| `basra` | 195 | PASS |
| `egyptian` | 746 | PASS |
| `estimation` | 1413 | PASS |
| `jackaroo` | 363 | PASS |
| `jackaroo-complex` | 366 | PASS |
| `dama` | 58 | PASS |
| `tonj` | 394 | PASS |
| `concan` | 390 | PASS |
| `domino` | 307 | PASS |
| `domino-partner` | 472 | PASS |
| `ronda` | 36 | PASS |
| `saudi-deal` | 184 | PASS |
| `monopo-deal` | 238 | PASS |
| `oono` | 53 | PASS |
| `ludo` | 1171 | PASS |
| `bank` | 358 | PASS |
| `mahbooseh` | 191 | PASS |
| `tawla31` | 292 | PASS |
| `oldmaid` | 442 | PASS |
| `shesh` | 341 | PASS |
| `sevens` | 236 | PASS |
| `batak` | 357 | PASS |
| `tito` | 345 | PASS |
| `oono-plus` | 45 | PASS |
| `snakes` | 128 | PASS |

**الإجمالي:** 46 لعبة، 26428 خطوة تقريبًا، 0 خطأ مُبلغ عنه في هذه المحاكاة.  
**مستثناة من هذا الاختبار فقط:** `chess`, `mines`, `solitaire`, `spider`. هذه الألعاب تحتاج اختبارات فردية ومُدخلات بشرية/مسارات حل ملائمة.

## ملاحظات مهمة
- عُرضت ثلاث حالات `missing bot` أوليًا بسبب ربط يدوي **خاطئ في أداة الاختبار فقط**: الألعاب `saudi-deal` و`monopo-deal` و`bank` تشترك بالمحرك المُسجل تحت `PropertyDeal`، وليس `Deal`. أُعيدت الثلاث باستخدام المحرك الصحيح، وانتهت جميعها بنجاح (184 و238 و358 خطوة). **لا يُسجّل ذلك عيبًا في التطبيق.**
- النتائج تثبت أن **محاكاة بذرة واحدة** لكل لعبة وصلت إلى النهاية، ولا تثبت أن احتساب النقاط يطابق مرجعًا مستقلًا، أو أن كل الحركات القانونية والاستثنائية مغطاة، أو أن المتصفح يعمل بلا أخطاء.
- لا يوجد إثبات حتى الآن أن `npm test` بالكامل نجح على commit حديث: أحدث jobs الملاحظة `0 steps`، راجع Issue #33.
- لا تُرقَّى أي لعبة من `PARTIAL` إلى `ACCEPTED` على أساس هذا الفحص.

## الاختبار القابل للإعادة في المشروع
```bash
node --test test/all-50-match-completion-matrix.test.cjs
node --test test/snakes-all-powers-100-full-matches.test.cjs
```
الأوامر أعلاه **مسارات إعادة اختبار مقترحة عند توفر Node.js**، وليست ادعاء تنفيذها داخل GitHub Actions بنجاح خلال هذه الدفعة.

**الخطوة التالية:** 50 بذرة على الأقل لكل نمط، مراجعة `oracle` للنقاط والحالات النادرة، واختبار HTML عبر أزرار المتصفح، مع توثيق كل لعبة.
