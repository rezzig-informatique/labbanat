# لبنات (Labbanat)

**برنامج برمجة باللبنات للأطفال — عربي بالكامل، مجاني، يعمل دون إنترنت وبدون حساب.**

لبنات برنامج لتعليم البرمجة بالسحب والإفلات، مشابه لفكرة سكراتش لكنه مصمم عربياً من الأساس:
واجهة من اليمين لليسار، لبنات بأسماء عربية، ومتغيرات وقوائم بالعربية. لا يحتوي أي كود أو صور من سكراتش.

## لقطات / Screenshots

| | |
|---|---|
| ![مساحة العمل / Workspace](docs/screenshots/workspace.png) | ![عدادات المتغيرات / Monitors](docs/screenshots/monitors.png) |
| ![محرر الرسم / Paint editor](docs/screenshots/paint.png) | ![أزرار اللمس / Touch gamepad](docs/screenshots/gamepad.png) |
| ![لبنات الساعة / Clock](docs/screenshots/clock.png) | ![المشاهدون / Watchers](docs/screenshots/watchers.png) |
| ![القوائم / Lists](docs/screenshots/lists.png) | ![اللبنات المخصصة / Custom blocks](docs/screenshots/customblocks.png) |
| ![النقر على المسرح / Stage click](docs/screenshots/stageclick.png) | ![خصائص الكائن / Sprite properties](docs/screenshots/spriteprop.png) |
| ![استشعار الألوان / Color sensing](docs/screenshots/colorsense.png) | |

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
- **🔍 بحث اللبنات:** خانة بحث في الأعلى — اكتب كلمة («قل»، «كرر»...) وانقر النتيجة لتُضاف اللبنة لمساحة العمل مباشرة.
- **⬇⬆ تصدير واستيراد الكائنات:** احفظ أي كائن بأزيائه (بما فيها المرسومة والمرفوعة) كملف `.sprite.json` وانقله بين المشاريع. (اللبنات لا تُصدَّر — فهي تخص مساحة العمل المشتركة.)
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

## الجديد في v1.4

- **استشعار الألوان** 🎨: «هل يلامس اللون؟» و«هل اللون يلامس اللون؟» بفحص حقيقي للبكسلات على المسرح (الخلفية + القلم + الطوابع) — أساس ألعاب المتاهات والسباقات، مثل سكراتش.
- الكائن المخفي لا يستشعر شيئاً (مثل سكراتش)، والفحص بدقة لوحة الألوان المسماة (تفاوت ±45 لكل قناة).

## الجديد في v1.3

- **لبنة «اجعل هذا الكائن قابلاً للسحب / غير قابل للسحب»** 🖐️: امنع سحب الكائن أثناء اللعب (مثل وضع السحب في سكراتش).
- **مراسل «خاصية من الكائن»**: اقرأ س، ص، الاتجاه، الحجم، رقم الزي، أو الاسم لأي كائن — أساس ألعاب التفاعل بين الكائنات (مثل مراسل سكراتش «x of Sprite»).
- **مراسل «أيام منذ عام 2000»** 📆 في فئة الاستشعار.

## الجديد في v1.2

- **حدث «عند النقر على المسرح»** 🖱️: يعمل عند النقر على أي موضع فارغ من المسرح (النقر على كائن يشغّل حدث الكائن فقط)، ويشغّل المعالج لكل كائن بسياقه — مثل سكراتش تماماً.
- **مراسل «هل زر الفأرة مضغوط؟»** في فئة الاستشعار.

## الجديد في v1.1

- **لبناتي تعمل فعلاً**: اللبنات المخصصة (الإجراءات) أصبحت غير متزامنة — يمكنك وضع «انتظر» والحلقات داخل لبنتك دون أن يتعطل البرنامج (في سكراتش هذا يعمل بلا «تشغيل دون تحديث الشاشة»).
- وسائط اللبنة تُقرأ بشكل صحيح داخلها ولا تتسرب إلى المتغيرات العامة.
- أسماء عربية متشابهة للبنات مختلفة لا تتصادم داخلياً.
- لبنات «مع إرجاع قيمة» تعمل أيضاً بشكل غير متزامن (ميزة إضافية عن سكراتش).

