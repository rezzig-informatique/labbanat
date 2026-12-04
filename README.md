# لبنات (Labbanat)

**برنامج برمجة باللبنات للأطفال — عربي بالكامل، مجاني، يعمل دون إنترنت وبدون حساب.**

لبنات برنامج لتعليم البرمجة بالسحب والإفلات، مشابه لفكرة سكراتش لكنه مصمم عربياً من الأساس:
واجهة من اليمين لليسار، لبنات بأسماء عربية، ومتغيرات وقوائم بالعربية. لا يحتوي أي كود أو صور من سكراتش.

## المميزات

- **عربي أولاً:** واجهة RTL كاملة، كل اللبنات بالعربية.
- **يعمل دون إنترنت:** ملف HTML واحد فقط — افتحه في كروم وابدأ. لا تثبيت، لا حساب، لا خوادم.
- **لوحة الكود الحقيقي:** يعرض كود JavaScript الذي تولّده لبناتك لحظياً — جسر حقيقي نحو البرمجة النصية (سكراتش لا يفعل هذا).
- **منزلق سرعة التنفيذ:** بطّئ البرنامج لترى كل خطوة أثناء التنقيح.
- **نحو 60 لبنة:** أحداث (علم، مفاتيح، نقر، رسائل، تغيّر الخلفية)، تحكم (كرر، دائماً، إذا/وإلا، انتظر حتى، استنساخ كامل: أنشئ نسخة / عند البدء كنسخة / احذف النسخة)، حركة كاملة بمنطق سكراتش، مظهر (قل، فكّر، أحجام، أزياء، خلفيات، مؤثرا اللون والشبح، طبقات أمام/خلف)، صوت مولّد (نغمات وطبول بآلات)، قلم (ارسم، ختم، ألوان)، استشعار (اسأل وانتظر، الفأرة، اللمس، المسافة، المؤقت)، عمليات، متغيرات، قوائم، ولبنات مخصصة (إجراءات غير متزامنة).
- **8 أزياء مرسومة برمجياً** (روبوت، صاروخ، نجمة، فراشة، كرة، سيارة، سمكة، سهم) + رفع صورة من الجهاز كزي + **محرر رسم داخلي** (زر «ارسم زياً») لرسم زي جديد بالفرشاة والممحاة.
- **6 خلفيات** + خلفية من صورة + حفظ/فتح المشاريع كملف JSON + حفظ تلقائي + تكرار الكائنات وسحبها على المسرح.

## التشغيل

1. **ملف واحد:** افتح `dist/labbanat.html` في متصفح كروم (أو أي متصفح حديث) — يعمل فوراً.
2. **تطبيق ويندوز (exe):** حمّل النسخة الجاهزة من صفحة الإصدارات:
   - `labbanat-win7-x64.exe` — لويندوز 7 (مع SP1) وما فوق، مبني بـ Electron 22 (Chromium 108).
   - `labbanat-win10-11-x64.exe` — لويندوز 10 و11، مبني بأحدث Electron مدعوم.

## البناء من المصدر

```bash
node build.js        # ينتج dist/labbanat.html (ملف واحد، بدون أي اعتماديات)
npm test             # اختبارات المحرك والتوليد (25 + 16 اختباراً)
npm install          # لبناء نسخة سطح المكتب فقط
npm run dist         # ينتج exe محمول عبر electron-builder
```

## حدود صادقة (v0.1)

- ويندوز 7 يحتاج **SP1**؛ نسخة Win7 تستخدم Chromium 108 (قديم وغير مُحدَّث أمنياً — هذه طبيعة التوافق مع ويندوز 7).
- محرر الرسم الداخلي نقطي بسيط (فرشاة وممحاة فقط — لا أشكال ولا تحرير شعاعي)، الأصوات نغمات مولّدة فقط، لون القلم من قائمة ثابتة.
- لا توجد شاشات عرض المتغيرات على المسرح (monitors) بعد.
- المتغيرات عامة لكل الكائنات (مثل "لكل الكائنات" في سكراتش).

## الكود والترخيص

- الكود الخاص بالبرنامج: **فاتح رزيق — رزيق للإعلام الآلي (Rezzig Informatique)** — رخصة MIT (انظر LICENSE).
- محرك اللبنات: **Blockly 11.2.0** من Google — رخصة Apache-2.0 (انظر NOTICES و `src/vendor/LICENSE.apache-2.0`).

---

# Labbanat (English)

**Block-based programming for kids — fully Arabic (RTL), free, offline, no account.**

Similar in spirit to Scratch but designed Arabic-first, with a live panel showing the real
JavaScript your blocks generate, an execution-speed slider, and a single-file offline build.
Contains no Scratch code or assets.

- Run: open `dist/labbanat.html` in Chrome, or use the portable Windows exe (two builds: Win7 SP1+ via Electron 22 / Chromium 108, and Win10/11 via current Electron).
- Build: `node build.js` (no dependencies), tests: `npm test` (runtime + code-generation suites), desktop: `npm install && npm run dist`.
- Own code: MIT, by Fateh Rezzig (Rezzig Informatique). Block engine: Blockly 11.2.0 by Google, Apache-2.0 (see NOTICES).
- Honest v0.1 limits: Win7 build needs SP1 and runs an old, unpatched Chromium 108; the built-in paint editor is a simple bitmap brush/eraser (no shapes, no vector editing); sounds are synthesized tones; pen colors are a fixed palette; no stage variable monitors yet; variables are global.
