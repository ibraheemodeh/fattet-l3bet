# سجل مطابقة جواكر والاعتماد الكامل — جميع ألعاب فتّة لعبت (50)

**قرار النطاق الأحدث 29 نوفمبر 2026:** الاعتماد النهائي المسموح الآن هو قبول الويب المحلي ضد الكمبيوتر لكل لعبة، وتأجيل HTTPS العام حتى بعد 50؛ فتح اللعبة 05 وترتيب الألعاب لاحقًا بعد إتمام اعتمادها المحلي. المتطلبات الشبكية أدناه محفوظة للمستقبل ولا تمنع التقدم. [الخطة الحالية](OFFLINE_50_GAMES_EXECUTION_PLAN_20261129.md).

**تحديث 1 ديسمبر 2026 (مراجعة أدلة GitHub):** 50/50 لعبة مسجلة **معتمدة محليًا في النسخ التي اختُبرت فقط**، مقابل **0/50 اعتماد كامل لقواعد جواكر والشبكة العامة**. بوابة الألعاب 48–50 على SHA `703c15c7b0a4768580028068c54be47b3c1e1adc`: **112/112** اختبارًا منطقيًا وChromium/Edge جميعها PASS؛ الاختبارات الشاملة على SHA نفسه **1029/1029 PASS** وWeb Preview SUCCESS. تفاصيل القواعد غير المنشورة، مواقع الحية والسلم التجريبية، وأوضاع الفردي غير التنافسية لم تُعتمد كمطابقة 100%. [السجل الآلي](jawaker-50-acceptance-machine-register.json) هو مرجع الحالات والمصادر المثبتة. لا دمج في `main` ولا تعديل Windows.

**المرجع:** سجل أسماء الألعاب مستخرج من `src/catalog.js` على فرع `feature/rules-audit-50-20261126`. كلمة `ready` تعني وجود مدخل بالواجهة فقط، وليس اعتمادًا إضافيًا لمطابقة القواعد.

**المرجع التنفيذي الإلزامي لكل القواعد وتجربة اللعب:** [سياسة مطابقة جواكر التفصيلية](JAWAKER_COMPREHENSIVE_RULES_PARITY_POLICY_20261129.md). لا يُستبدل اختبار المصدر الرسمي بمجرد نجاح المحرك أو وجود زر لعبة.\n\n## معايير موحّدة لا يمكن اختصارها

1. رابط قواعد جواكر رسمي واضح؛ حصر كل شرط قانوني منشور (توزيع، دور، عروض، ورق قانوني، شروط خاصة، نقاط، نهاية/تعادل). أي بند غير منشور يصنّف `UNVERIFIED` ولا يُخترع.
2. محرك مطابق للقواعد، مع golden-value oracle **مستقل** عن كود المحرك نفسه؛ تغطية حدود النقاط وحالات الفشل والنجاح، مرور وسحب وتدبيل ومضاعفات بحسب اللعبة.
3. مباراة كاملة من أول توزيع حتى الفائز ضد البوت عبر واجهة HTML حقيقية على Chromium وEdge، مع 13 مقاس شاشة، واختبار حفظ واستعادة أصلي وعدم كشف معلومات خاصة.
4. ألعاب متعددة اللاعبين: 4 جلسات منفصلة ومباراة كاملة، ثم مباريات كاملة بتركيبات 1/2/3 بشر والباقي بوت؛ رفض حركة غير قانونية أو مبكرة، منع كشف أوراق وتوكنات المقاعد، التأكد من سباق الطلبات وتكرار الإرسال.
5. تشغيل الشبكة فعليًا من شبكة خارجية عبر HTTPS، اختبار انقطاع وعودة وإعادة تشغيل الخادم وحفظه، وفحوص أمن وتحمل وUX موثّقة على **SHA محدد**.
6. لا ترقية إلى `FULL_ACCEPTED_MULTIPLAYER_AND_BOTS` دون كل الأدلة. اللعب الفردي فقط له بوابة مستقلة ولا يدّعي شروط غرف الإنترنت غير المطبقة.