## الجديد في v1.0

- **القوائم كاملة** (مكافئ قوائم سكراتش): أنشئ قائمة من فئة «القوائم» فتظهر عدادتها على المسرح مباشرة.
- **9 لبنات قوائم عربية** بدلالات سكراتش (الفهرس من 1، والخارج عن المدى لا يفعل شيئاً): أضف إلى، احذف العنصر، احذف الكل، أدرج في الموضع، استبدل العنصر، العنصر رقم، موضع عنصر، طول، هل تحتوي على.
- **عداد القائمة على المسرح**: مرقّم وقابل للتمرير؛ انقر أي عنصر لتعديله، وزر + يضيف عنصراً جديداً.
- زر 🗑️ بجانب كل قائمة في لوحة العدادات يحذفها نهائياً.
- القوائم تُحفظ مع المشروع وتعمل في البحث والتصدير.

## الجديد في v0.9

- **عدادات الكائن**: من لوحة 📟 العدادات اعرض س، ص، الاتجاه، والحجم للكائن المحدد على المسرح — تتحدث لحظياً، وتُعدَّل بالنقر أو بالمنزلق (مثل مراقبات سكراتش).
- **أزرار نمط الدوران** في لوحة خصائص الكائن: دوران حر 🔄، يمين/يسار فقط ↔️، أو بلا دوران ⛔ (مثل سكراتش).
- **اختصارات لوحة المفاتيح**: Ctrl+S يحفظ المشروع كملف، وCtrl+O يفتح مشروعاً.

## الجديد في v0.8

- **لبنة «🕐 الآن»**: السنة والشهر واليوم والساعة والدقيقة والثانية ويوم الأسبوع من ساعة جهازك (مثل لبنة «الحالية» في سكراتش) — اصنع ساعة أو تقويماً بلبناتك.
- **حدث «⏰ عندما يتجاوز المؤقت»**: لبنة قبعة تُطلق برنامجها كلما تجاوز المؤقت الحد الذي تختاره (مثل سكراتش).
- زر **🧹 رتّب اللبنات** في نافذة المعلومات (ℹ️) يعيد ترتيب مساحة العمل بنقرة، ورقم الإصدار فيها صار يتحدّث تلقائياً مع كل نسخة.

## الجديد في v0.7

- **ستيك مان 🚶**: شخصية جديدة بثلاثة أزياء (وقوف + مشي ١ + مشي ٢) — أضفها من زر + وحرّكها بلبنة «الزي التالي» فتمشي بحركة حقيقية.
- **ثلاثة قوالب جديدة**: «نزهة ستيك مان» (أسهم + تحريك)، «ارسم بالأسهم» (قلم + لوحة مفاتيح)، «اقفز!» (جاذبية حقيقية بمتغير) — صار المجموع 7 قوالب.
- **لبنتا «أظهر عداد» / «اخفِ عداد»** داخل فئة المتغيرات: تحكّم في عدادات المسرح من برنامجك (مثل سكراتش).
- **📐 شبكة إحداثيات** بزر بجانب المسرح لتعلّم المحاور س/ص، و**📷 حفظ صورة المسرح** كملف PNG.

## الجديد في v0.6

- **لون قلم حر**: لبنتا «درجة اللون» (0–360) و«أحمر/أخضر/أزرق» — أي لون يمكن حسابه، وليس قائمة ثابتة.
- **عدادات بمنزلق**: زر ⇄ على أي عداد رقمي يحوّله إلى منزلق يغيّر المتغير مباشرة أثناء التشغيل، مع مدى قابل للتعديل.
- مثال رابع جديد: **🎆 ألعاب نارية** (نسخ + قلم حر الألوان + صوت).

## الجديد في v0.5

- **مدير المشاريع «🗂️ مشاريعي»**: احفظ عدداً غير محدود من المشاريع بأسمائها داخل المتصفح، وافتحها أو احذفها بنقرة — بجانب التصدير/الفتح كملفات.
- **مبدّل الخلفيات «🖼️»**: زر بجانب المسرح يغيّر خلفية المسرح فوراً (سماء، ليل، شبكة، رمال، عشب، أبيض، وخلفياتك المرسومة) دون لبنات.
- إصلاح: زر «🔊 الأصوات» كان لا يفتح لوحة التسجيل في v0.3/v0.4 عند أول نقرة.

