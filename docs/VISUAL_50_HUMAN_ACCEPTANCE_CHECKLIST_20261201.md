# فتّة لعبت — اعتماد بصري بشري لـ50 لعبة (قائمة مفتوحة)

**مستوى هذا المستند:** قائمة استلام ولم تحصل موافقة بشرية حتى الآن. لا تخلط بينها وبين حالة `FINAL_ACCEPTED_OFFLINE_WEB` في سجل الـ50، ولا ترفع `fullAccepted`.

## دليل اختبار المتصفح الآلي الموجود

- [تشغيل مراجعة 50 واجهة ناجح](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46720321250)؛ كل **50/50** لعبة ظهرت في واجهة الموقع الحي على Chromium، ووثقت **102 لقطة شاشة** (50 × كمبيوتر + 50 × جوال ومكتبة مرتين).
- Artifact: `public-50-games-desktop-mobile-visual-qa` (نزّله من قسم Artifacts في صفحة التشغيل). يضم الصور والملف `summary.json`.
- **0** JavaScript errors و**0** document horizontal overflows عند عرض **1366×900** و**390×844**. لا تتضمن هذه النتيجة مراجعة بشرية للشكل، ولا اختبار كل الحركات/الشروط في الواجهات.
- تمت الصور على إصدار Pages العام `gh-pages/index.html` ببايتات SHA `75a9b0471da725852c1cd40311502a20242f812a` (مصدر الويب `52697abf`). أي تعديل كود لاحق، مثل تحديث الدامة، يحتاج إعادة تصوير وإعادة استلام.

## معايير قبول كل لعبة

استخدم لقطة الكمبيوتر والجوال كمقارنة، ثم جرّب اللعبة الحية بنفسك للتحقق من وضوح أسماء الأوراق/الأزرار، ترتيب المقاعد، عرض قواعد اللعبة، الإعلان عن الدور والنقاط، توزيع الكروت ومدة الاستجابة، نافذة الاستبدال، حفظ اللعبة/استعادتها، طريقة نهاية المباراة، وعدم تداخل عناصر الواجهة. لا تُعلَّم لعبة كمكتملة إلا بعد نجاح هذه الخطوات على إصدار مصدر محدد.

