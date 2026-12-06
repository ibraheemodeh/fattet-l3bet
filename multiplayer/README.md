# فتّة لعبت — نسخة غرف شبكية قابلة للتجربة (الألعاب 01–04)

> **تنبيه صريح:** هذا سيرفر شبكة فعلي بنمط MVP وليس بعد خدمة عامة بمستوى جواكر. لا تعني اختبارات اللعب الحالية اعتمادًا شاملًا للألعاب الأربع. اللعبة 05 محظورة حتى نجاح البوابة [#40](https://github.com/ibraheemodeh/fattet-l3bet/issues/40).

## تشغيل محلي على Windows أو macOS أو Linux

تحتاج Node.js 22 أو أحدث ونسخة المستودع:

```sh
npm run start:network
```

بعدها افتح `http://127.0.0.1:8787` في المتصفح. أنشئ غرفة لإحدى الألعاب الأربع. يمكن تجربة شخص واحد مع ثلاثة بوتات، أو مشاركة رمز الدعوة مع ثلاثة أشخاص على نفس السيرفر. كل شخص يحصل على مقعد ورمز دخول مختلف. يمكنك الرجوع للغرفة من نفس المتصفح بعد إعادة فتح الصفحة.

السيرفر **لا يُستضاف على GitHub Pages** لأن GitHub Pages يستضيف HTML ثابتًا فقط. لفتح الغرف عبر الإنترنت تحتاج خادم Node فعلي واتصال HTTPS.

## حفظ الغرف أثناء إعادة تشغيل السيرفر (نسخة واحدة)

الغرف افتراضيًا في ذاكرة السيرفر فقط. لتفعيل checkpoint محلي مشفّر بالاتصال وليس في الملف، اضبط مسارًا محميًا للملف `ROOMS_FILE`. على Windows PowerShell:

```powershell
$env:ROOMS_FILE=".data/rooms.json"
npm run start:network
```

يُكتب الملف بصلاحية مقيدة (0600 على أنظمة Unix) ويحتوي حالة اللعب ورموز المقعد **الحساسة**؛ لا تنشره في GitHub ولا تشاركه مع أحد. إضافة `.data/` إلى `.gitignore` تمنع حفظه بالخطأ. لم يتم اعتماد آلية قاعدة بيانات متعددة النسخ حتى الآن.

## Docker وتهيئة مبدئية لخادم HTTPS

```sh
docker compose -f compose.multiplayer.yml up --build -d
curl http://127.0.0.1:8787/api/health
```

ملف Compose يربط المنفذ فقط على `127.0.0.1` ويستعمل volume لحفظ الغرف وصلاحيات Docker محدودة. لتمكين الإنترنت، ضع **reverse proxy يدعم HTTPS** مثل Nginx أو Caddy أمام `127.0.0.1:8787` مع نطاق وشهادة TLS. **لا تفتح المنفذ 8787 مباشرة للإنترنت بدون HTTPS**. هذا إعداد تجريبي؛ قبل خدمة عامة يجب اعتماد قاعدة بيانات مشتركة وتحديد معدلات الطلب ومراقبة واتفاقية الانقطاع والتوسع.

## الاختبارات التي يمكن تشغيلها

```sh
npm run test:network
node --test test/network-four-games-complete-matches.test.cjs test/network-room-restart-persistence.test.cjs
npm test
```

بعد تثبيت Python Playwright/Chromium وتشغيل السيرفر:

```sh
python scripts/qa/four_games_two_browser_network.py
python scripts/qa/four_games_four_browser_network.py
```

راجع [نتائج CI الشبكي](https://github.com/ibraheemodeh/fattet-l3bet/actions/workflows/network-four-games-acceptance.yml) و[بوابة الاعتماد الصارمة](../docs/BLOCK_GAME05_FULL_DUAL_MODE_ACCEPTANCE_20261129.md). يجب الاعتماد النهائي **لأربع ألعاب في نمطي الكمبيوتر والشبكة** قبل البدء بأي عمل على الخامسة.

## المراجع الرسمية للقواعد (لا تعتمد على نسخ الكود/الرسومات)

- [طرنيب](https://blog.jawaker.com/tarneeb-rules/)
- [طرنيب سوري 41](https://blog.jawaker.com/tarneeb-syrian41-rules/)
- [400](https://blog.jawaker.com/tarneeb400-rules/)
- [تركس كمبلكس](https://blog.jawaker.com/trix-complex-rules/)
- [التدبيل المغلق](https://blog.jawaker.com/en/closed-doubling-en/)

يجب أن يظل المشروع مستقلًا بكوده وتصميمه، مع استخدام القواعد المنشورة فقط كمرجع.