## حدود صادقة (v1.4)

- المشاريع المحفوظة في «مشاريعي» تُخزَّن في متصفح الجهاز نفسه: تبقى بعد إغلاق المتصفح، لكنها خاصة بهذا المتصفح/الجهاز وتُفقد إذا مسحت بيانات الموقع — للأرشفة الدائمة استخدم «💾 حفظ» لتنزيل الملف.

- ويندوز 7 يحتاج **SP1**؛ نسخة Win7 تستخدم Chromium 108 (قديم وغير مُحدَّث أمنياً — هذه طبيعة التوافق مع ويندوز 7).
- محرر الرسم الداخلي نقطي بسيط (لا أشكال معقدة ولا تحرير شعاعي).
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
- v1.4 adds real pixel-level color sensing: "touching color?" and "color touching color?" reporters that scan the actual stage (backdrop + pen + stamps). Hidden sprites sense nothing (Scratch parity). Colors come from a named palette matched with ±45 per-channel tolerance, since this Blockly build has no color-picker field.
- v1.3 adds a drag-mode block (make this sprite draggable / not draggable), a sprite-property reporter (x, y, direction, size, costume number, name of any sprite), and a days-since-2000 reporter.
- v1.2 adds the "when stage clicked" event hat (empty-area clicks only, handler runs per sprite with its own context, exact Scratch semantics) and a "mouse down?" boolean reporter.
- v1.1 makes custom blocks (procedures) truly usable: definitions compile to async functions and calls await them, so انتظر (wait) and loops work inside a custom block without freezing or breaking the program. Procedure arguments resolve correctly and never leak into global variables, and look-alike Arabic names cannot collide internally. Procedures with return values work async too (a bonus over Scratch).
- v1.0 adds full Scratch-style lists: a القوائم category with a create-list button, 9 Arabic list blocks with Scratch semantics (1-based indexes, out-of-range no-ops), a scrollable numbered stage watcher whose items you can edit in place (plus an append row), list deletion from the monitors panel, and list persistence in saved projects.
- v0.9 adds: stage watchers for the selected sprite's x, y, direction and size (like Scratch's reporter watches; editable, slider-capable), rotation-style buttons in the sprite panel, and Ctrl+S / Ctrl+O shortcuts.
- v0.8 adds: a "now" sensing block (year/month/day/hour/minute/second/weekday from the device clock, like Scratch's "current"), a "when timer exceeds N" event hat (like Scratch's), and a one-click workspace cleanup button; the about dialog now shows the real version automatically.
- v0.7 adds: a Stickman character with 3 walking-frame costumes, 3 new starter templates (7 total: stickman walk, draw-with-arrows, jump physics), show/hide variable monitor blocks in the Variables category, a coordinate-grid overlay toggle, and saving the stage as a PNG image.
- v0.6 adds: free pen colors (hue 0-360 and R/G/B blocks), slider mode for numeric stage monitors (editable range), and a 4th example (fireworks: clones + free pen colors + sound).
- v0.5 adds: a named projects manager (save/open/delete inside the browser, alongside file export) and a manual backdrop switcher button on the stage. Fixed: the sounds/record panel did not open on first click in v0.3/v0.4. Honest v0.5 limit: browser-stored projects are per browser/device and are lost if site data is cleared; use file export for permanent archives.
- v0.4 adds: block search (type and click to insert) and sprite export/import as .sprite.json files (costumes included, scripts excluded).
- v0.3 adds: a 8-sound built-in library (programmatically synthesized) + volume blocks, microphone recording saved inside the project, on-stage touch gamepad (arrows + action) so games work on phones without a keyboard, backdrop painting in the paint editor, and a guided tour.
- Honest v0.3 limits: Win7 build needs SP1 and runs an old, unpatched Chromium 108; the paint editor is a simple bitmap editor (no vector layers); built-in sounds are simple synthesized effects; recordings need mic permission and grow the project file; the gamepad covers arrows + space only; variables are global; on touch devices, keyboard-event blocks need a physical keyboard and sound starts after the first tap (browser policy).
