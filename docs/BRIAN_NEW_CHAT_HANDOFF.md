# براين — دليل استكمال المشروع في أي محادثة جديدة

**اسم المدير:** براين (Brian) · **المشروع:** فتّة لعبت داخل مشروع ChatGPT «شدّة».

## كيف تكمل فوراً

ابدأ محادثة جديدة **يدوياً** داخل مشروع «شدّة»، واكتب:

> **براين، اكمل مشروع فتّة لعبت من آخر حالة مثبتة على GitHub. اقرأ docs/BRIAN_CURRENT_STATE.json وdocs/BRIAN_MASTER_PLAN.md وdocs/BRIAN_50_GAMES_TRACKER.json وdocs/BRIAN_33_TASKS_TRACKER.json، افحص آخر Actions على فرع feature/rules-audit-50-20261126، وابدأ تنفيذ الأولوية الأعلى دون لمس main. أعطني Commit، الاختبارات، وما بقي.**

يمكنك أيضاً كتابة **«براين اكمل»** إن كانت المحادثة ضمن المشروع وبقي الاتصال بالمستودع متاحاً.

## روابط المصدر الدقيقة

- [الفلو شارت الملون للمشروع — كل المراحل و33 مهمة](./BRIAN_FLOWCHART.md)\n\n- [اللوحة الرئيسية — ابدأ من هنا](./BRIAN_DASHBOARD.md)
- [إعداد براين المجدول وحدوده](./BRIAN_AUTOMATION_OPERATIONS.md)

