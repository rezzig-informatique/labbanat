/*
 * لبنات (Labbanat) — تعريف اللبنات العربية ومولّدات الشيفرة
 * كود خاص: فاتح رزيق — رزيق للإعلام الآلي (Rezzig Informatique) — الترخيص: MIT
 * يعتمد على Blockly (Apache-2.0) لمحرك اللبنات فقط؛ اللبنات والمولدات هنا كود خاص.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LabbanatBlocks = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  const C = {
    events: '#f59e0b', control: '#f97316', motion: '#3b82f6', looks: '#a855f7',
    sound: '#ec4899', pen: '#10b981', sensing: '#06b6d4'
  };

  const KEY_OPTS = [
    ['أي مفتاح', 'any'], ['مسافة', 'Space'], ['سهم للأعلى', 'ArrowUp'],
    ['سهم للأسفل', 'ArrowDown'], ['سهم لليمين', 'ArrowRight'], ['سهم لليسار', 'ArrowLeft'],
    ['دخول', 'Enter']
  ];

  const SEARCH = [];

  function defineBlocks(Blockly, rt) {

    function spriteOpts() {
      const opts = [['مؤشر الفأرة', 'mouse'], ['موضع عشوائي', 'random']];
      (rt ? rt.sprites : []).forEach(function (s) { opts.push([s.name, s.name]); });
      return opts.length > 2 ? opts : [['مؤشر الفأرة', 'mouse'], ['موضع عشوائي', 'random']];
    }
    function costumeOpts() {
      const built = [['روبوت', 'robot'], ['صاروخ', 'rocket'], ['نجمة', 'star'], ['فراشة', 'butterfly'],
        ['كرة', 'ball'], ['سيارة', 'car'], ['سمكة', 'fish'], ['سهم', 'arrow']];
      const extra = [];
      (rt ? rt.sprites : []).forEach(function (s) {
        s.costumes.forEach(function (c) {
          if (c.indexOf('img:') === 0 && !extra.some(function (e) { return e[1] === c; }))
            extra.push([c.slice(4), c]);
        });
      });
      return built.concat(extra);
    }
    function backdropOpts() {
      const names = { sky: 'سماء', night: 'ليل', grid: 'شبكة', sand: 'رمال', grass: 'عشب', white: 'أبيض' };
      return (rt ? rt.backdrops : ['sky', 'night', 'grid', 'sand', 'grass', 'white'])
        .map(function (b) { return [names[b] || b, b]; });
    }
    function soundOpts() {
      const built = [['نقرة', 'pop'], ['عملة', 'coin'], ['قفزة', 'jump'], ['ليزر', 'laser'],
        ['جرس', 'bell'], ['مواء', 'meow'], ['رشّة ماء', 'splash'], ['انفجار', 'boom']];
      const rec = [];
      if (rt && rt.soundsData) Object.keys(rt.soundsData).forEach(function (n) { rec.push([n, 'rec:' + n]); });
      return built.concat(rec);
    }
    function cloneOpts() {
      const opts = [['نفسي', 'myself']];
      (rt ? rt.sprites : []).forEach(function (s) { opts.push([s.name, s.name]); });
      return opts;
    }
    function touchOpts() {
      const opts = [['مؤشر الفأرة', 'mouse'], ['الحافة', 'edge']];
      (rt ? rt.sprites : []).forEach(function (s) { opts.push([s.name, s.name]); });
      return opts;
    }

    const json = [];
    function hat(type, msg, color, args) {
      json.push({ type: type, message0: msg, args0: args || [], nextStatement: true, colour: color });
    }
    function stack(type, msg, color, args) {
      json.push({ type: type, message0: msg, args0: args || [], previousStatement: true, nextStatement: true, colour: color });
    }
    function val(type, msg, color, args, check) {
      json.push({ type: type, message0: msg, args0: args || [], output: check || null, colour: color });
    }
    const N = function (name) { return { type: 'input_value', name: name, check: 'Number' }; };
    const T = function (name) { return { type: 'input_value', name: name }; };
    const B = function (name) { return { type: 'input_value', name: name, check: 'Boolean' }; };
    const DUMMY = function () { return { type: 'input_dummy' }; };

    // ===== الأحداث =====
    hat('lb_flag', '🚩 عند النقر على العلم %1 %2', C.events, [DUMMY(), { type: 'input_statement', name: 'DO' }]);
    hat('lb_key', '⌨️ عند ضغط مفتاح %1 %2 %3', C.events,
      [{ type: 'field_dropdown', name: 'KEY', options: KEY_OPTS }, DUMMY(), { type: 'input_statement', name: 'DO' }]);
    hat('lb_click', '🖱️ عند النقر على هذا الكائن %1 %2', C.events, [DUMMY(), { type: 'input_statement', name: 'DO' }]);
    hat('lb_stage_click', '🖱️ عند النقر على المسرح %1 %2', C.events, [DUMMY(), { type: 'input_statement', name: 'DO' }]);
    hat('lb_recv', '📢 عند استلام رسالة %1 %2 %3', C.events,
      [{ type: 'field_input', name: 'MSG', text: 'رسالة' }, DUMMY(), { type: 'input_statement', name: 'DO' }]);
    stack('lb_send', '📢 أرسل رسالة %1', C.events, [{ type: 'field_input', name: 'MSG', text: 'رسالة' }]);
    stack('lb_send_wait', '📢 أرسل رسالة %1 وانتظر', C.events, [{ type: 'field_input', name: 'MSG', text: 'رسالة' }]);

    // ===== التحكم =====
    stack('lb_wait', '⏱️ انتظر %1 ثانية', C.control, [N('SECS')]);
    json.push({ type: 'lb_repeat', message0: '🔁 كرر %1 مرة %2 %3', args0: [N('TIMES'), DUMMY(), { type: 'input_statement', name: 'DO' }], previousStatement: true, nextStatement: true, colour: C.control });
    json.push({ type: 'lb_forever', message0: '♾️ كرر دائماً %1 %2', args0: [DUMMY(), { type: 'input_statement', name: 'DO' }], previousStatement: true, nextStatement: true, colour: C.control });
    json.push({ type: 'lb_if', message0: '❓ إذا %1 %2 %3', args0: [B('COND'), DUMMY(), { type: 'input_statement', name: 'DO' }], previousStatement: true, nextStatement: true, colour: C.control });
    json.push({ type: 'lb_ifelse', message0: '❓ إذا %1 %2 %3 وإلا %4 %5', args0: [B('COND'), DUMMY(), { type: 'input_statement', name: 'DO' }, DUMMY(), { type: 'input_statement', name: 'ELSE' }], previousStatement: true, nextStatement: true, colour: C.control });
    json.push({ type: 'lb_repeat_until', message0: '🔁 كرر حتى %1 %2 %3', args0: [B('COND'), DUMMY(), { type: 'input_statement', name: 'DO' }], previousStatement: true, nextStatement: true, colour: C.control });
    stack('lb_wait_until', '⏱️ انتظر حتى %1', C.control, [B('COND')]);
    stack('lb_stop', '🛑 أوقف %1', C.control, [{ type: 'field_dropdown', name: 'WHAT', options: [['هذا البرنامج', 'this'], ['كل البرامج', 'all']] }]);

    // ===== الحركة =====
    stack('lb_move', '👣 تحرك %1 خطوة', C.motion, [N('STEPS')]);
    stack('lb_turn_r', '↩️ أدر لليمين %1 درجة', C.motion, [N('DEG')]);
    stack('lb_turn_l', '↪️ أدر لليسار %1 درجة', C.motion, [N('DEG')]);
    stack('lb_goto', '📍 اذهب إلى س %1 ص %2', C.motion, [N('X'), N('Y')]);
    stack('lb_goto_target', '📍 اذهب إلى %1', C.motion, [{ type: 'field_dropdown', name: 'TARGET', options: spriteOpts }]);
    stack('lb_glide', '🪂 انزلق %1 ثانية إلى س %2 ص %3', C.motion, [N('SECS'), N('X'), N('Y')]);
    stack('lb_point', '🧭 اتجه %1 درجة', C.motion, [N('DEG')]);
    stack('lb_point_towards', '🧭 اتجه نحو %1', C.motion, [{ type: 'field_dropdown', name: 'TARGET', options: spriteOpts }]);
    stack('lb_change_x', 'غيّر س بمقدار %1', C.motion, [N('DX')]);
    stack('lb_set_x', 'اجعل س = %1', C.motion, [N('X')]);
    stack('lb_change_y', 'غيّر ص بمقدار %1', C.motion, [N('DY')]);
    stack('lb_set_y', 'اجعل ص = %1', C.motion, [N('Y')]);
    stack('lb_bounce', '🏀 ارتد عند الحافة', C.motion);
    stack('lb_rot_style', 'نمط الدوران %1', C.motion, [{ type: 'field_dropdown', name: 'STYLE', options: [['حر', 'all'], ['يمين-يسار', 'leftright'], ['بدون دوران', 'none']] }]);
    val('lb_x', 'موضع س', C.motion, [], 'Number');
    val('lb_y', 'موضع ص', C.motion, [], 'Number');
    val('lb_dir', 'الاتجاه', C.motion, [], 'Number');

    // ===== المظهر =====
    stack('lb_say', '💬 قل %1', C.looks, [T('TEXT')]);
    stack('lb_say_secs', '💬 قل %1 لمدة %2 ثانية', C.looks, [T('TEXT'), N('SECS')]);
    stack('lb_think', '💭 فكّر %1', C.looks, [T('TEXT')]);
    stack('lb_think_secs', '💭 فكّر %1 لمدة %2 ثانية', C.looks, [T('TEXT'), N('SECS')]);
    stack('lb_show', '👁️ أظهر', C.looks);
    stack('lb_hide', '🚫 اخفِ', C.looks);
    stack('lb_change_size', 'غيّر الحجم بمقدار %1', C.looks, [N('D')]);
    stack('lb_set_size', 'اجعل الحجم %1 ٪', C.looks, [N('V')]);
    stack('lb_set_costume', '🎭 بدّل الزي إلى %1', C.looks, [{ type: 'field_dropdown', name: 'COSTUME', options: costumeOpts }]);
    stack('lb_next_costume', '🎭 الزي التالي', C.looks);
    stack('lb_set_backdrop', '🖼️ بدّل الخلفية إلى %1', C.looks, [{ type: 'field_dropdown', name: 'BACKDROP', options: backdropOpts }]);
    stack('lb_next_backdrop', '🖼️ الخلفية التالية', C.looks);
    val('lb_costume_num', 'رقم الزي', C.looks, [], 'Number');
    val('lb_backdrop_num', 'رقم الخلفية', C.looks, [], 'Number');
    val('lb_size', 'الحجم', C.looks, [], 'Number');

    // ===== الصوت =====
    stack('lb_tone', '🎵 شغّل نغمة بتردد %1 بآلة %2 لمدة %3 ثانية', C.sound,
      [N('FREQ'), { type: 'field_dropdown', name: 'INST', options: [['بيانو', 'sine'], ['ناي', 'triangle'], ['كمنجة', 'sawtooth'], ['إيقاع', 'square']] }, N('SECS')]);
    stack('lb_drum', '🥁 اضرب طبلة %1 لمدة %2 ثانية', C.sound,
      [{ type: 'field_dropdown', name: 'KIND', options: [['خفيفة', 'tick'], ['قوية', 'boom'], ['جرس', 'bell']] }, N('SECS')]);
    stack('lb_sound_play', '🔊 شغّل الصوت %1', C.sound, [{ type: 'field_dropdown', name: 'SND', options: soundOpts }]);
    stack('lb_sound_play_wait', '🔊 شغّل الصوت %1 حتى نهايته', C.sound, [{ type: 'field_dropdown', name: 'SND', options: soundOpts }]);
    stack('lb_stop_sounds', '🔇 أوقف كل الأصوات', C.sound);
    stack('lb_set_volume', '🔉 اجعل شدة الصوت %1 ٪', C.sound, [N('VOL')]);
    stack('lb_change_volume', '🔉 غيّر شدة الصوت بمقدار %1', C.sound, [N('DV')]);
    val('lb_volume', 'شدة الصوت', C.sound, [], 'Number');

    // ===== القلم =====
    stack('lb_pen_down', '🖊️ أنزل القلم', C.pen);
    stack('lb_pen_up', '🖊️ ارفع القلم', C.pen);
    stack('lb_pen_color', '🎨 لون القلم %1', C.pen, [{ type: 'field_dropdown', name: 'COLOR', options: [
      ['أحمر', '#ef4444'], ['أخضر', '#22c55e'], ['أزرق', '#3b82f6'], ['أصفر', '#eab308'],
      ['برتقالي', '#f97316'], ['بنفسجي', '#a855f7'], ['وردي', '#ec4899'], ['بني', '#92400e'],
      ['أسود', '#000000'], ['أبيض', '#ffffff']
    ] }]);
    stack('lb_pen_size', '📏 حجم القلم %1', C.pen, [N('SIZE')]);
    stack('lb_pen_hue', '🌈 لون القلم درجة اللون %1', C.pen, [N('H')]);
    stack('lb_pen_rgb', '🎛️ لون القلم أحمر %1 أخضر %2 أزرق %3', C.pen, [N('R'), N('G'), N('B')]);
    stack('lb_stamp', '🖼️ ختم', C.pen);
    stack('lb_clear', '🧽 امسح كل الرسوم', C.pen);

    // ===== المؤثرات والطبقات والنسخ =====
    hat('lb_backdrop_event', '🖼️ عند تبديل الخلفية إلى %1 %2 %3', C.events,
      [{ type: 'field_dropdown', name: 'BACKDROP', options: backdropOpts }, DUMMY(), { type: 'input_statement', name: 'DO' }]);
    stack('lb_effect_change', '✨ غيّر مؤثر %1 بمقدار %2', C.looks,
      [{ type: 'field_dropdown', name: 'FX', options: [['اللون', 'color'], ['الشفافية', 'ghost']] }, N('D')]);
    stack('lb_effect_set', '✨ اجعل مؤثر %1 = %2', C.looks,
      [{ type: 'field_dropdown', name: 'FX', options: [['اللون', 'color'], ['الشفافية', 'ghost']] }, N('V')]);
    stack('lb_effect_clear', '✨ امسح المؤثرات', C.looks);
    stack('lb_layer', '📚 اذهب إلى %1', C.looks,
      [{ type: 'field_dropdown', name: 'WHERE', options: [['المقدمة', 'front'], ['الخلف', 'back']] }]);
    stack('lb_clone', '👥 أنشئ نسخة من %1', C.control, [{ type: 'field_dropdown', name: 'TARGET', options: cloneOpts }]);
    hat('lb_clone_start', '👥 عند البدء كنسخة %1 %2', C.control, [DUMMY(), { type: 'input_statement', name: 'DO' }]);
    stack('lb_delete_clone', '👥 احذف هذه النسخة', C.control);

    // ===== الاستشعار =====
    stack('lb_ask', '❓ اسأل %1 وانتظر', C.sensing, [T('Q')]);
    val('lb_answer', 'الإجابة', C.sensing, [], 'String');
    val('lb_mouse_down', 'هل زر الفأرة مضغوط؟', C.sensing, [], 'Boolean');
    stack('lb_drag_mode', '🖐️ اجعل هذا الكائن %1', C.motion, [{ type: 'field_dropdown', name: 'MODE', options: [['قابلاً للسحب', 'drag'], ['غير قابل للسحب', 'nodrag']] }]);
    val('lb_days2000', '📆 أيام منذ عام 2000', C.sensing, [], 'Number');
    const SENSOR_COLORS = [
      ['أحمر', '#ef4444'], ['أخضر', '#22c55e'], ['أزرق', '#3b82f6'], ['أصفر', '#eab308'],
      ['برتقالي', '#f97316'], ['بنفسجي', '#a855f7'], ['وردي', '#ec4899'], ['بني', '#92400e'],
      ['أبيض', '#ffffff'], ['أسود', '#000000'], ['رمادي', '#94a3b8']
    ];
    val('lb_touching_color', '🎨 هل يلامس اللون %1؟', C.sensing, [{ type: 'field_dropdown', name: 'COLOR', options: SENSOR_COLORS }], 'Boolean');
    val('lb_color_touching', '🎨 هل اللون %1 يلامس اللون %2؟', C.sensing,
      [{ type: 'field_dropdown', name: 'COLOR', options: SENSOR_COLORS },
       { type: 'field_dropdown', name: 'COLOR2', options: SENSOR_COLORS }], 'Boolean');
    val('lb_sprite_prop', '%1 من الكائن %2', C.sensing,
      [{ type: 'field_dropdown', name: 'PROP', options: [['س', 'x'], ['ص', 'y'], ['الاتجاه', 'dir'], ['الحجم', 'size'], ['رقم الزي', 'costume'], ['الاسم', 'name']] },
       { type: 'field_dropdown', name: 'TARGET', options: spriteOpts }]);
    val('lb_mouse_x', 'س للفأرة', C.sensing, [], 'Number');
    val('lb_mouse_y', 'ص للفأرة', C.sensing, [], 'Number');
    val('lb_loudness', '🎙️ شدة الصوت', C.sensing, [], 'Number');
    val('lb_key_pressed', 'المفتاح %1 مضغوط؟', C.sensing, [{ type: 'field_dropdown', name: 'KEY', options: KEY_OPTS }], 'Boolean');
    val('lb_touching', 'يلامس %1 ؟', C.sensing, [{ type: 'field_dropdown', name: 'TARGET', options: touchOpts }], 'Boolean');
    val('lb_distance', 'المسافة إلى %1', C.sensing, [{ type: 'field_dropdown', name: 'TARGET', options: touchOpts }], 'Number');
    val('lb_timer', 'المؤقت', C.sensing, [], 'Number');
    stack('lb_reset_timer', '⏲️ صفّر المؤقت', C.sensing);
    val('lb_current', '🕐 الآن: %1', C.sensing, [{ type: 'field_dropdown', name: 'PART', options: [
      ['السنة', 'year'], ['الشهر', 'month'], ['اليوم', 'day'], ['الساعة', 'hour'],
      ['الدقيقة', 'minute'], ['الثانية', 'second'], ['يوم الأسبوع', 'weekday']
    ] }], 'Number');
    hat('lb_when_timer', '⏰ عندما يتجاوز المؤقت %1 %2 %3', C.events,
      [N('SECS'), DUMMY(), { type: 'input_statement', name: 'DO' }]);
    hat('lb_when_loudness', '🎙️ عندما تتجاوز شدة الصوت %1 %2 %3', C.events,
      [N('LEVEL', 10), DUMMY(), { type: 'input_statement', name: 'DO' }]);
    // إظهار/إخفاء عدادات المتغيرات (تُضاف لفئة المتغيرات ديناميكياً من التطبيق)
    stack('lb_show_monitor', '👁️ أظهر عداد %1', '#ef4444', [{ type: 'field_variable', name: 'VAR' }]);
    stack('lb_hide_monitor', '🚫 اخفِ عداد %1', '#ef4444', [{ type: 'field_variable', name: 'VAR' }]);

    // ===== القوائم (أسلوب سكراتش: لبنات عربية مخصصة) =====
    const LISTVAR = function () { return { type: 'field_variable', name: 'LIST', variableTypes: ['list'], defaultType: 'list' }; };
    stack('lb_list_add', '📥 أضف %1 إلى %2', '#8b5cf6', [T('VALUE'), LISTVAR()]);
    stack('lb_list_delete', '🗑️ احذف العنصر %1 من %2', '#8b5cf6', [N('NUM'), LISTVAR()]);
    stack('lb_list_delete_all', '🧹 احذف كل عناصر %1', '#8b5cf6', [LISTVAR()]);
    stack('lb_list_insert', '📥 أدرج %1 في الموضع %2 من %3', '#8b5cf6', [T('VALUE'), N('NUM'), LISTVAR()]);
    stack('lb_list_replace', '✏️ استبدل العنصر %1 من %2 بـ %3', '#8b5cf6', [N('NUM'), LISTVAR(), T('VALUE')]);
    val('lb_list_item', '🔢 العنصر %1 من %2', '#8b5cf6', [N('NUM'), LISTVAR()]);
    val('lb_list_index', '🔎 موضع %1 في %2', '#8b5cf6', [T('VALUE'), LISTVAR()]);
    val('lb_list_length', '📏 طول %1', '#8b5cf6', [LISTVAR()], 'Number');
    val('lb_list_contains', '❓ هل %1 تحتوي على %2؟', '#8b5cf6', [LISTVAR(), T('VALUE')], 'Boolean');
    stack('lb_pad_show', '🎮 أظهر أزرار اللمس على المسرح', C.sensing);
    stack('lb_pad_hide', '🎮 أخفِ أزرار اللمس', C.sensing);

    Blockly.defineBlocksWithJsonArray(json);
    // فهرس بحث اللبنات: نوع + نص عربي مبسّط (تستخدمه خانة البحث في الواجهة)
    SEARCH.length = 0;
    json.forEach(function (j) {
      SEARCH.push({
        type: j.type,
        text: String(j.message0 || '').replace(/%\d+/g, ' ').replace(/\s+/g, ' ').trim(),
        colour: j.colour
      });
    });

    // ===== المولدات =====
    const jg = Blockly.JavaScript || (typeof javascript !== 'undefined' ? javascript.javascriptGenerator : null);
    const F = jg.forBlock;
    const ORDER_NONE = 0, ORDER_ATOMIC = 99;
    const st = function (b, n) { return jg.statementToCode(b, n); };
    // القبعات: ابتلاع سلسلة «التالي» داخل الجسم حتى لا تخرج كوداً عاماً بلا __s
    const HAT_TYPES = ['lb_flag', 'lb_key', 'lb_click', 'lb_stage_click', 'lb_recv', 'lb_backdrop_event', 'lb_clone_start', 'lb_when_timer', 'lb_when_loudness'];
    const nxt = function (b) {
      const nb = b.nextConnection && b.nextConnection.targetBlock();
      return nb ? jg.blockToCode(nb) : '';
    };
    const origScrub = jg.scrub_.bind(jg);
    jg.scrub_ = function (blk, code, only) {
      if (blk && HAT_TYPES.indexOf(blk.type) >= 0) return code;
      return origScrub(blk, code, only);
    };
    const v = function (b, n) { return jg.valueToCode(b, n, ORDER_NONE) || '0'; };
    const vs = function (b, n) { const c = jg.valueToCode(b, n, ORDER_NONE); return c === '' ? "''" : c; };

    F['lb_flag'] = function (b) { return "__rt.on('flag', async function(__s) {\n" + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_key'] = function (b) { return "__rt.on('key:" + b.getFieldValue('KEY') + "', async function(__s) {\n" + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_click'] = function (b) { return "__rt.on('click', async function(__s) {\n" + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_stage_click'] = function (b) { return "__rt.on('stageclick', async function(__s) {\n" + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_recv'] = function (b) { return '__rt.on(' + JSON.stringify('broadcast:' + b.getFieldValue('MSG')) + ', async function(__s) {\n' + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_send'] = function (b) { return 'await __rt.broadcast(' + JSON.stringify(b.getFieldValue('MSG')) + ');\n'; };
    F['lb_send_wait'] = function (b) { return 'await __rt.broadcastAndWait(' + JSON.stringify(b.getFieldValue('MSG')) + ');\n'; };

    F['lb_wait'] = function (b) { return 'await __rt.wait(' + v(b, 'SECS') + ');\n'; };
    F['lb_repeat'] = function (b) {
      return 'for (var __i' + (F.__lc = (F.__lc || 0) + 1) + ' = 0; __i' + F.__lc + ' < Math.floor(' + v(b, 'TIMES') + '); __i' + F.__lc + '++) {\n  await __rt.tick();\n' + st(b, 'DO') + '}\n';
    };
    F['lb_forever'] = function (b) { return 'while (true) {\n  await __rt.tick();\n' + st(b, 'DO') + '}\n'; };
    F['lb_if'] = function (b) { return 'if (' + v(b, 'COND') + ') {\n' + st(b, 'DO') + '}\n'; };
    F['lb_ifelse'] = function (b) { return 'if (' + v(b, 'COND') + ') {\n' + st(b, 'DO') + '} else {\n' + st(b, 'ELSE') + '}\n'; };
    F['lb_repeat_until'] = function (b) { return 'while (!(' + v(b, 'COND') + ')) {\n  await __rt.tick();\n' + st(b, 'DO') + '}\n'; };
    F['lb_wait_until'] = function (b) { return 'while (!(' + v(b, 'COND') + ')) await __rt.tick();\n'; };
    F['lb_stop'] = function (b) {
      return b.getFieldValue('WHAT') === 'all' ? '__rt.stopAll(); await __rt.tick();\n' : 'await __rt.stopThis();\n';
    };

    F['lb_move'] = function (b) { return 'await __rt.move(__s, ' + v(b, 'STEPS') + ');\n'; };
    F['lb_turn_r'] = function (b) { return 'await __rt.turnRight(__s, ' + v(b, 'DEG') + ');\n'; };
    F['lb_turn_l'] = function (b) { return 'await __rt.turnLeft(__s, ' + v(b, 'DEG') + ');\n'; };
    F['lb_goto'] = function (b) { return 'await __rt.goTo(__s, ' + v(b, 'X') + ', ' + v(b, 'Y') + ');\n'; };
    function tgt(b) { return JSON.stringify(b.getFieldValue('TARGET')); }
    F['lb_goto_target'] = function (b) { return 'await __rt.goToTarget(__s, ' + tgt(b) + ');\n'; };
    F['lb_glide'] = function (b) { return 'await __rt.glide(__s, ' + v(b, 'SECS') + ', ' + v(b, 'X') + ', ' + v(b, 'Y') + ');\n'; };
    F['lb_point'] = function (b) { return 'await __rt.pointDir(__s, ' + v(b, 'DEG') + ');\n'; };
    F['lb_point_towards'] = function (b) { return 'await __rt.pointTowards(__s, ' + tgt(b) + ');\n'; };
    F['lb_change_x'] = function (b) { return 'await __rt.changeX(__s, ' + v(b, 'DX') + ');\n'; };
    F['lb_set_x'] = function (b) { return 'await __rt.setX(__s, ' + v(b, 'X') + ');\n'; };
    F['lb_change_y'] = function (b) { return 'await __rt.changeY(__s, ' + v(b, 'DY') + ');\n'; };
    F['lb_set_y'] = function (b) { return 'await __rt.setY(__s, ' + v(b, 'Y') + ');\n'; };
    F['lb_bounce'] = function () { return 'await __rt.bounce(__s);\n'; };
    F['lb_rot_style'] = function (b) { return 'await __rt.setRotationStyle(__s, ' + JSON.stringify(b.getFieldValue('STYLE')) + ');\n'; };
    F['lb_x'] = function () { return ['(__s ? __s.x : 0)', ORDER_ATOMIC]; };
    F['lb_y'] = function () { return ['(__s ? __s.y : 0)', ORDER_ATOMIC]; };
    F['lb_dir'] = function () { return ['(__s ? __s.dir : 90)', ORDER_ATOMIC]; };

    F['lb_say'] = function (b) { return 'await __rt.say(__s, ' + vs(b, 'TEXT') + ');\n'; };
    F['lb_say_secs'] = function (b) { return 'await __rt.say(__s, ' + vs(b, 'TEXT') + ', ' + v(b, 'SECS') + ');\n'; };
    F['lb_think'] = function (b) { return 'await __rt.think(__s, ' + vs(b, 'TEXT') + ');\n'; };
    F['lb_think_secs'] = function (b) { return 'await __rt.think(__s, ' + vs(b, 'TEXT') + ', ' + v(b, 'SECS') + ');\n'; };
    F['lb_show'] = function () { return 'await __rt.show(__s);\n'; };
    F['lb_hide'] = function () { return 'await __rt.hide(__s);\n'; };
    F['lb_change_size'] = function (b) { return 'await __rt.changeSize(__s, ' + v(b, 'D') + ');\n'; };
    F['lb_set_size'] = function (b) { return 'await __rt.setSize(__s, ' + v(b, 'V') + ');\n'; };
    F['lb_set_costume'] = function (b) { return 'await __rt.setCostume(__s, ' + JSON.stringify(b.getFieldValue('COSTUME')) + ');\n'; };
    F['lb_next_costume'] = function () { return 'await __rt.nextCostume(__s);\n'; };
    F['lb_set_backdrop'] = function (b) { return 'await __rt.setBackdrop(' + JSON.stringify(b.getFieldValue('BACKDROP')) + ');\n'; };
    F['lb_next_backdrop'] = function () { return 'await __rt.nextBackdrop();\n'; };
    F['lb_costume_num'] = function () { return ['(__s ? __s.costumeIndex + 1 : 0)', ORDER_ATOMIC]; };
    F['lb_backdrop_num'] = function () { return ['(__rt.backdrops.indexOf(__rt.backdrop) + 1)', ORDER_ATOMIC]; };
    F['lb_size'] = function () { return ['(__s ? __s.size : 100)', ORDER_ATOMIC]; };

    F['lb_tone'] = function (b) { return 'await __rt.playTone(' + v(b, 'FREQ') + ', ' + v(b, 'SECS') + ', ' + JSON.stringify(b.getFieldValue('INST')) + ');\n'; };
    F['lb_drum'] = function (b) { return 'await __rt.playDrum(' + JSON.stringify(b.getFieldValue('KIND')) + ', ' + v(b, 'SECS') + ');\n'; };
    F['lb_sound_play'] = function (b) { return 'await __rt.playSound(' + JSON.stringify(b.getFieldValue('SND')) + ', false);\n'; };
    F['lb_sound_play_wait'] = function (b) { return 'await __rt.playSound(' + JSON.stringify(b.getFieldValue('SND')) + ', true);\n'; };
    F['lb_stop_sounds'] = function () { return 'await __rt.stopSounds();\n'; };
    F['lb_set_volume'] = function (b) { return 'await __rt.setVolume(' + v(b, 'VOL') + ');\n'; };
    F['lb_change_volume'] = function (b) { return 'await __rt.changeVolume(' + v(b, 'DV') + ');\n'; };
    F['lb_volume'] = function () { return ['__rt.getVolume()', ORDER_ATOMIC]; };
    F['lb_pad_show'] = function () { return 'await __rt.showPad(true);\n'; };
    F['lb_pad_hide'] = function () { return 'await __rt.showPad(false);\n'; };

    F['lb_pen_down'] = function () { return 'await __rt.penDown(__s);\n'; };
    F['lb_pen_up'] = function () { return 'await __rt.penUp(__s);\n'; };
    F['lb_pen_color'] = function (b) { return 'await __rt.setPenColor(__s, ' + JSON.stringify(b.getFieldValue('COLOR')) + ');\n'; };
    F['lb_pen_size'] = function (b) { return 'await __rt.setPenSize(__s, ' + v(b, 'SIZE') + ');\n'; };
    F['lb_pen_hue'] = function (b) { return 'await __rt.setPenHue(__s, ' + v(b, 'H') + ');\n'; };
    F['lb_pen_rgb'] = function (b) { return 'await __rt.setPenRGB(__s, ' + v(b, 'R') + ', ' + v(b, 'G') + ', ' + v(b, 'B') + ');\n'; };
    F['lb_stamp'] = function () { return 'await __rt.stamp(__s);\n'; };
    F['lb_clear'] = function () { return 'await __rt.clearPen();\n'; };

    F['lb_backdrop_event'] = function (b) { return '__rt.on(' + JSON.stringify('backdrop:' + b.getFieldValue('BACKDROP')) + ', async function(__s) {\n' + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_effect_change'] = function (b) { return 'await __rt.changeEffect(__s, ' + JSON.stringify(b.getFieldValue('FX')) + ', ' + v(b, 'D') + ');\n'; };
    F['lb_effect_set'] = function (b) { return 'await __rt.setEffect(__s, ' + JSON.stringify(b.getFieldValue('FX')) + ', ' + v(b, 'V') + ');\n'; };
    F['lb_effect_clear'] = function () { return 'await __rt.clearEffects(__s);\n'; };
    F['lb_layer'] = function (b) { return 'await __rt.toLayer(__s, ' + JSON.stringify(b.getFieldValue('WHERE')) + ');\n'; };
    F['lb_clone'] = function (b) { return 'await __rt.createClone(__s, ' + JSON.stringify(b.getFieldValue('TARGET')) + ');\n'; };
    F['lb_clone_start'] = function (b) { return "__rt.on('clone', async function(__s) {\n" + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_delete_clone'] = function () { return 'await __rt.deleteClone(__s);\n'; };

    F['lb_ask'] = function (b) { return 'await __rt.ask(__s, ' + vs(b, 'Q') + ');\n'; };
    F['lb_answer'] = function () { return ['__rt.answer', ORDER_ATOMIC]; };
    F['lb_mouse_down'] = function () { return ['__rt.mouseDown()', ORDER_ATOMIC]; };
    F['lb_drag_mode'] = function (b) { return 'await __rt.setDragMode(__s, ' + JSON.stringify(b.getFieldValue('MODE')) + ');\n'; };
    F['lb_days2000'] = function () { return ['__rt.daysSince2000()', ORDER_ATOMIC]; };
    F['lb_touching_color'] = function (b) { return ['__rt.touchingColor(__s, ' + JSON.stringify(b.getFieldValue('COLOR')) + ')', ORDER_ATOMIC]; };
    F['lb_color_touching'] = function (b) {
      return ['__rt.colorTouchingColor(__s, ' + JSON.stringify(b.getFieldValue('COLOR')) + ', ' + JSON.stringify(b.getFieldValue('COLOR2')) + ')', ORDER_ATOMIC];
    };
    F['lb_sprite_prop'] = function (b) {
      return ['__rt.spriteProp(' + JSON.stringify(b.getFieldValue('TARGET')) + ', ' + JSON.stringify(b.getFieldValue('PROP')) + ')', ORDER_ATOMIC];
    };
    F['lb_mouse_x'] = function () { return ['__rt.mouseX()', ORDER_ATOMIC]; };
    F['lb_mouse_y'] = function () { return ['__rt.mouseY()', ORDER_ATOMIC]; };
    F['lb_loudness'] = function () { return ['__rt.loudness()', ORDER_ATOMIC]; };
    F['lb_key_pressed'] = function (b) { return ['__rt.keyPressed(' + JSON.stringify(b.getFieldValue('KEY')) + ')', ORDER_ATOMIC]; };
    F['lb_touching'] = function (b) { return ['__rt.touching(__s, ' + JSON.stringify(b.getFieldValue('TARGET')) + ')', ORDER_ATOMIC]; };
    F['lb_distance'] = function (b) { return ['__rt.distanceTo(__s, ' + JSON.stringify(b.getFieldValue('TARGET')) + ')', ORDER_ATOMIC]; };
    F['lb_timer'] = function () { return ['__rt.timer()', ORDER_ATOMIC]; };
    F['lb_reset_timer'] = function () { return 'await __rt.resetTimer();\n'; };
    F['lb_current'] = function (b) { return ['__rt.currentNow(' + JSON.stringify(b.getFieldValue('PART')) + ')', ORDER_ATOMIC]; };
    F['lb_when_timer'] = function (b) { return "__rt.on('when:timer:' + (" + v(b, 'SECS') + "), async function(__s) {\n" + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_when_loudness'] = function (b) { return "__rt.on('when:loudness:' + (" + v(b, 'LEVEL') + "), async function(__s) {\n" + st(b, 'DO') + nxt(b) + '});\n'; };
    F['lb_show_monitor'] = function (b) { return 'await __rt.setMonitor(' + JSON.stringify(b.getFieldValue('VAR')) + ', true);\n'; };
    F['lb_hide_monitor'] = function (b) { return 'await __rt.setMonitor(' + JSON.stringify(b.getFieldValue('VAR')) + ', false);\n'; };

    // مولدات القوائم — دلالات سكراتش: الفهرس يبدأ من 1، والخارج عن المدى لا يفعل شيئاً
    function listExpr(b) { return '__rt.listGet(' + JSON.stringify(b.getFieldValue('LIST')) + ')'; }
    F['lb_list_add'] = function (b, g) {
      return listExpr(b) + '.push(' + (g.valueToCode(b, 'VALUE', NONE_O) || "''") + ');\n';
    };
    F['lb_list_delete'] = function (b, g) {
      return 'var __L = ' + listExpr(b) + ', __i = Math.round(' + (g.valueToCode(b, 'NUM', NONE_O) || '0') + ');\n' +
        'if (__i >= 1 && __i <= __L.length) __L.splice(__i - 1, 1);\n';
    };
    F['lb_list_delete_all'] = function (b) { return listExpr(b) + '.length = 0;\n'; };
    F['lb_list_insert'] = function (b, g) {
      return 'var __L = ' + listExpr(b) + ', __i = Math.round(' + (g.valueToCode(b, 'NUM', NONE_O) || '0') + ');\n' +
        'if (__i >= 1 && __i <= __L.length + 1) __L.splice(__i - 1, 0, ' + (g.valueToCode(b, 'VALUE', NONE_O) || "''") + ');\n';
    };
    F['lb_list_replace'] = function (b, g) {
      return 'var __L = ' + listExpr(b) + ', __i = Math.round(' + (g.valueToCode(b, 'NUM', NONE_O) || '0') + ');\n' +
        'if (__i >= 1 && __i <= __L.length) __L[__i - 1] = ' + (g.valueToCode(b, 'VALUE', NONE_O) || "''") + ';\n';
    };
    F['lb_list_item'] = function (b, g) {
      return ['(function () { var __L = ' + listExpr(b) + ', __i = Math.round(' + (g.valueToCode(b, 'NUM', NONE_O) || '0') +
        '); return (__i >= 1 && __i <= __L.length) ? __L[__i - 1] : ""; })()', 99];
    };
    F['lb_list_index'] = function (b, g) {
      return [listExpr(b) + '.findIndex(function (__x) { return String(__x) === String(' + (g.valueToCode(b, 'VALUE', NONE_O) || "''") + '); }) + 1', 99];
    };
    F['lb_list_length'] = function (b) { return [listExpr(b) + '.length', 99]; };
    F['lb_list_contains'] = function (b, g) {
      return [listExpr(b) + '.some(function (__x) { return String(__x) === String(' + (g.valueToCode(b, 'VALUE', NONE_O) || "''") + '); })', 99];
    };

    // لبناتي: إجراءات غير متزامنة — تعريف واستدعاء يقبلان الانتظار والحلقات داخل اللبنة المخصصة
    function procJsName(defBlock) { return '__proc_' + String(defBlock.id).replace(/[^a-zA-Z0-9]/g, '_'); }
    function procDefOf(b) {
      const name = b.getProcedureCall ? b.getProcedureCall() : null;
      if (!name) return null;
      const w = b.workspace;
      let def = (Blockly.Procedures && Blockly.Procedures.getDefinition) ? Blockly.Procedures.getDefinition(name, w) : null;
      if (!def) {
        const cand = w.getBlocksByType('procedures_defnoreturn', false).concat(w.getBlocksByType('procedures_defreturn', false));
        for (let i = 0; i < cand.length; i++) { if (cand[i].getFieldValue('NAME') === name) { def = cand[i]; break; } }
      }
      return def;
    }
    function procParamNames(def, g) {
      const models = def.getVarModels ? def.getVarModels() : [];
      return models.map(function (m) { return g.getVariableName(m.getId()); });
    }
    function procCallArgs(b, def, g) {
      const n = (def.arguments_ || []).length;
      const out = [];
      for (let i = 0; i < n; i++) out.push(g.valueToCode(b, 'ARG' + i, NONE_O) || '0');
      return out;
    }
    F['procedures_defnoreturn'] = function (b, g) {
      const branch = g.statementToCode(b, 'STACK');
      const params = procParamNames(b, g);
      return 'async function ' + procJsName(b) + '(__s' + (params.length ? ', ' + params.join(', ') : '') + ') {\n' + branch + '}\n';
    };
    F['procedures_defreturn'] = function (b, g) {
      const branch = g.statementToCode(b, 'STACK');
      const params = procParamNames(b, g);
      const ret = g.valueToCode(b, 'RETURN', NONE_O) || '0';
      return 'async function ' + procJsName(b) + '(__s' + (params.length ? ', ' + params.join(', ') : '') + ') {\n' + branch + 'return ' + ret + ';\n}\n';
    };
    F['procedures_callnoreturn'] = function (b, g) {
      const def = procDefOf(b);
      if (!def) return '// لبنة غير معرّفة\n';
      const args = procCallArgs(b, def, g);
      return 'await ' + procJsName(def) + '(__s' + (args.length ? ', ' + args.join(', ') : '') + ');\n';
    };
    F['procedures_callreturn'] = function (b, g) {
      const def = procDefOf(b);
      if (!def) return ['0', 99];
      const args = procCallArgs(b, def, g);
      return ['await ' + procJsName(def) + '(__s' + (args.length ? ', ' + args.join(', ') : '') + ')', 99];
    };

    // الإجراءات (لبناتي): نجعلها async حتى تعمل اللبنات المتحركة داخلها
    // مولدات التعريف في Blockly تخزن الكود في definitions_ وتعيد null.
    // نجعل تعريفات الإجراءات فقط async (وليس الدوال المساعدة مثل mathRandomInt التي تُستدعى بدون await).
    function asyncifyDef(defFn) {
      if (!defFn) return defFn;
      return function (block, generator) {
        const before = Object.keys(generator.definitions_ || {});
        const out = defFn.call(this, block, generator);
        const defs = generator.definitions_ || {};
        Object.keys(defs).forEach(function (k) {
          if (before.indexOf(k) < 0 && typeof defs[k] === 'string') {
            defs[k] = defs[k].replace(/^function /, 'async function ');
          }
        });
        return out;
      };
    }
    if (F['procedures_defnoreturn']) F['procedures_defnoreturn'] = asyncifyDef(F['procedures_defnoreturn']);
    if (F['procedures_defreturn']) F['procedures_defreturn'] = asyncifyDef(F['procedures_defreturn']);
    const oldCallNR = F['procedures_callnoreturn'];
    if (oldCallNR) F['procedures_callnoreturn'] = function () {
      return oldCallNR.apply(this, arguments).replace(/^([_A-Za-z][\w$]*\()/, 'await $1');
    };
    const oldCallR = F['procedures_callreturn'];
    if (oldCallR) F['procedures_callreturn'] = function () {
      const out = oldCallR.apply(this, arguments);
      out[0] = out[0].replace(/^([_A-Za-z][\w$]*\()/, '(await $1').concat(')');
      return out;
    };

    // ===== توجيه المتغيرات عبر __rt.vars =====
    // نعيد تعريف مولدات متغيرات Blockly لتقرأ/تكتب في __rt.vars حتى تستطيع الواجهة
    // عرض العدادات على المسرح. معاملات الإجراءات تبقى متغيرات محلية داخل الدالة.
    function isProcParam(block, varId) {
      let p = block.getParent();
      while (p) {
        if (p.type === 'procedures_defnoreturn' || p.type === 'procedures_defreturn') {
          const models = p.getVarModels ? p.getVarModels() : [];
          if (models.some(function (m) { return m.getId() === varId; })) return true;
          if (!models.length && p.getVars && p.getVars().indexOf(varId) >= 0) return true;
        }
        p = p.getParent();
      }
      return false;
    }
    function varExpr(block, generator) {
      const id = block.getFieldValue('VAR');
      if (isProcParam(block, id)) return generator.getVariableName(id);
      return '__rt.vars[' + JSON.stringify(id) + ']';
    }
    const ASSIGN = 2, ADDITION = 20, NONE_O = 0;
    F['variables_get'] = function (b, g) { return [varExpr(b, g), 99]; };
    F['variables_set'] = function (b, g) {
      return varExpr(b, g) + ' = ' + (g.valueToCode(b, 'VALUE', ASSIGN) || '0') + ';\n';
    };
    F['variables_get_dynamic'] = F['variables_get'];
    F['variables_set_dynamic'] = F['variables_set'];
    F['math_change'] = function (b, g) {
      const x = varExpr(b, g);
      const d = g.valueToCode(b, 'DELTA', ADDITION) || '0';
      return x + " = (typeof " + x + " === 'number' ? " + x + ' : 0) + ' + d + ';\n';
    };
    F['text_append'] = function (b, g) {
      const x = varExpr(b, g);
      const t = g.valueToCode(b, 'TEXT', NONE_O) || "''";
      return x + ' = String(' + x + " == null ? '' : " + x + ') + String(' + t + ');\n';
    };
    F['controls_for'] = function (b, g) {
      const x = varExpr(b, g);
      const from = g.valueToCode(b, 'FROM', ASSIGN) || '0';
      const to = g.valueToCode(b, 'TO', ASSIGN) || '0';
      const by = g.valueToCode(b, 'BY', ASSIGN) || '1';
      const body = g.statementToCode(b, 'DO');
      return 'for (' + x + ' = ' + from + '; ((' + by + ') >= 0 ? ' + x + ' <= (' + to + ') : ' + x +
        ' >= (' + to + ')); ' + x + ' += (' + by + ')) {\n' + body + '}\n';
    };

    // إصلاح ترجمات عربية في Blockly
    Blockly.Msg.LISTS_CREATE_WITH_INPUT_WITH = 'أنشئ قائمة مع';
    Blockly.Msg.LISTS_CREATE_EMPTY_TITLE = 'أنشئ قائمة فارغة';
    Blockly.Msg.PROCEDURES_DEFNORETURN_TITLE = '';
    Blockly.Msg.NEW_STRING_VARIABLE = 'إنشاء متغير نصي...';
    Blockly.Msg.NEW_NUMBER_VARIABLE = 'إنشاء متغير عددي...';

    return { jg: jg };
  }

  // صندوق الأدوات (يظهر يميناً في واجهة RTL)
  const TOOLBOX = {
    kind: 'categoryToolbox',
    contents: [
      { kind: 'category', name: 'الأحداث', colour: C.events, contents: ['lb_flag', 'lb_key', 'lb_click', 'lb_stage_click', 'lb_recv', 'lb_backdrop_event', 'lb_when_timer', 'lb_when_loudness', 'lb_send', 'lb_send_wait'].map(k) },
      { kind: 'category', name: 'التحكم', colour: C.control, contents: ['lb_wait', 'lb_repeat', 'lb_forever', 'lb_if', 'lb_ifelse', 'lb_repeat_until', 'lb_wait_until', 'lb_clone', 'lb_clone_start', 'lb_delete_clone', 'lb_stop'].map(k) },
      { kind: 'category', name: 'الحركة', colour: C.motion, contents: ['lb_move', 'lb_turn_r', 'lb_turn_l', 'lb_goto', 'lb_goto_target', 'lb_glide', 'lb_point', 'lb_point_towards', 'lb_change_x', 'lb_set_x', 'lb_change_y', 'lb_set_y', 'lb_bounce', 'lb_rot_style', 'lb_drag_mode', 'lb_x', 'lb_y', 'lb_dir'].map(k) },
      { kind: 'category', name: 'المظهر', colour: C.looks, contents: ['lb_say', 'lb_say_secs', 'lb_think', 'lb_think_secs', 'lb_show', 'lb_hide', 'lb_change_size', 'lb_set_size', 'lb_effect_change', 'lb_effect_set', 'lb_effect_clear', 'lb_layer', 'lb_set_costume', 'lb_next_costume', 'lb_costume_num', 'lb_set_backdrop', 'lb_next_backdrop', 'lb_backdrop_num', 'lb_size'].map(k) },
      { kind: 'category', name: 'الصوت', colour: C.sound, contents: ['lb_tone', 'lb_drum', 'lb_sound_play', 'lb_sound_play_wait', 'lb_stop_sounds', 'lb_set_volume', 'lb_change_volume', 'lb_volume'].map(k) },
      { kind: 'category', name: 'القلم', colour: C.pen, contents: ['lb_pen_down', 'lb_pen_up', 'lb_pen_color', 'lb_pen_hue', 'lb_pen_rgb', 'lb_pen_size', 'lb_stamp', 'lb_clear'].map(k) },
      { kind: 'category', name: 'الاستشعار', colour: C.sensing, contents: ['lb_ask', 'lb_answer', 'lb_mouse_x', 'lb_mouse_down', 'lb_days2000', 'lb_sprite_prop', 'lb_touching_color', 'lb_color_touching', 'lb_mouse_y', 'lb_loudness', 'lb_key_pressed', 'lb_touching', 'lb_distance', 'lb_timer', 'lb_reset_timer', 'lb_current', 'lb_pad_show', 'lb_pad_hide'].map(k) },
      { kind: 'category', name: 'العمليات', colour: '#22c55e', contents: ['math_number', 'text', 'math_arithmetic', 'math_modulo', 'math_random_int', 'math_round', 'math_single', 'logic_compare', 'logic_operation', 'logic_negate', 'logic_boolean', 'text_join', 'text_length', 'text_charAt', 'text_prompt_ext'].map(k) },
      { kind: 'category', name: 'المتغيرات', colour: '#ef4444', custom: 'VARIABLE' },
      { kind: 'category', name: 'القوائم', colour: '#8b5cf6', custom: 'LIST' },
      { kind: 'category', name: 'لبناتي', colour: '#64748b', custom: 'PROCEDURE' }
    ]
  };
  function k(t) { return { kind: 'block', type: t }; }

  return { defineBlocks: defineBlocks, TOOLBOX: TOOLBOX, SEARCH: SEARCH };
});
