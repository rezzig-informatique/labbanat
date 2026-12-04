# لبنات (Labbanat)

**برنامج برمجة باللبنات للأطفال — عربي بالكامل، مجاني، يعمل دون إنترنت وبدون حساب.**

لبنات برنامج لتعليم البرمجة بالسحب والإفلات، مشابه لفكرة سكراتش لكنه مصمم عربياً من الأساس:
واجهة من اليمين لليسار، لبنات بأسماء عربية، ومتغيرات وقوائم بالعربية. لا يحتوي أي كود أو صور من سكراتش.

## لقطات الشاشة / Screenshots

| | |
|---|---|
| ![مساحة العمل — لبنات عربية ومسرح / Workspace: Arabic blocks and stage](docs/screenshots/workspace.png) | ![عدادات المتغيرات على المسرح / Variable monitors on stage](docs/screenshots/monitors.png) |
| ![محرر الرسم الداخلي / Built-in paint editor](docs/screenshots/paint.png) | ![أزرار اللمس للألعاب على الهاتف / Touch gamepad for phones](docs/screenshots/gamepad.png) |

## المميزات

- **عربي أولاً:** واجهة RTL كاملة، كل اللبنات بالعربية.
- **يعمل دون إنترنت:** ملف HTML واحد فقط — افتحه في كروم وابدأ. لا تثبيت، لا حساب، لا خوادم.
- **لوحة الكود الحقيقي:** يعرض كود JavaScript الذي تولّده لبناتك لحظياً — جسر حقيقي نحو البرمجة النصية (سكراتش لا يفعل هذا).
- **منزلق سرعة التنفيذ:** بطّئ البرنامج لترى كل خطوة أثناء التنقيح.
- **نحو 75 لبنة:** أحداث (علم، مفاتيح، نقر، رسائل، تغيّر الخلفية)، تحكم (كرر، دائماً، إذا/وإلا، انتظر حتى، استنساخ كامل: أنشئ نسخة / عند البدء كنسخة / احذف النسخة)، حركة كاملة بمنطق سكراتش، مظهر (قل، فكّر، أحجام، أزياء، خلفيات، مؤثرا اللون والشبح، طبقات أمام/خلف، رقم الزي/الخلفية/الحجم)، صوت (نغمات وطبول بآلات + **مكتبة 8 أصوات جاهزة مولّدة برمجياً** + شدة الصوت + إيقاف الكل)، قلم (ارسم، ختم، ألوان)، استشعار (اسأل وانتظر، الفأرة، اللمس، المسافة، المؤقت)، عمليات، متغيرات، قوائم، ولبنات مخصصة (إجراءات غير متزامنة).
- **📟 عدادات على المسرح:** أظهر أي متغير أو قائمة فوق المسرح، اسحب العداد حيث تريد، وعدّل قيمته بالنقر — تُحفظ مع المشروع.
- **📚 مشاريع أمثلة:** ثلاثة مشاريع جاهزة للتعلم (مربع بالقلم، فراشات بالنسخ، لعبة إمساك كرة).
- **8 أزياء مرسومة برمجياً** (روبوت، صاروخ، نجمة، فراشة، كرة، سيارة، سمكة، سهم) + رفع صورة من الجهاز كزي + **محرر رسم داخلي** (فرشاة، ممحاة، خط، مستطيل، دائرة، تعبئة، لون حر، تراجع) مع تحرير الأزياء الموجودة.
- **6 خلفيات** + خلفية من صورة + **رسم خلفية خاصة بك في محرر الرسم** + حفظ/فتح المشاريع كملف JSON (تُحفظ الصور داخله) + حفظ تلقائي مع نسخة احتياطية + تكرار الكائنات وسحبها على المسرح.
- **واجهة لمسية:** تعمل على الهواتف والألواح (أندرويد) — سحب اللبنات والكائنات باللمس، تقريب بإصبعين في منطقة اللبنات، وتخطيط متجاوب للشاشات الصغيرة.
- **🎮 أزرار لمس على المسرح:** زر 🎮 (أو لبنة «أظهر أزرار اللمس») يُظهر أسهماً وزرّ أكشن تعمل مثل لوحة المفاتيح — تلعب الألعاب على الهاتف دون لوحة مفاتيح.
- **🎙️ سجّل صوتك:** زر «🔊 الأصوات» يسجّل صوتك بالميكروفون ويحفظه داخل المشروع، ويظهر تلقائياً في لبنات «شغّل الصوت».
- **🎓 جولة تعليمية:** زر ℹ️ ثم «جولة تعليمية» — شرح تفاعلي لكل جزء في البرنامج خطوة بخطوة.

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

## حدود صادقة (v0.3)

- ويندوز 7 يحتاج **SP1**؛ نسخة Win7 تستخدم Chromium 108 (قديم وغير مُحدَّث أمنياً — هذه طبيعة التوافق مع ويندوز 7).
- محرر الرسم الداخلي نقطي بسيط (لا أشكال معقدة ولا تحرير شعاعي)، لون القلم من قائمة ثابتة.
- الأصوات الجاهزة مولّدة برمجياً (لا ملفات صوتية) — جودتها بسيطة مقارنة بمكتبات صوتية احترافية. تسجيل الصوت يحتاج إذن الميكروفون، وتُحفظ التسجيلات داخل ملف المشروع (مشاريع كثيرة التسجيلات = ملف أكبر).
- أزرار اللمس تغطي الأسهم ومسافة؛ بقية لبنات المفاتيح (مثل «دخول») تحتاج لوحة مفاتيح حقيقية.
- المتغيرات عامة لكل الكائنات (مثل "لكل الكائنات" في سكراتش).
- على اللمس: لبنات لوحة المفاتيح (عند ضغط مفتاح...) تحتاج لوحة مفاتيح فعلية؛ الصوت يبدأ بعد أول لمسة (سياسة المتصفحات).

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
- v0.3 adds: a 8-sound built-in library (programmatically synthesized) + volume blocks, microphone recording saved inside the project, on-stage touch gamepad (arrows + action) so games work on phones without a keyboard, backdrop painting in the paint editor, and a guided tour.
- Honest v0.3 limits: Win7 build needs SP1 and runs an old, unpatched Chromium 108; the paint editor is a simple bitmap editor (no vector layers); built-in sounds are simple synthesized effects; recordings need mic permission and grow the project file; the gamepad covers arrows + space only; pen colors are a fixed palette; variables are global; on touch devices, keyboard-event blocks need a physical keyboard and sound starts after the first tap (browser policy).