| # | اللعبة | صور الاثبات في Artifact | النتيجة البشرية |
|---:|---|---|---|
| 1 | طرنيب (`tarneeb`) | `01-tarneeb-desktop.png` / `01-tarneeb-mobile.png` | ☐ معلقة |
| 2 | طرنيب سوري ٤١ (`syrian`) | `02-syrian-desktop.png` / `02-syrian-mobile.png` | ☐ معلقة |
| 3 | ٤٠٠ (`400`) | `03-400-desktop.png` / `03-400-mobile.png` | ☐ معلقة |
| 4 | تركس كمبلكس (`trix-complex`) | `04-trix-complex-desktop.png` / `04-trix-complex-mobile.png` | ☐ معلقة |
| 5 | تركس كمبلكس شراكة (`trix-complex-partner`) | `05-trix-complex-partner-desktop.png` / `05-trix-complex-partner-mobile.png` | ☐ معلقة |
| 6 | تركس شراكة (`trix-partner`) | `06-trix-partner-desktop.png` / `06-trix-partner-mobile.png` | ☐ معلقة |
| 7 | تركس (`trix`) | `07-trix-desktop.png` / `07-trix-mobile.png` | ☐ معلقة |
| 8 | هاند (`hand`) | `08-hand-desktop.png` / `08-hand-mobile.png` | ☐ معلقة |
| 9 | هاند شراكة (`hand-partner`) | `09-hand-partner-desktop.png` / `09-hand-partner-mobile.png` | ☐ معلقة |
| 10 | هاند سعودي (`hand-saudi`) | `10-hand-saudi-desktop.png` / `10-hand-saudi-mobile.png` | ☐ معلقة |
| 11 | هاند سعودي شراكة (`hand-saudi-partner`) | `11-hand-saudi-partner-desktop.png` / `11-hand-saudi-partner-mobile.png` | ☐ معلقة |
| 12 | بناكل (`banakil`) | `12-banakil-desktop.png` / `12-banakil-mobile.png` | ☐ معلقة |
| 13 | كمبلكس سي سي (`complex-cc`) | `13-complex-cc-desktop.png` / `13-complex-cc-mobile.png` | ☐ معلقة |
| 14 | سي سي شراكة (`cc-partner`) | `14-cc-partner-desktop.png` / `14-cc-partner-mobile.png` | ☐ معلقة |
| 15 | كسرة (`kasra`) | `15-kasra-desktop.png` / `15-kasra-mobile.png` | ☐ معلقة |
| 16 | كسرة شراكة (`kasra-partner`) | `16-kasra-partner-desktop.png` / `16-kasra-partner-mobile.png` | ☐ معلقة |
| 17 | كوت بو أربعة (`kout4`) | `17-kout4-desktop.png` / `17-kout4-mobile.png` | ☐ معلقة |
| 18 | كوت بو ستة (`kout6`) | `18-kout6-desktop.png` / `18-kout6-mobile.png` | ☐ معلقة |
| 19 | بلوت (`baloot`) | `19-baloot-desktop.png` / `19-baloot-mobile.png` | ☐ معلقة |
| 20 | ليخة (`leekha`) | `20-leekha-desktop.png` / `20-leekha-mobile.png` | ☐ معلقة |
| 21 | بنت السبيت (`bent`) | `21-bent-desktop.png` / `21-bent-mobile.png` | ☐ معلقة |
| 22 | بصرة (`basra`) | `22-basra-desktop.png` / `22-basra-mobile.png` | ☐ معلقة |
| 23 | طرنيب مصري (`egyptian`) | `23-egyptian-desktop.png` / `23-egyptian-mobile.png` | ☐ معلقة |
| 24 | استيميشن (`estimation`) | `24-estimation-desktop.png` / `24-estimation-mobile.png` | ☐ معلقة |
| 25 | جاكارو (`jackaroo`) | `25-jackaroo-desktop.png` / `25-jackaroo-mobile.png` | ☐ معلقة |
| 26 | جاكارو كمبلكس (`jackaroo-complex`) | `26-jackaroo-complex-desktop.png` / `26-jackaroo-complex-mobile.png` | ☐ معلقة |
| 27 | داما (`dama`) | `27-dama-desktop.png` / `27-dama-mobile.png` | ☐ معلقة |
| 28 | تونج (`tonj`) | `28-tonj-desktop.png` / `28-tonj-mobile.png` | ☐ معلقة |
| 29 | كونكان (`concan`) | `29-concan-desktop.png` / `29-concan-mobile.png` | ☐ معلقة |
| 30 | دومينو (`domino`) | `30-domino-desktop.png` / `30-domino-mobile.png` | ☐ معلقة |
| 31 | دومينو شراكة (`domino-partner`) | `31-domino-partner-desktop.png` / `31-domino-partner-mobile.png` | ☐ معلقة |
| 32 | روندة (`ronda`) | `32-ronda-desktop.png` / `32-ronda-mobile.png` | ☐ معلقة |
| 33 | سعودي ديل (`saudi-deal`) | `33-saudi-deal-desktop.png` / `33-saudi-deal-mobile.png` | ☐ معلقة |
| 34 | مونوبو ديل (`monopo-deal`) | `34-monopo-deal-desktop.png` / `34-monopo-deal-mobile.png` | ☐ معلقة |
| 35 | أونو (`oono`) | `35-oono-desktop.png` / `35-oono-mobile.png` | ☐ معلقة |
| 36 | شطرنج (`chess`) | `36-chess-desktop.png` / `36-chess-mobile.png` | ☐ معلقة |
| 37 | لودو (`ludo`) | `37-ludo-desktop.png` / `37-ludo-mobile.png` | ☐ معلقة |
| 38 | بنك الحظ (`bank`) | `38-bank-desktop.png` / `38-bank-mobile.png` | ☐ معلقة |
| 39 | محبوسة (`mahbooseh`) | `39-mahbooseh-desktop.png` / `39-mahbooseh-mobile.png` | ☐ معلقة |
| 40 | طاولة ٣١ (`tawla31`) | `40-tawla31-desktop.png` / `40-tawla31-mobile.png` | ☐ معلقة |
| 41 | الشايب (`oldmaid`) | `41-oldmaid-desktop.png` / `41-oldmaid-mobile.png` | ☐ معلقة |
| 42 | شيش بيش (`shesh`) | `42-shesh-desktop.png` / `42-shesh-mobile.png` | ☐ معلقة |
| 43 | سبعة الديمن (`sevens`) | `43-sevens-desktop.png` / `43-sevens-mobile.png` | ☐ معلقة |
| 44 | باتاك (`batak`) | `44-batak-desktop.png` / `44-batak-mobile.png` | ☐ معلقة |
| 45 | تيتو (`tito`) | `45-tito-desktop.png` / `45-tito-mobile.png` | ☐ معلقة |
| 46 | سوليتير (`solitaire`) | `46-solitaire-desktop.png` / `46-solitaire-mobile.png` | ☐ معلقة |
| 47 | أونو بلس (`oono-plus`) | `47-oono-plus-desktop.png` / `47-oono-plus-mobile.png` | ☐ معلقة |
| 48 | سوليتير العنكبوت (`spider`) | `48-spider-desktop.png` / `48-spider-mobile.png` | ☐ معلقة |
| 49 | الحية والسلم (`snakes`) | `49-snakes-desktop.png` / `49-snakes-mobile.png` | ☐ معلقة |
| 50 | كاسحة الألغام (`mines`) | `50-mines-desktop.png` / `50-mines-mobile.png` | ☐ معلقة |