## مصفوفة جميع الألعاب

| # | اللعبة | مرجع قواعد جواكر المتحقق | نطاق الاعتماد الحالي | بوابة الاعتماد الكلي |
|---:|---|---|---|---|
| 01 | طرنيب (`tarneeb`) | [قواعد جواكر](https://blog.jawaker.com/tarneeb-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [أدلة الألعاب 01–03](FIRST_THREE_FINAL_OFFLINE_WEB_ACCEPTANCE_20261129.md) — ويب محلي؛ الشبكة العامة غير معتمدة |
| 02 | طرنيب سوري ٤١ (`syrian`) | [قواعد جواكر](https://blog.jawaker.com/tarneeb-syrian41-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [أدلة الألعاب 01–03](FIRST_THREE_FINAL_OFFLINE_WEB_ACCEPTANCE_20261129.md) — ويب محلي؛ الشبكة العامة غير معتمدة |
| 03 | ٤٠٠ (`400`) | [قواعد جواكر](https://blog.jawaker.com/tarneeb400-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [أدلة الألعاب 01–03](FIRST_THREE_FINAL_OFFLINE_WEB_ACCEPTANCE_20261129.md) — ويب محلي؛ الشبكة العامة غير معتمدة |
| 04 | تركس كمبلكس (`trix-complex`) | [قواعد جواكر](https://blog.jawaker.com/trix-complex-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاعتماد المحلي](TRIX_COMPLEX_FINAL_OFFLINE_ACCEPTANCE_20261129.md) — ضد الكمبيوتر فقط، وليس اعتماد شبكة أو قواعد غير منشورة |
| 05 | تركس كمبلكس شراكة (`trix-complex-partner`) | [قواعد تركس كمبلكس والشراكة](https://blog.jawaker.com/trix-complex-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS: 500 محرك + Chromium/Edge + تدبيل + 768 CI](GAME05_TRIX_COMPLEX_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md) |
| 06 | تركس شراكة (`trix-partner`) | [قواعد تركس الشراكة في جواكر](https://blog.jawaker.com/trix-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS: 500 مباراة/10,000 طلبة + Chromium/Edge 4 مباريات لكل واحد + H13/Q تدبيل + 771 CI](GAME06_TRIX_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md) |
| 07 | تركس (`trix`) | [قواعد جواكر الرسمية](https://blog.jawaker.com/trix-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS 500 مباراة/10,000 عقد + Chromium/Edge + 788 CI](GAME07_GAME08_FINAL_OFFLINE_ACCEPTANCE_20261129.md) |
| 08 | هاند (`hand`) | [قواعد جواكر الرسمية](https://blog.jawaker.com/hand-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS 500 مباراة/2,500 جولة + Chromium/Edge 2–5 لاعبين + إنزال 57 + 788 CI](GAME07_GAME08_FINAL_OFFLINE_ACCEPTANCE_20261129.md) |
| 09 | هاند شراكة (`hand-partner`) | [قوانين هاند جواكر الرسمية](https://blog.jawaker.com/hand-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` فقط، وليس اعتماد الشبكة العامة | [اعتماد 09](GAME09_HAND_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md) — SHA `77e5071762940244dc42b47fe5b665583456fdf1` |
| 10 | هاند سعودي (`hand-saudi`) | [قوانين هاند سعودي جواكر](https://blog.jawaker.com/hand-saudi-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` فقط، مع إجراء احترازي محلي غير منشور عند نفاد المخزون | [اعتماد 10](GAME10_HAND_SAUDI_FINAL_OFFLINE_ACCEPTANCE_20261129.md) — SHA `6d64bb3360df8b4d560208b6befe55b8c5db9b72` |
| 11 | هاند سعودي شراكة (`hand-saudi-partner`) | [قوانين جواكر للشراكة](https://blog.jawaker.com/hand-saudi-partner-rules/) + [الإنجليزية](https://blog.jawaker.com/en/hand-saudi-partner-rules-en/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [اعتماد 11](GAME11_HAND_SAUDI_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md) — 804/804 CI + Chromium/Edge، SHA `863b84d3f49ee9f7c6ab11208bc5ea12ee1f2fe3` |
| 12 | بناكل (`banakil`) | [القواعد العربية](https://blog.jawaker.com/banakil-rules/) / [الإنجليزية](https://blog.jawaker.com/en/banakil-rules-en/) | `FINAL_ACCEPTED_OFFLINE_WEB` — **12/50 ضمن نطاق عربي معلن** | [اعتماد 12](GAME12_BANAKIL_FINAL_OFFLINE_ACCEPTANCE_20261129.md): 500 مباراة و**812/812** وChromium/Edge؛ اختلاف تفسير +51/+102 بين النصّين الرسميين موثّق دون ادعاء 100% |
| 13 | كمبلكس سي سي (`complex-cc`) | [العربية](https://blog.jawaker.com/complex-cc-rules/) / [الإنجليزية](https://blog.jawaker.com/en/complex-cc-rules-en/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [اعتماد 13](GAME13_COMPLEX_CC_FINAL_OFFLINE_ACCEPTANCE_20261129.md): 500 مباراة و26,000 لمة مستقلة و**815/815** CI وChromium/Edge، SHA `27eec77752994774b51c80e5a3f1ed251aa672b2` |
| 14 | سي سي شراكة (`cc-partner`) | [قواعد جواكر الرسمية](https://blog.jawaker.com/complex-cc-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [اعتماد 14](GAME14_CC_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md): 500 مباراة و26,000 لمة، فوز وتعادل الفريقين، 819/819 CI + Chromium/Edge PASS |
| 15 | كسرة (`kasra`) | [القواعد المنشورة](https://blog.jawaker.com/kasra-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [3/3 CI — 500 مباراة ومحاكاة Chromium/Edge](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46306757706) — اعتماد محلي فقط |
| 16 | كسرة شراكة (`kasra-partner`) | [قواعد كسرة المنشورة للنمط الفردي](https://blog.jawaker.com/kasra-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [3/3 CI و500 مباراة](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46307838794) — **الشراكة توسعة محلية؛ لا مرجع منشور يثبت تطابقها** |
| 17 | كوت بو أربعة (`kout4`) | [قواعد جواكر](https://blog.jawaker.com/koutbo4-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [500 مباراة وChromium/Edge و829 فحصًا](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46351906589) — اعتماد محلي |
| 18 | كوت بو ستة (`kout6`) | [قواعد جواكر](https://blog.jawaker.com/koutbo-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [500 مباراة وChromium/Edge و829 فحصًا](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46351906589) — اعتماد محلي |
| 19 | بلوت (`baloot`) | [قواعد جواكر](https://blog.jawaker.com/baloot-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [500 مباراة وChromium/Edge و833 فحصًا](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46352371246) — اعتماد محلي |
| 20 | ليخة (`leekha`) | [قواعد جواكر](https://blog.jawaker.com/leekha-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [500 مباراة وChromium/Edge و838 فحصًا](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46352955474) — اعتماد محلي |
| 21 | بنت السبيت (`bent`) | [قواعد جواكر الرسمية](https://blog.jawaker.com/bent-sabeet-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | 500 مباراة و842/842 اختبار، Chromium/Edge: [دليل الاعتماد](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46353280274) |
| 22 | بصرة (`basra`) | [قواعد جواكر الرسمية](https://blog.jawaker.com/basra-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | 500 مباراة و847/847 اختبار، Chromium/Edge: [دليل الاعتماد](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46353740588) |
| 23 | طرنيب مصري (`egyptian`) | [قواعد جواكر الرسمية](https://blog.jawaker.com/tarneeb-egyptian-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير 23](GAME23_EGYPTIAN_TARNEEB_FINAL_OFFLINE_ACCEPTANCE_20261130.md): 500 مباراة و851/851 اختبار Chromium/Edge PASS |
| 24 | استيميشن (`estimation`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/estimation-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46358129602) · SHA `a421fce377ca` (ويب محلي ضد البوت) |
| 25 | جاكارو (`jackaroo`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/jackaroo-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46358742970) · SHA `2f11391ae7b4` (ويب محلي ضد البوت) |
| 26 | جاكارو كمبلكس (`jackaroo-complex`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/jackaroo-complex-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46359106958) · SHA `16e8ddf7a880` (ويب محلي ضد البوت) |
| 27 | داما (`dama`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/dama-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46359629378) · SHA `704aad3ac160` (ويب محلي ضد البوت) |
| 28 | تونج (`tonj`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/tonj-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46362381813) · SHA `cb6f2547cd45` (ويب محلي ضد البوت) |
| 29 | كونكان (`concan`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/concan-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46362995548) · SHA `a7af33202040` (ويب محلي ضد البوت) |
| 30 | دومينو (`domino`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/dominoes-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46363544852) · SHA `f04b741735cd` (ويب محلي ضد البوت) |
| 31 | دومينو شراكة (`domino-partner`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/dominoes-partner-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46363882634) · SHA `5a1fc1f7bfa9` (ويب محلي ضد البوت) |
| 32 | روندة (`ronda`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/ronda-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46364347603) · SHA `43c2baf454de` (ويب محلي ضد البوت) |
| 33 | سعودي ديل (`saudi-deal`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/saudi-deal-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46365244734) · SHA `a684648af02f` (ويب محلي ضد البوت) |
| 34 | مونوبو ديل (`monopo-deal`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/monopo-deal-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS — Github 3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46365780487) · SHA `5747b3a4d112` (ويب محلي ضد البوت) |
| 35 | أونو (`oono`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/joono-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [PASS: 1000 مباراة 2/3/4 لاعبين و913 اختبارات وChromium/Edge](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46367096308) · SHA `ea84125625df` |
| 36 | شطرنج (`chess`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/chess-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [دليل الاعتماد المحلي](GAME36_CHESS_FINAL_OFFLINE_ACCEPTANCE_20261130.md)؛ الشبكة مؤجلة |
| 37 | لودو (`ludo`) | [قوانين جواكر](https://blog.jawaker.com/ludo-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [دليل الاختبارات: 11/11 + متصفحين و949/949](GAME37_LUDO_FINAL_OFFLINE_ACCEPTANCE_20261130.md) · SHA `8b4a0ad3339f` |
| 38 | بنك الحظ (`bank`) | [قواعد جواكر](https://blog.jawaker.com/bank-al7az-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير قبول الويب المحلي](GAME38_BANK_FINAL_OFFLINE_ACCEPTANCE_20261130.md) · SHA `dc4d80f4fed` |
| 39 | محبوسة (`mahbooseh`) | [القواعد الرسمية](https://blog.jawaker.com/mahboseh-rules/) و[تصحيح النرد](https://blog.jawaker.com/tawla-fix/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [نتائج الاعتماد المحلي](GAME39_MAHBOOSEH_FINAL_OFFLINE_ACCEPTANCE_20261130.md) · SHA `e278178c747` |
| 40 | طاولة ٣١ (`tawla31`) | [قوانين جواكر الرسمية](https://blog.jawaker.com/31-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير قبول الويب المحلي](GAME40_TAWLA31_FINAL_OFFLINE_ACCEPTANCE_20261130.md) · SHA `3e707042d6bf` |
| 41 | الشايب (`oldmaid`) | [قوانين جواكر](https://blog.jawaker.com/shayeb-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [دليل اختبارات الشايب وخمس جولات](GAME41_OLDMAID_FINAL_OFFLINE_ACCEPTANCE_20261130.md) · SHA `9e2e1219a1e` |
| 42 | شيش بيش (`shesh`) | [قواعد جواكر](https://blog.jawaker.com/sheeshbeesh-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [دليل قبول شيش بيش للويب المحلي](GAME42_SHESH_FINAL_OFFLINE_ACCEPTANCE_20261130.md) · SHA `de174ad873ea` |
| 43 | سبعة الديمن (`sevens`) | [القواعد المنشورة](https://blog.jawaker.com/7diamonds-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاعتماد المحلي](GAME43_SEVENS_FINAL_OFFLINE_ACCEPTANCE_20261201.md) — محلي ضد الكمبيوتر؛ الشبكة مؤجلة |
| 44 | باتاك (`batak`) | [القواعد المنشورة](https://blog.jawaker.com/en/batak-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاعتماد المحلي](GAME44_BATAK_FINAL_OFFLINE_ACCEPTANCE_20261201.md) — محلي ضد الكمبيوتر؛ تفاصيل غير منشورة غير محسومة |
| 45 | تيتو (`tito`) | [القواعد المنشورة](https://blog.jawaker.com/tito-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاعتماد المحلي](GAME45_TITO_FINAL_OFFLINE_ACCEPTANCE_20261201.md) — محلي ضد الكمبيوتر؛ بعض أحكام الإعلان غير محسومة |
| 46 | سوليتير (`solitaire`) | [القواعد المنشورة](https://blog.jawaker.com/solitaire-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاعتماد المحلي](GAME46_SOLITAIRE_FINAL_OFFLINE_PRACTICE_ACCEPTANCE_20261201.md) — تدريب فردي + منافسة محلية ضد الكمبيوتر لأربع دقائق بنقاط تجريبية، لا منافسة بشرية شبكية ولا تطابق نقاط جواكر |
| 47 | أونو بلس (`oono-plus`) | [القواعد المنشورة](https://blog.jawaker.com/oonoplus-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاعتماد المحلي](GAME47_OONO_PLUS_FINAL_OFFLINE_ACCEPTANCE_20261201.md) — واجهة 4 مقاعد ضد الكمبيوتر؛ قواعد 2/3 مقاعد محرك فقط |
| 48 | سوليتير العنكبوت (`spider`) | [القواعد المنشورة](https://blog.jawaker.com/spidersolitaire-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاعتماد المحلي](GAME48_SPIDER_JAWAKER_AUDIT_20261201.md) — تدريب فردي 10 دقائق؛ بالإضافة لنقلة الفوز الأخيرة، إثبات مباراة كاملة من توزيع أصلي عشوائي (seed 111) عبر 503 نقرة قانونية في Chromium وEdge [3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46677061595)؛ لا تعميم على كل التوزيعات [3/3](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46672256459)؛ لا توجد مباراة عشوائية محلولة طبيعيًا ولا نقاط رسمية |
| 49 | الحية والسلم (`snakes`) | [القواعد المنشورة](https://blog.jawaker.com/snakes-ladders-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [التقرير](GAME49_SNAKES_JAWAKER_OFFLINE_AUDIT_20261201.md) — اختيار 2/4 مقاعد وقرعة نرد تلقائية عند بدء التدريب وإعادة المباراة، خريطة العقبات تجريبية وليست مثبتة مقابل جواكر؛ [بوابة Chromium/Edge](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46667124163) |
| 50 | كانسة الألغام (`mines`) | [القواعد المنشورة](https://blog.jawaker.com/minesweeper-rules/) | `FINAL_ACCEPTED_OFFLINE_WEB` | [تقرير الاعتماد المحلي](GAME50_MINES_JAWAKER_OFFLINE_AUDIT_20261201.md) — تدريب فردي 5 دقائق؛ المنافسة الثنائية المشتركة غير منفذة |

## الفحوص الجديدة المرتبطة حرفيًا بالقواعد المنشورة

- [اختبار القيم المرجعية للأربع الأولى](../test/jawaker-official-first-four-golden-oracles.test.cjs) يسجل 11 فحصًا مستقلًا: 196 تركيبة حساب طرنيب، 672 حالة سوري 41، 96 قيمة لجدول 400 مع الحدود، حالات مزايدة وأدوار وتركس كمبلكس.
- [اختبار 500 مباراة تركس بمرجع مستقل](../test/trix-complex-50-seeded-independent-trick-oracle.test.cjs).
- [تقرير الاعتماد المحلي للأولى الثلاث](FIRST_THREE_FINAL_OFFLINE_WEB_ACCEPTANCE_20261129.md) و[تقرير تركس](TRIX_COMPLEX_FINAL_OFFLINE_ACCEPTANCE_20261129.md).
- [بوابة اللعب الشبكي](FOUR_GAME_FULL_ACCEPTANCE_GATE.md)، [مهمة تشغيل HTTPS الحقيقية](https://github.com/ibraheemodeh/fattet-l3bet/issues/41).

## القرار الملزم

**أُلغي هذا الشرط القديم:** اللعبة 05 بدأت بالفعل؛ الشبكة العامة `DEFERRED_BY_OWNER` حتى إكمال 50 لعبة، والتتابع الآن مرهون بالاعتماد المحلي. هذا الجدول مجرد جرد لـ50 اسمًا ولحالة الدليل، وليس مراجعة لقوانين أو كود الألعاب المقفلة. لا يوجد إذن بالتعديل على `main`.

المطابقة تعتمد على القواعد المنشورة علنًا فقط؛ لا نسخ لشيفرة جواكر أو أصولها المحمية أو خدماتهم الداخلية. الهدف لعبة مستقلة بقواعد قابلة للتحقق.


## ملحق اعتماد اللعبة 09 — 29 نوفمبر 2026

الهاند شراكة **09** اعتمدت محليًا ضد الكمبيوتر: 500 مباراة كاملة ×5 جولات، أربع مباريات كاملة عبر Chromium وأربع عبر Edge، 13 مقاس شاشة وحفظ/استعادة، مع اختبار فتح GUI فعلي بقيمة 57 نقطة على كلا المتصفحين. [GitHub Actions SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46249009815) و[فحص شامل 792/792 PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46249009819). ليست معتمدة للشبكة العامة. ترتيب الانتقال التالي **10 هاند سعودي**، وبوابة HTTPS العامة مؤجلة لما بعد 50. مرجع الاعتماد [التقرير الكامل](GAME09_HAND_PARTNER_FINAL_OFFLINE_ACCEPTANCE_20261129.md).


## ملحق اعتماد اللعبة 10 — 29 نوفمبر 2026

الهاند السعودي الفردي **10** اعتمد محليًا بعد اكتشاف وإصلاح عيب الجمود: 500 مباراة كاملة ×5 جولات، أربع مباريات عبر Chromium وأربع عبر Edge، اختبار 13 شاشة وحفظ/استعادة، فتح مجموعتين بقيمة 57 عبر الواجهة الحقيقية على المتصفحين. [GitHub Actions SUCCESS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46249711951) و[الفحص الشامل 798/798 PASS](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46249712037). **استثناء معلن:** جواكر لم تنشر قاعدة إنهاء الجولة عند تدوير المخزون ثلاث مرات، والمعالجة المحلية تنهي الجولة غير المحسومة بصفر نقاط لمنع تعليق اللعب؛ لا يُقدم هذا كبند رسمي. التفاصيل في [التقرير](GAME10_HAND_SAUDI_FINAL_OFFLINE_ACCEPTANCE_20261129.md). الإنجاز 10/50 محليًا، والتالية 11 «هاند سعودي شراكة»؛ HTTPS العام ما زال مؤجلًا.
