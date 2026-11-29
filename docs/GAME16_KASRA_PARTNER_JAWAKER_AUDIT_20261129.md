# لعبة 16 — كسرة شراكة | مراجعة ويب محلية

**التاريخ:** 29 نوفمبر 2026
**الفرع:** `feature/rules-audit-50-20261126` فقط.
**الحالة الحالية:** `IN_PROGRESS_OFFLINE` حتى نجاح CI الرسمي على SHA مُحدد، بما فيه Chromium/Edge.
**المراجع:** https://blog.jawaker.com/kasra-rules/ و https://blog.jawaker.com/en/kasra-rules-en/

## تنبيه دقة المطابقة مع جواكر
الصفحة الرسمية المشار إليها تصف **كسرة الفردية (بدون شراكة)**. لم نتحقق حتى الآن من وجود صفحة رسمية منشورة تشرح اختلافات «كسرة شراكة» لدى جواكر. لذلك لا يجوز تقديم طريقة تجميع نقاط الفرق أو قواعد اختيار المملكة على أنها مطابقة لجواكر 100% دون تحقق إضافي. **نمط الشراكة هنا امتداد محلي** يستعمل شريكين متقابلين 0+2 مقابل 1+3، ونفس عقود كسرة الأساسية.

## معايير التحقق
- 52 ورقة، 13 لكل مقعد، لا جوكر؛ اللاعب الذي يحمل 7 الكبة هو صاحب المملكة الأولى.
- أربع ممالك × أربعة عقود: Complex، طرنيب، آخر لطشتين، وتركس.
- مجموع نقاط العقود: `complex=-500`, `tarneeb=+130`, `lasttwo=-130`, `sequence=+500`؛ يجب أن تبقى النقاط الكلية صفرًا، بما في ذلك التدبيل المحاسبي.
- عدد اللاعبين 4، فريق 0+2 وفريق 1+3؛ الفائز أعلى مجموع للفريق، والتعادل يعني تعادل الفريقين.
- اختبار oracle منفصل عن `Cards.legal` و`Cards.winner` و`Trix.bot`، لـ500 مباراة seeded، 2,000 مملكة و8,000 عقد، وتدبيل الملك/الملكات، وتكافؤ JSON restore.
- اختبار 4 مباريات مكتملة من واجهة HTML الحقيقية في Chromium، و4 Edge، و13 مقاس شاشة، وحفظ/استعادة عبر `localStorage` الأصلي، وتدبيل H13 من الواجهة.
- `npm test` و`npm run build:web` على نفس الكود؛ عدم احتساب CI أقدم باعتباره إثباتًا للـSHA الجديد.

## الملفات المضافة
- `test/game16-kasra-partner-500-seeded-independent-oracle.test.cjs`
- `scripts/qa/game16_kasra_partner_offline_browser_gate.py`
- `.github/workflows/game16-kasra-partner-offline-acceptance.yml`
- تنسيق RTL وسحب أوراق الجوال scoped إلى `kasra-partner` في `src/styles.css`.

## الأدلة — مبدئيًا، لا تُسجَّل PASS قبل انتهاء التشغيل
- Workflow: https://github.com/ibraheemodeh/fattet-l3bet/actions/workflows/game16-kasra-partner-offline-acceptance.yml
- منع الانتقال إلى اللعبة 17 حتى إكمال اعتماد لعبة 16 محليًا.
- لا يشمل الاعتماد الشبكة العامة/HTTPS، ولا يتضمن أي نقل شيفرة أو أصول مرئية من جواكر.


## نتائج CI المرحلية المُتحقَّق منها
- **PASS** — 500 مباراة seeded مع Oracle مستقل وتكامل حساب الشريكين؛ اكتمال خطوة `node --test test/game16-kasra-partner-500-seeded-independent-oracle.test.cjs` على SHA `7914dbf6d7390368d153f1395c225bbc60684e97`. [تشغيل رسمي](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46307823227)
- **PASS** — `npm run build:web` على SHA نفسه. [الخطوات](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46307823227)
- **FAIL قبل إصلاح CSS** — Chromium/Edge على SHA `7914dbf6` أظهرا تراكب أوراق الجوال بعرض 320px وغياب التمرير الأفقي. [سجل الفشل](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46307823227)
- **تصحيح الكود** — `e69e6f7524cb1a45a3e90f25673cf070e8d888cc` أضاف قواعد `kasra-partner` الخاصة بالتمرير الأفقي للجوال؛ فحص المتصفحات بعد الإصلاح مرتبط بـ[تشغيل 46307838794](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46307838794).
- **لم تُثبت بعد عند تسجيل هذه الملاحظة:** نتيجة `npm test` النهائية على SHA المصحح، و4/4 مباريات Chromium و4/4 Edge بعد الإصلاح. لا تعتمد اللعبة حتى تظهر نتيجة PASS صريحة.