- [Master plan](./BRIAN_MASTER_PLAN.md)
- [Current state](./BRIAN_CURRENT_STATE.json)
- [50 games](./BRIAN_50_GAMES_TRACKER.json)
- [33 tasks](./BRIAN_33_TASKS_TRACKER.json)
- [Decisions & lessons](./BRIAN_DECISIONS_LESSONS.md)
- [Existing acceptance register](./jawaker-50-acceptance-machine-register.json)
- [Existing 33 item board](./33_TASK_EXECUTION_BOARD_20261201.md)
- [PR #23](https://github.com/ibraheemodeh/fattet-l3bet/pull/23)
- [Issue #49](https://github.com/ibraheemodeh/fattet-l3bet/issues/49)

## خطوات الاسترداد في الجلسة الجديدة

1. افتح اتصال GitHub بالمستودع `ibraheemodeh/fattet-l3bet` وافحص HEAD للفرع الحالي؛ لا تعتمد على تاريخ رسالة.
2. اقرأ ملفات براين الأربعة وسجل الاعتماد القديم؛ طابق حالتها مع Actions وIssues الحية.
3. ابدأ من `nextAction` في `BRIAN_CURRENT_STATE.json` بعد إعادة تقييم التبعيات والبوابات، لا تكرر ما نجح.
4. تنفيذ فعلي: code/test/commit/CI، تحديث الملفات، ثم تقرير المالك.
5. إذا انتهت المحادثة مرة أخرى، **لا يمكن لبراين فتح محادثة جديدة أو إرسال رسالة من تلقاء نفسه**؛ تظل الملفات ثابتة لتستأنف أنت من أي محادثة.

## قيود ملزمة

لا دمج `main`، ولا Windows، ولا شبكي أو حسابات حتى اعتماد الويب المحلي وفق الخطة. `50 offlineAccepted` لا تعني `50 fullAccepted`. لا تحسب محادثة أو وعدًا دليلاً؛ الأدلة GitHub CI وUAT. عند وجود غموض في قانون جواكر افتح/واصل Issue بدلاً من التخمين.

**إجراء فوري أولي:** تأكد من [اختبارات المشروع الشاملة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46817016855) للمصدر `2b1cf530`، ثم تابع فحص القواعد وIssue #49 والفحص البصري/البشري بحسب الأولوية.

## آخر دفعة موثقة (2 ديسمبر 2026)

إصلاح `4c5515a68b501e58dcefad6fdd9b8b329b4cd2ef`: يمنع ضياع المباراة بسبب حقول الحفظ المفقودة أو الفاسدة؛ [اختبار 119/119 أخضر](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46820287886). تأكد من [Web Release](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46820287818) و[General CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46820294211) قبل إعلان المصدر الجديد أخضر بجميع البوابات؛ لا تقبل حالة تسجيل قديمة بديلاً عن GitHub حي.

## إصلاح إعدادات الحفظ (2 ديسمبر 2026)

Commit `dbd98a4cc234202bd85b9ca0682d4179acbf1676`: تطبيع سرعة البوت ومظهر الواجهة في ملف الحفظ مع الحفاظ على المباراة. [120/120 اختبار DOM ناجح](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46821648505). بوابتا Web وGeneral على نفس SHA: [Web](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46821648518) و[General](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46821657494) قيد المراجعة ولا يجوز وصفهما بالنجاح دون GitHub API.

## تدقيق 18 نمطًا بديلًا بعد الحركة (2 ديسمبر 2026)

Commit `bd32ee180bb2d6b684485c8ba23b7e75987737c2`: [138/138 اختبار DOM ناجح](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46823092746)، منها 18 اختبارًا جديدًا يعيد التحميل مرتين بعد التقدم الفعلي. تحقق من [Web](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46823092747) و[General](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46823100332) قبل رفع اعتماد المصدر. اقرأ الفلو شارت المحدث من `docs/BRIAN_FLOWCHART.md`.

## Game50 — تغطية الفوز والخسارة الكاملة عبر HTML

Commit `da5793b4ed0beb7a12bfb710dbb850198b5b66e4`: [44/44 فحصًا ناجحًا مع Chromium وEdge](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46825311338)، منها 5 سيناريوهات مباريات كاملة من أزرار المستخدم، تشمل الحفظ والاستئناف والخسارة ونفاد الأرواح وسجل نتائج واحد. ما تزال `fullAccepted=false`. راجع Web Preview الحية قبل اعتبار النشر ناجحًا.

## Game50 — تصحيح وضع الأعلام بعد إعادة اللعب

Commit `fdd94104f80847af618768f7979c4866c7418964`: يعيد وضع الكشف تلقائيًا عند إنشاء مباراة كاسحة ألغام جديدة. [45/45 اختبارًا ناجحًا، بما فيها 6 اختبارات من واجهة HTML، وChromium/Edge](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46825746734). لا ترفع الاعتماد النهائي؛ تحقق من [بوابة الحفظ العامة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46825746973) و[Web Preview](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46825746800) على نفس SHA.

## تحقق الحفظ على أحدث إصلاح Game50

[138/138 اختبارًا ناجحًا](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46825746973) على SHA `fdd94104f80847af618768f7979c4866c7418964` نفسه الذي اجتاز [Game50 Chromium/Edge + 45/45](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46825746734). النشر العام واختبارات المشروع العامة ما زالت تحتاج التأكد من GitHub؛ لا تُرقّ الاعتماد النهائي تلقائيًا.

## Game49 — حماية تقدم اللاعب عند تغيير النمط واللاعبين

Commit `80625f7937b6d1962239a71f58c2c9b91caad5d6`: بعد حركة حقيقية، اختيار نمط الحية والسلم أو عدد اللاعبين يظهر تأكيدًا؛ الإلغاء لا يحذف المباراة، والتأكيد يبدأ مباراة جديدة. [28/28 اختبارات ناجحة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46826806355). نتائج Chromium وEdge والاختبارات العامة لم تتأكد بعد. لا يعتبر هذا اعتماد جواكر النهائي.

## Game50 — إصلاح مهم لتسجيل المباراة الثانية بعد تغيير النمط

Runtime `262d4c2cb5f1cecbd4e0cb4a1cfab5c48570a980` واختبار `3b286c270c7e9d2658e7e1056bfe94b24c82c21b`: تغيير نمط كاسحة الألغام بعد لعب أو عند وجود أعلام/نتيجة مكتملة يتطلب تأكيداً؛ الإلغاء يحفظ كل شيء، والموافقة تنشئ مباراة بهوية وسجل مستقلين. [Game50 48/48 مع Chromium/Edge ناجح](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46827737421). [حفظ 138/138 ناجح](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46827391211) على نفس runtime. HTML Web Preview لا يزال يحتاج تحققًا. Game49 سبق أن نجح [28/28 والمتصفحين](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46826806355).

## آخر تعديل كاسحة الألغام (#50) — 2 ديسمبر 2026

[`52d5b6f1`](https://github.com/ibraheemodeh/fattet-l3bet/commit/52d5b6f13c43ce0f9ecddc4694105bd48a986440): منع right-click flag وdouble-click chord من تعديل لوح اللعب خلف نافذة تأكيد مفتوحة. اختباران جديدان في `test/game50-mines-duel-ui.test.cjs`. [Game50 CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46854889889) كان قيد الانتظار، فلا تدعِ نجاحه حتى اكتماله. المهمة التالية: تحقق من نتيجة نفس SHA، ثم استكمل مراجعة عيوب اللعب. لم تتغير حالات الـ33 أو الـ50؛ لا حاجة لإعادة توليد الفلو شارت.

## آخر تعديل فعلي — سوليتير #46 (2 ديسمبر 2026)

- [إصلاح واجهة المباراة المنتهية](https://github.com/ibraheemodeh/fattet-l3bet/commit/069d0e27b5f543e53c8996e261f112170a079ab9): منع سحب المخزون واختيار الأوراق بعد انتهاء اللعب، مع اختبارين DOM جديدين.
- [ربط الاختبارين ببوابة Game46](https://github.com/ibraheemodeh/fattet-l3bet/commit/5bd4f4000e60f3d82b27750ec32c03446327bdc4)؛ [تشغيل CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46863640088) **بانتظار النتيجة**. لا توجد موافقة نهائية جديدة ولا تغيير في حالات الألعاب.

## Current override — Game01 offline closure, 3 Dec 2026

Game01 Tarneeb standalone Web/HTML has now been **owner-approved and closed for the offline scope**. Source SHA `c15d33e6a9748bb7f0f3c34359ce88a27825788c`; 1371 Node tests green, Chromium/Edge and web preview green, save/resume green. Verified refactor equivalence: 60 matches / 495 rounds / 35,639 checkpoints / 120 HUD cases unchanged. Failure on 13 Kaboot = -16. Final closure evidence: `docs/GAME01_TARNEEB_FINAL_OFFLINE_CLOSURE_20261203.md`. FullAccepted remains false ONLY under intentionally deferred cross-project production multiplayer gates. Start next **offline** game audit; do not modify Game01 without a reproducible defect or touch `main`.

## براين — تحديث منظومة التعلم الإجرائي (3 ديسمبر 2026)

أصبح لدى المشروع نظام ذاكرة أخطاء مثبت: `docs/BRIAN_LEARNING_LEDGER.json` و`docs/BRIAN_LEARNING_REPORT.md` و`scripts/brian-learning.cjs`. قبل البدء في Game02 راجع ثمانية دروس واقعية عن الاختبارات والحفظ والقواعد والواجهة والنشر. شغل `node scripts/brian-learning.cjs --check` و`--next`. بعد كل إصلاح مثبت أنشئ اختباراً رجعياً وسجل السبب ودليل SHA وCI وتأكد من نجاح [بوابة التعلم](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47058133393). المهمة المجدولة ذات ID `6b0fb01ed81c8191bb6fb72a9f9c640a` حُدثت لتطبق الدورة عند توافر GitHub. لا تدّع أن النموذج يعيد تدريب نفسه.