## قرار الإغلاق

- **المراجعة البصرية البشرية الحالية:** **0/50 معتمدة**. لا تحول نجاح صور الآلة إلى توقيع موافقة.
- لا تعتمد UX إلا بعد أخذ موافقة الإنسان على قائمة الألعاب الخمسين، ومعالجة الملاحظات ثم إصدار صور من الكود الذي سيُنشر فعلياً.
- يبقى العمل الشبكي والموبايل الحقيقي وWindows خارج هذه القائمة حتى موعدها في خطة المهام الـ33.

## ملاحظات من المعاينة الفعلية للصور

تم تنزيل Artifact `public-50-games-desktop-mobile-visual-qa` وفحص لقطات مختارة (بما فيها `33-saudi-deal-mobile.png`, `33-saudi-deal-desktop.png`, `35-oono-mobile.png`, ومجموعة صور الهاتف والكمبيوتر مجمّعة). **هذه ملاحظات UX للتأكد اليدوي، وليست أخطاء برمجية مؤكدة**:

- **وضوح النقر على الهاتف:** في بعض الألعاب ذات الشبكات الكثيفة (الشطرنج، الدامة، كاسحة الألغام) يلزم اختبار دقة النقر بإصبع حقيقي، وليس فقط خلو الصفحة من التمرير الأفقي.
- **بطاقات الأوامر المالية:** لقطة `33-saudi-deal-mobile.png` تُظهر بطاقات عمل مرتبة في عمودين وارتفاعاً كبيراً نسبياً؛ يجب التأكد أن التمرير لا يعزل القرار الأساسي أو يخفي المعلومات المهمة.
- **أونو:** لقطة `35-oono-mobile.png` تُظهر بطاقات ملوّنة كبيرة وأزرار اختيار عدد اللاعبين في أسفل سطح اللعبة؛ تحقق بشرية مطلوبة لسهولة رؤية إعداد عدد اللاعبين دون النزول أسفل الشاشة.
- **التصوير قبل التفاعل:** جميع الصور تبدأ لعبة جديدة؛ لا تُثبت وحدها جودة الحركة أو التباين أثناء ظهور القوائم/النقاط النهائية. صور متعددة المراحل أو تجربة بشرية ضرورية قبل توقيع اعتماد UX.
- مصدر المراجعة: [Artifact لعدد 102 صورة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46720321250). الصور مصدرها الإصدار السابق لتحديث الدامة، لذلك يجب إعادة تصوير الواجهة بعد نشر التعديلات الأخيرة.

**التصنيف:** `HUMAN_VISUAL_REVIEW_PENDING`؛ لا تحول هذه المعاينة إلى `fullAccepted` تلقائياً.


## ملاحظة واجهة مؤكدة عولجت في اللعبة 32 — روندا

في صور الإصدار السابق، التصق النص `إبراهيم: ... ورقة + ... مكافآت` بالحافة السفلية للطاولة الخضراء، ما جعل قراءة الأرقام أصعب على الجوال وسطح المكتب. **عالجنا الخلل فعلياً** باستخدام شريط مستقل `.ronda-score-summary` يحتوي نتيجة كل لاعب في عنصر منفصل، مع اسم محمي من حقن HTML.

- المصدر المُعدّل: `src/views/expanded.js` و`src/styles.css`.
- اختبارات DOM: `test/game32-ronda-score-layout.test.cjs`.
- [CI المتصفح للنسخة الجديدة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46727668371): أكملت Chromium وEdge مباراتين لكل منهما، وفحصت هندسياً الفصل بين الطاولة وشريط النقاط في **13 عرضاً** من 320 إلى 1920 بكسل؛ **وظيفتا المتصفح SUCCESS**.
- لقطات الإصدار المعدل: artifacts باسم `game32-ronda-chromium` و`game32-ronda-edge` في صفحة التشغيل، تتضمن صور الكمبيوتر والجوال.
- هذا الإصلاح يعالج تداخل/ملاصقة لوحة النقاط، **ولا يساوي اعتماد UX البشري لجميع الألعاب**.

**المطلوب بشرياً:** تأكيد قابلية قراءة شريط الروندا الجديد ورؤية التفاعل بعد حركة فعلية، ثم وضع علامة اعتماد للعبة 32 في قائمة الـ50 فقط بعد المراجعة.
