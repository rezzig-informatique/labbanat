/*
 * لبنات — اختبارات توليد الشيفرة من اللبنات (Node + Blockly بدون واجهة)
 * التشغيل: node tests/generation.test.js
 */
'use strict';
const assert = require('assert');
const path = require('path');
const V = p => require(path.join('..', 'src', 'vendor', p));

const Blockly = V('blockly_compressed.js');
V('blocks_compressed.js');
globalThis.javascript = V('javascript_compressed.js');
Object.assign(Blockly.Msg, V('ar.js'));
const RT = require('../src/runtime.js');
const LB = require('../src/blocks.js');

let passed = 0;
function ok(cond, name) { assert(cond, name); passed++; console.log('  ✓ ' + name); }

const rt = new RT.Runtime({ testMode: true });
rt.addSprite({ name: 'روبوت 1' });
LB.defineBlocks(Blockly, rt);
Blockly.Events.disable();
const jg = javascript.javascriptGenerator;
const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;

function chain(ws, types) {
  // يربط لبنات بعضها ببعض ويرجع الأولى
  const blocks = types.map(t => {
    const b = ws.newBlock(t.type);
    if (t.fields) for (const [k, v] of Object.entries(t.fields)) b.setFieldValue(String(v), k);
    if (t.numInputs) for (const [k, v] of Object.entries(t.numInputs)) {
      const n = ws.newBlock('math_number'); n.setFieldValue(String(v), 'NUM');
      b.getInput(k).connection.connect(n.outputConnection);
    }
    if (t.textInputs) for (const [k, v] of Object.entries(t.textInputs)) {
      const n = ws.newBlock('text'); n.setFieldValue(String(v), 'TEXT');
      b.getInput(k).connection.connect(n.outputConnection);
    }
    return b;
  });
  for (let i = 0; i < blocks.length - 1; i++) blocks[i].nextConnection.connect(blocks[i + 1].previousConnection);
  return blocks[0];
}

async function gen(types) {
  const ws = new Blockly.Workspace();
  chain(ws, types);
  return jg.workspaceToCode(ws);
}

async function main() {
  console.log('اختبارات التوليد:');

  let code = await gen([{ type: 'lb_flag' }, { type: 'lb_move', numInputs: { STEPS: 10 } }]);
  ok(code.indexOf("__rt.on('flag', async function(__s)") >= 0, 'flag hat registers an async handler');
  ok(code.indexOf('await __rt.move(__s, 10)') >= 0, 'move block emits awaited runtime call');

  code = await gen([{ type: 'lb_forever' }]);
  ok(code.indexOf('while (true)') >= 0 && code.indexOf('await __rt.tick()') >= 0, 'forever loop injects a tick (no freeze)');

  code = await gen([{ type: 'lb_repeat_until' }]);
  ok(code.indexOf('while (!(') >= 0 && code.indexOf('await __rt.tick()') >= 0, 'repeat-until injects a tick');

  code = await gen([{ type: 'lb_wait_until' }]);
  ok(code.indexOf('await __rt.tick()') >= 0, 'wait-until injects a tick');

  code = await gen([{ type: 'lb_send', fields: { MSG: 'انطلق' } }]);
  ok(code.indexOf('await __rt.broadcast("انطلق")') >= 0, 'broadcast block emits Arabic message');

  code = await gen([{ type: 'lb_recv', fields: { MSG: 'انطلق' } }]);
  ok(code.indexOf('broadcast:انطلق') >= 0 && code.indexOf('__rt.on(') >= 0, 'receive hat registers broadcast handler');

  code = await gen([{ type: 'lb_stop', fields: { WHAT: 'this' } }]);
  ok(code.indexOf('await __rt.stopThis()') >= 0, 'stop-this block');
  code = await gen([{ type: 'lb_stop', fields: { WHAT: 'all' } }]);
  ok(code.indexOf('__rt.stopAll()') >= 0, 'stop-all block');

  code = await gen([{ type: 'lb_say_secs', textInputs: { TEXT: 'أهلاً' }, numInputs: { SECS: 2 } }]);
  ok(code.indexOf("await __rt.say(__s, 'أهلاً', 2)") >= 0 || code.indexOf('await __rt.say(__s, "أهلاً", 2)') >= 0, 'say-for-secs block');

  code = await gen([{ type: 'lb_pen_color', fields: { COLOR: '#22c55e' } }]);
  ok(code.indexOf('#22c55e') >= 0, 'pen color passes through');

  code = await gen([{ type: 'lb_pen_hue', numInputs: { H: 180 } }]);
  ok(code.indexOf('await __rt.setPenHue(__s, 180)') >= 0, 'pen hue block');

  code = await gen([{ type: 'lb_pen_rgb', numInputs: { R: 10, G: 20, B: 30 } }]);
  ok(code.indexOf('await __rt.setPenRGB(__s, 10, 20, 30)') >= 0, 'pen rgb block');

  code = await gen([{ type: 'lb_current', fields: { PART: 'hour' } }]);
  ok(code.indexOf('__rt.currentNow("hour")') >= 0, 'current-now block');

  code = await gen([{ type: 'lb_when_timer', numInputs: { SECS: 5 } }]);
  ok(code.indexOf("__rt.on('when:timer:' + (5)") >= 0, 'when-timer hat, got: ' + code);

  {
    const ws = new Blockly.Workspace();
    const v1 = ws.createVariable('نقاط');
    const b1 = ws.newBlock('lb_show_monitor'); b1.setFieldValue(v1.getId(), 'VAR');
    const b2 = ws.newBlock('lb_hide_monitor'); b2.setFieldValue(v1.getId(), 'VAR');
    code = jg.workspaceToCode(ws);
    ok(code.indexOf('await __rt.setMonitor("' + v1.getId() + '", true)') >= 0, 'show monitor block, got: ' + code);
    ok(code.indexOf('await __rt.setMonitor("' + v1.getId() + '", false)') >= 0, 'hide monitor block');
    ws.dispose();
  }

  // الإجراءات تصبح async واستدعاؤها بـ await
  {
    const ws = new Blockly.Workspace();
    const def = ws.newBlock('procedures_defnoreturn');
    def.setFieldValue('اقفز', 'NAME');
    const mv = ws.newBlock('lb_move');
    const n = ws.newBlock('math_number'); n.setFieldValue('5', 'NUM');
    mv.getInput('STEPS').connection.connect(n.outputConnection);
    def.getInput('STACK').connection.connect(mv.previousConnection);
    const call = ws.newBlock('procedures_callnoreturn');
    call.setFieldValue('اقفز', 'NAME');
    const c = jg.workspaceToCode(ws);
    ok(/async function/.test(c), 'procedure definition is async');
    ok(/await _/.test(c), 'procedure call is awaited');
  }

  // تنفيذ برنامج مولّد كامل: مربع بالقلم
  {
    const ws = new Blockly.Workspace();
    const flag = ws.newBlock('lb_flag');
    const pen = ws.newBlock('lb_pen_down');
    const rep = ws.newBlock('lb_repeat');
    const nt = ws.newBlock('math_number'); nt.setFieldValue('4', 'NUM');
    rep.getInput('TIMES').connection.connect(nt.outputConnection);
    const mv = ws.newBlock('lb_move');
    const nm = ws.newBlock('math_number'); nm.setFieldValue('40', 'NUM');
    mv.getInput('STEPS').connection.connect(nm.outputConnection);
    const tr = ws.newBlock('lb_turn_r');
    const nd = ws.newBlock('math_number'); nd.setFieldValue('90', 'NUM');
    tr.getInput('DEG').connection.connect(nd.outputConnection);
    mv.nextConnection.connect(tr.previousConnection);
    rep.getInput('DO').connection.connect(mv.previousConnection);
    flag.getInput('DO').connection.connect(pen.previousConnection);
    pen.nextConnection.connect(rep.previousConnection);
    const c = jg.workspaceToCode(ws);
    const rt2 = new RT.Runtime({ testMode: true });
    const sp = rt2.addSprite({ x: 0, y: 0, dir: 90 });
    const fn = new AsyncFn('__rt', c + '; return __rt;');
    const r = await fn(rt2);
    await r.greenFlag();
    ok(Math.abs(sp.x) < 1e-6 && Math.abs(sp.y) < 1e-6, 'square path returns to origin');
    ok(sp.dir === 90, 'four right turns of 90° restore direction');
    ok(rt2.penStrokes.length === 1 && rt2.penStrokes[0].points.length >= 5, 'square drawn as one stroke with corners');
  }

  code = await gen([{ type: 'lb_clone', fields: { TARGET: 'myself' } }]);
  ok(code.indexOf('await __rt.createClone(__s, "myself")') >= 0, 'clone block');
  code = await gen([{ type: 'lb_clone_start' }]);
  ok(code.indexOf("__rt.on('clone', async function(__s)") >= 0, 'clone-start hat');
  code = await gen([{ type: 'lb_delete_clone' }]);
  ok(code.indexOf('await __rt.deleteClone(__s)') >= 0, 'delete-clone block');
  code = await gen([{ type: 'lb_effect_change', fields: { FX: 'color' }, numInputs: { D: 25 } }]);
  ok(code.indexOf('await __rt.changeEffect(__s, "color", 25)') >= 0, 'effect-change block');
  code = await gen([{ type: 'lb_layer', fields: { WHERE: 'front' } }]);
  ok(code.indexOf('await __rt.toLayer(__s, "front")') >= 0, 'layer block');
  code = await gen([{ type: 'lb_backdrop_event', fields: { BACKDROP: 'night' } }]);
  ok(code.indexOf('backdrop:night') >= 0 && code.indexOf('__rt.on(') >= 0, 'backdrop-event hat');
  code = await gen([{ type: 'lb_tone', fields: { INST: 'triangle' }, numInputs: { FREQ: 440, SECS: 1 } }]);
  ok(code.indexOf('await __rt.playTone(440, 1, "triangle")') >= 0, 'tone block with instrument');

  // المتغيرات تُوجَّه عبر __rt.vars (لتظهر في عدادات المسرح)
  {
    const ws = new Blockly.Workspace();
    ws.createVariable('نقاط', '', 'var1');
    const flag = ws.newBlock('lb_flag');
    const set1 = ws.newBlock('variables_set'); set1.setFieldValue('var1', 'VAR');
    const n5 = ws.newBlock('math_number'); n5.setFieldValue('5', 'NUM');
    set1.getInput('VALUE').connection.connect(n5.outputConnection);
    const chg = ws.newBlock('math_change'); chg.setFieldValue('var1', 'VAR');
    const n3 = ws.newBlock('math_number'); n3.setFieldValue('3', 'NUM');
    chg.getInput('DELTA').connection.connect(n3.outputConnection);
    flag.getInput('DO').connection.connect(set1.previousConnection);
    set1.nextConnection.connect(chg.previousConnection);
    const c = jg.workspaceToCode(ws);
    ok(c.indexOf('__rt.vars["var1"] = 5') >= 0, 'variables_set routes through __rt.vars');
    const rt3 = new RT.Runtime({ testMode: true });
    rt3.addSprite({ name: 'ر' });
    const fn = new AsyncFn('__rt', c + '; return __rt;');
    const r = await fn(rt3);
    await r.greenFlag();
    ok(rt3.vars['var1'] === 8, 'set then change leaves 8 in __rt.vars');
    const get1 = ws.newBlock('variables_get'); get1.setFieldValue('var1', 'VAR');
    jg.init(ws);
    ok(jg.blockToCode(get1)[0].indexOf('__rt.vars["var1"]') >= 0, 'variables_get routes through __rt.vars');
  }

  // القوائم تعمل من البداية للنهاية عبر __rt.vars
  {
    const ws = new Blockly.Workspace();
    ws.createVariable('قائمتي', '', 'list1');
    const flag = ws.newBlock('lb_flag');
    const setL = ws.newBlock('variables_set'); setL.setFieldValue('list1', 'VAR');
    const mk = ws.newBlock('lists_create_with');
    mk.itemCount_ = 2; if (mk.updateShape_) mk.updateShape_();
    const n1 = ws.newBlock('math_number'); n1.setFieldValue('1', 'NUM');
    const n2 = ws.newBlock('math_number'); n2.setFieldValue('2', 'NUM');
    mk.getInput('ADD0').connection.connect(n1.outputConnection);
    mk.getInput('ADD1').connection.connect(n2.outputConnection);
    setL.getInput('VALUE').connection.connect(mk.outputConnection);
    const ins = ws.newBlock('lists_setIndex');
    ins.setFieldValue('INSERT', 'MODE'); ins.setFieldValue('LAST', 'WHERE');
    const gL = ws.newBlock('variables_get'); gL.setFieldValue('list1', 'VAR');
    ins.getInput('LIST').connection.connect(gL.outputConnection);
    const n9 = ws.newBlock('math_number'); n9.setFieldValue('9', 'NUM');
    ins.getInput('TO').connection.connect(n9.outputConnection);
    const sayLen = ws.newBlock('lb_say');
    const len = ws.newBlock('lists_length');
    const gL2 = ws.newBlock('variables_get'); gL2.setFieldValue('list1', 'VAR');
    len.getInput('VALUE').connection.connect(gL2.outputConnection);
    sayLen.getInput('TEXT').connection.connect(len.outputConnection);
    flag.getInput('DO').connection.connect(setL.previousConnection);
    setL.nextConnection.connect(ins.previousConnection);
    ins.nextConnection.connect(sayLen.previousConnection);
    const c = jg.workspaceToCode(ws);
    const rt4 = new RT.Runtime({ testMode: true });
    const sp4 = rt4.addSprite({ name: 'ر' });
    const fn = new AsyncFn('__rt', c + '; return __rt;');
    const r = await fn(rt4);
    await r.greenFlag();
    ok(JSON.stringify(rt4.vars['list1']) === '[1,2,9]', 'list create + insert end-to-end');
    ok(sp4.bubble && sp4.bubble.text === '3', 'list length reported via say');
  }

  // لبنات القوائم العربية (أسلوب سكراتش) من البداية للنهاية
  {
    const ws = new Blockly.Workspace();
    ws.createVariable('قائمتي', 'list', 'list2');
    const flag = ws.newBlock('lb_flag');
    function num(n) { const b = ws.newBlock('math_number'); b.setFieldValue(String(n), 'NUM'); return b; }
    function txt(s) { const b = ws.newBlock('text'); b.setFieldValue(s, 'TEXT'); return b; }
    const add = ws.newBlock('lb_list_add'); add.setFieldValue('list2', 'LIST');
    add.getInput('VALUE').connection.connect(txt('تفاحة').outputConnection);
    const add2 = ws.newBlock('lb_list_add'); add2.setFieldValue('list2', 'LIST');
    add2.getInput('VALUE').connection.connect(txt('موز').outputConnection);
    const rep = ws.newBlock('lb_list_replace'); rep.setFieldValue('list2', 'LIST');
    rep.getInput('NUM').connection.connect(num(1).outputConnection);
    rep.getInput('VALUE').connection.connect(txt('عنب').outputConnection);
    const sayItem = ws.newBlock('lb_say');
    const it = ws.newBlock('lb_list_item'); it.setFieldValue('list2', 'LIST');
    it.getInput('NUM').connection.connect(num(1).outputConnection);
    sayItem.getInput('TEXT').connection.connect(it.outputConnection);
    const sayLen = ws.newBlock('lb_say');
    const ln = ws.newBlock('lb_list_length'); ln.setFieldValue('list2', 'LIST');
    sayLen.getInput('TEXT').connection.connect(ln.outputConnection);
    flag.getInput('DO').connection.connect(add.previousConnection);
    add.nextConnection.connect(add2.previousConnection);
    add2.nextConnection.connect(rep.previousConnection);
    rep.nextConnection.connect(sayItem.previousConnection);
    sayItem.nextConnection.connect(sayLen.previousConnection);
    const c = jg.workspaceToCode(ws);
    ok(c.indexOf('__rt.listGet("list2")') >= 0, 'list blocks route through __rt.listGet');
    const rt5 = new RT.Runtime({ testMode: true });
    const sp5 = rt5.addSprite({ name: 'ر' });
    const fn5 = new AsyncFn('__rt', c + '; return __rt;');
    const r5 = await fn5(rt5);
    await r5.greenFlag();
    ok(JSON.stringify(rt5.vars['list2']) === '["عنب","موز"]', 'add + replace produce the expected list');
    ok(sp5.bubble && sp5.bubble.text === '2', 'list length after ops is 2');
    // دوال إخبارية أخرى
    const idx = ws.newBlock('lb_list_index'); idx.setFieldValue('list2', 'LIST');
    idx.getInput('VALUE').connection.connect(txt('موز').outputConnection);
    jg.init(ws);
    ok(jg.blockToCode(idx)[0].indexOf('findIndex') >= 0, 'index reporter generator');
    const cont = ws.newBlock('lb_list_contains'); cont.setFieldValue('list2', 'LIST');
    cont.getInput('VALUE').connection.connect(txt('عنب').outputConnection);
    const contCode = jg.blockToCode(cont)[0];
    const fnC = new AsyncFn('__rt', 'return ' + contCode + ';');
    ok((await fnC(rt5)) === true, 'contains reporter evaluates true for عنب');
    // حذف خارج المدى لا يفعل شيئاً (دلالات سكراتش)
    const del = ws.newBlock('lb_list_delete'); del.setFieldValue('list2', 'LIST');
    del.getInput('NUM').connection.connect(num(99).outputConnection);
    const fnD = new AsyncFn('__rt', jg.blockToCode(del) + '; return __rt;');
    const rd = await fnD(rt5);
    ok(rd.vars['list2'].length === 2, 'out-of-range delete is a no-op');
  }

  // كل الأمثلة الجاهزة تُحمَّل وتُترجم دون أخطاء
  {
    const EX = require('../src/examples.js');
    ok(EX.length >= 8, 'examples list includes the maze');
    Blockly.Events.disable();
    // حمّل كل مثال (تحويل الظلال إلى لبنات لأن تفكيك الظلال يحتاج DOM) وترجمه كاملاً
    function shadowToBlock(n) {
      if (!n || typeof n !== 'object') return;
      if (n.shadow && !n.block) { n.block = n.shadow; delete n.shadow; }
      if (n.block) shadowToBlock(n.block);
      if (n.shadow) shadowToBlock(n.shadow);
      if (n.inputs) Object.keys(n.inputs).forEach(function (i2) { shadowToBlock(n.inputs[i2]); });
      if (n.next && n.next.block) shadowToBlock(n.next.block);
    }
    EX.forEach(function (ex) {
      const wj = JSON.parse(JSON.stringify(ex.ws));
      (wj.blocks.blocks || []).forEach(shadowToBlock);
      const ws2 = new Blockly.Workspace();
      Blockly.serialization.workspaces.load(wj, ws2);
      const rtX = new RT.Runtime({ testMode: true });
      rtX.loadState(JSON.parse(JSON.stringify(ex.rt)));
      const c = jg.workspaceToCode(ws2);
      ok(c.length > 40, 'example compiles: ' + ex.title);
    });
    ok(EX[7].title.indexOf('متاهة') >= 0, 'maze example is present');
    const mz = JSON.stringify(EX[7]);
    ok(mz.indexOf('lb_touching_color') >= 0 && mz.indexOf('lb_pen_down') >= 0, 'maze uses color sensing and pen');
    {
      // ترجمة المتاهة: 6 جدران (penDown) + نقطة الهدف + حلقة التحكم
      const wj = JSON.parse(JSON.stringify(EX[7].ws));
      (wj.blocks.blocks || []).forEach(function f(n) {
        if (!n || typeof n !== 'object') return;
        if (n.shadow && !n.block) { n.block = n.shadow; delete n.shadow; }
        if (n.block) f(n.block);
        if (n.shadow) f(n.shadow);
        if (n.inputs) Object.keys(n.inputs).forEach(function (i2) { f(n.inputs[i2]); });
        if (n.next && n.next.block) f(n.next.block);
      });
      const ws3 = new Blockly.Workspace();
      Blockly.serialization.workspaces.load(wj, ws3);
      const c3 = jg.workspaceToCode(ws3);
      const downs = (c3.match(/penDown/g) || []).length;
      ok(downs === 7, 'maze compiles all 7 pen strokes (got ' + downs + ')');
      ok(c3.indexOf('touchingColor(__s, "#000000")') >= 0 && c3.indexOf('touchingColor(__s, "#22c55e")') >= 0, 'maze senses walls and goal');
    }
  }

  // استشعار الألوان
  code = await gen([{ type: 'lb_touching_color', fields: { COLOR: '#ef4444' } }]);
  ok(code.indexOf('__rt.touchingColor(__s, "#ef4444")') >= 0, 'touching-color generator');
  code = await gen([{ type: 'lb_color_touching', fields: { COLOR: '#3b82f6', COLOR2: '#ef4444' } }]);
  ok(code.indexOf('__rt.colorTouchingColor(__s, "#3b82f6", "#ef4444")') >= 0, 'color-touching-color generator');
  {
    // بدون محرك رسم (Node) يكون الجواب false؛ ومع مسبار مزيّف تمر القيمة إلى الكتل
    const rt9 = new RT.Runtime({ testMode: true });
    const sp9 = rt9.addSprite({ name: 'ر' });
    ok(rt9.touchingColor(sp9, '#ef4444') === false, 'touchingColor is false without a renderer');
    let probeArgs = null;
    rt9.colorProbe = function (s, h1, h2) { probeArgs = [s.name, h1, h2]; return true; };
    ok(rt9.touchingColor(sp9, '#ef4444') === true, 'touchingColor uses the injected probe');
    ok(JSON.stringify(probeArgs) === '["ر","#ef4444",null]', 'probe receives sprite and color');
    ok(rt9.colorTouchingColor(sp9, '#111827', '#ffffff') === true && probeArgs[2] === '#ffffff', 'colorTouchingColor passes both colors');
  }

  // وضع السحب + أيام 2000 + خاصية كائن
  code = await gen([{ type: 'lb_drag_mode', fields: { MODE: 'nodrag' } }]);
  ok(code.indexOf('__rt.setDragMode(__s, "nodrag")') >= 0, 'drag-mode generator');
  code = await gen([{ type: 'lb_days2000' }]);
  ok(code.indexOf('__rt.daysSince2000()') >= 0, 'days-since-2000 generator');
  code = await gen([{ type: 'lb_sprite_prop', fields: { TARGET: 'روبوت 1', PROP: 'x' } }]);
  ok(code.indexOf('__rt.spriteProp("روبوت 1", "x")') >= 0, 'sprite-prop generator');
  {
    const rt8 = new RT.Runtime({ testMode: true });
    const sa = rt8.addSprite({ name: 'أول', x: 33, y: -12, dir: 100, size: 80 });
    const sb = rt8.addSprite({ name: 'ثان', x: 7 });
    ok(rt8.spriteProp('أول', 'x') === 33 && rt8.spriteProp('أول', 'y') === -12, 'spriteProp reads x/y');
    ok(rt8.spriteProp('أول', 'dir') === 100 && rt8.spriteProp('أول', 'size') === 80, 'spriteProp reads dir/size');
    ok(rt8.spriteProp('أول', 'costume') === 1 && rt8.spriteProp('أول', 'name') === 'أول', 'spriteProp reads costume/name');
    ok(rt8.spriteProp('مفقود', 'x') === 33, 'unknown sprite falls back to first sprite');
    await rt8.setDragMode(sb, 'nodrag');
    ok(sb.draggable === false && sa.draggable !== false, 'setDragMode sets the flag on that sprite only');
    await rt8.setDragMode(sb, 'drag');
    ok(sb.draggable === true, 'setDragMode re-enables dragging');
    const d = rt8.daysSince2000();
    ok(d > 9800 && d < 11000, 'daysSince2000 in a sane range for 2026');
  }

  // حدث النقر على المسرح + مراسل زر الفأرة
  code = await gen([{ type: 'lb_stage_click' }]);
  ok(code.indexOf("__rt.on('stageclick'") >= 0, 'stage-click hat registers stageclick handler');
  code = await gen([{ type: 'lb_mouse_down' }]);
  ok(code.indexOf('__rt.mouseDown()') >= 0, 'mouse-down reporter generator');
  {
    // تشغيل كامل: نقرة المسرح تشغّل المعالج لكل كائن بسياقه (دلالات سكراتش)
    const ws = new Blockly.Workspace();
    const hat = ws.newBlock('lb_stage_click');
    const cx = ws.newBlock('lb_change_x');
    const n1 = ws.newBlock('math_number'); n1.setFieldValue('5', 'NUM');
    cx.getInput('DX').connection.connect(n1.outputConnection);
    hat.getInput('DO').connection.connect(cx.previousConnection);
    const c = jg.workspaceToCode(ws);
    const rt7 = new RT.Runtime({ testMode: true });
    const s1 = rt7.addSprite({ name: 'أ' }); const s2 = rt7.addSprite({ name: 'ب' });
    const fn7 = new AsyncFn('__rt', c + '; return __rt;');
    const r7 = await fn7(rt7);
    s1.x = 0; s2.x = 0;
    r7.sprites.forEach(function (s) { r7.emit('stageclick', s); });
    await new Promise(function (res) { setTimeout(res, 20); });
    ok(s1.x === 5 && s2.x === 5, 'stage click runs the handler once per sprite with its own context');
  }

  // لبناتي: إجراءات مخصصة غير متزامنة (انتظار + وسائط)
  {
    const ws = new Blockly.Workspace();
    const def = ws.newBlock('procedures_defnoreturn');
    def.setFieldValue('اقفز', 'NAME');
    const argVar = ws.createVariable('عدد', '', 'arg1');
    def.arguments_ = ['عدد'];
    def.argumentVarModels_ = [argVar];
    if (def.updateShape_) def.updateShape_();
    // جسم اللبنة: انتظر 1 ثم غيّر س بمقدار الوسيط
    const w1 = ws.newBlock('lb_wait');
    const n1 = ws.newBlock('math_number'); n1.setFieldValue('1', 'NUM');
    w1.getInput('SECS').connection.connect(n1.outputConnection);
    const cx = ws.newBlock('lb_change_x');
    const gv = ws.newBlock('variables_get'); gv.setFieldValue('arg1', 'VAR');
    cx.getInput('DX').connection.connect(gv.outputConnection);
    def.getInput('STACK').connection.connect(w1.previousConnection);
    w1.nextConnection.connect(cx.previousConnection);
    const flag = ws.newBlock('lb_flag');
    const call = ws.newBlock('procedures_callnoreturn');
    call.setFieldValue('اقفز', 'NAME');
    call.setProcedureParameters_(['عدد'], ['arg1']);
    const n7 = ws.newBlock('math_number'); n7.setFieldValue('7', 'NUM');
    call.getInput('ARG0').connection.connect(n7.outputConnection);
    flag.getInput('DO').connection.connect(call.previousConnection);
    const c = jg.workspaceToCode(ws);
    ok(c.indexOf('async function __proc_') >= 0, 'procedure def generates an async function');
    ok(c.indexOf('await __proc_') >= 0, 'procedure call awaits');
    const rt6 = new RT.Runtime({ testMode: true });
    const sp6 = rt6.addSprite({ name: 'ر' });
    const fn6 = new AsyncFn('__rt', c + '; return __rt;');
    const r6 = await fn6(rt6);
    await r6.greenFlag();
    ok(sp6.x === 7, 'procedure with argument moved the sprite by 7');
    ok(rt6.waitedTotal >= 1, 'wait inside a procedure works (async def)');
    ok(rt6.vars['arg1'] === undefined, 'procedure argument does not leak into global vars');
    // تعريفان باسمين عربيين متشابهين لا يتصادمان (اسم JS من معرّف اللبنة)
    const def2 = ws.newBlock('procedures_defnoreturn');
    def2.setFieldValue('اقفز2', 'NAME');
    const c2 = jg.workspaceToCode(ws);
    const names = c2.match(/async function __proc_[a-zA-Z0-9_]+/g) || [];
    ok(names.length === 2 && names[0] !== names[1], 'two defs get distinct JS names');
  }

  // لبنات إخبارية جديدة
  code = await gen([{ type: 'lb_costume_num' }]);
  ok(code.indexOf('(__s ? __s.costumeIndex + 1 : 0)') >= 0, 'costume-number reporter');
  code = await gen([{ type: 'lb_backdrop_num' }]);
  ok(code.indexOf('indexOf(__rt.backdrop) + 1') >= 0, 'backdrop-number reporter');
  code = await gen([{ type: 'lb_size' }]);
  ok(code.indexOf('__s.size') >= 0, 'size reporter');

  // لبنات الصوت الجديدة
  code = await gen([{ type: 'lb_sound_play', fields: { SND: 'coin' } }]);
  ok(code.indexOf('__rt.playSound("coin", false)') >= 0, 'sound-play generator');
  code = await gen([{ type: 'lb_sound_play_wait', fields: { SND: 'meow' } }]);
  ok(code.indexOf('__rt.playSound("meow", true)') >= 0, 'sound-play-wait generator');
  code = await gen([{ type: 'lb_stop_sounds' }]);
  ok(code.indexOf('__rt.stopSounds()') >= 0, 'stop-sounds generator');
  code = await gen([{ type: 'lb_volume' }]);
  ok(code.indexOf('__rt.getVolume()') >= 0, 'volume reporter');

  // لبنات أزرار اللمس
  code = await gen([{ type: 'lb_pad_show' }]);
  ok(code.indexOf('__rt.showPad(true)') >= 0, 'pad-show generator');
  code = await gen([{ type: 'lb_pad_hide' }]);
  ok(code.indexOf('__rt.showPad(false)') >= 0, 'pad-hide generator');

  // تكامل: تشغيل صوت + شدة صوت داخل برنامج حقيقي في وضع الاختبار
  {
    Blockly.Events.disable();
    const ws2 = new Blockly.Workspace();
    const jg2 = javascript.javascriptGenerator;
    const flag = ws2.newBlock('lb_flag');
    const play = ws2.newBlock('lb_sound_play_wait');
    play.setFieldValue('coin', 'SND');
    const setv = ws2.newBlock('lb_set_volume');
    const sayv = ws2.newBlock('lb_say');
    const getv = ws2.newBlock('lb_volume');
    flag.getInput('DO').connection.connect(play.previousConnection);
    play.nextConnection.connect(setv.previousConnection);
    setv.nextConnection.connect(sayv.previousConnection);
    sayv.getInput('TEXT').connection.connect(getv.outputConnection);
    const num50 = ws2.newBlock('math_number'); num50.setFieldValue('50', 'NUM');
    setv.getInput('VOL').connection.connect(num50.outputConnection);
    const c2 = jg2.workspaceToCode(ws2);
    const rt5 = new RT.Runtime({ testMode: true });
    const sp5 = rt5.addSprite({ name: 'ر' });
    const fn2 = new AsyncFn('__rt', c2 + '; return __rt;');
    const r2 = await fn2(rt5);
    await r2.greenFlag();
    ok(rt5.tones.some(function (t) { return t[0] === 'sound' && t[1] === 'coin'; }), 'coin sound played end-to-end');
    ok(rt5.getVolume() === 50, 'volume set end-to-end');
    ok(sp5.bubble && sp5.bubble.text === '50', 'volume reported via say');
    Blockly.Events.enable();
  }

  // القبعات: سلسلة «التالي» تُبتلع داخل الجسم (إصلاح v1.6)
  {
    Blockly.Events.disable();
    const ws3 = new Blockly.Workspace();
    const flag = ws3.newBlock('lb_flag');
    const mv = ws3.newBlock('lb_change_x');
    const n10a = ws3.newBlock('math_number'); n10a.setFieldValue('10', 'NUM');
    mv.getInput('DX').connection.connect(n10a.outputConnection);
    flag.nextConnection.connect(mv.previousConnection);
    const c3 = jg.workspaceToCode(ws3);
    ok(c3.indexOf('changeX') > c3.indexOf("on('flag'") && c3.trim().endsWith('});'), 'hat swallows next-chain into body');
    ok(c3.indexOf('changeX') === c3.lastIndexOf('changeX'), 'next-chain not duplicated at top level');
    const rt6 = new RT.Runtime({ testMode: true });
    const sp6 = rt6.addSprite({ name: 'ر' });
    const fn3 = new AsyncFn('__rt', c3 + '; return __rt;');
    const r3 = await fn3(rt6);
    await r3.greenFlag();
    ok(sp6.x === 10, 'next-chain under hat executed without __s error');
    // لبنة «عند النقر على هذا الكائن»: تسجيل عام بلا __s خارج المعالج
    const ws4 = new Blockly.Workspace();
    const clk = ws4.newBlock('lb_click');
    const mv2 = ws4.newBlock('lb_change_x');
    const n10b = ws4.newBlock('math_number'); n10b.setFieldValue('10', 'NUM');
    mv2.getInput('DX').connection.connect(n10b.outputConnection);
    clk.getInput('DO').connection.connect(mv2.previousConnection);
    const c4 = jg.workspaceToCode(ws4);
    ok(c4.indexOf("__s.id") < 0, 'lb_click registers generic click, no __s at top level');
    const fn4 = new AsyncFn('__rt', c4 + '; return __rt;');
    const r4 = await fn4(rt6);
    sp6.x = 0;
    r4.clickSprite(sp6.id);
    await new Promise(res => setTimeout(res, 20));
    ok(sp6.x === 10, 'lb_click fires on sprite click and moves sprite');
    Blockly.Events.enable();
  }

  // شدة الصوت: توليد اللبنتين (v1.7)
  {
    Blockly.Events.disable();
    const ws5 = new Blockly.Workspace();
    const hat5 = ws5.newBlock('lb_when_loudness');
    const lv = ws5.newBlock('math_number'); lv.setFieldValue('30', 'NUM');
    hat5.getInput('LEVEL').connection.connect(lv.outputConnection);
    const say5 = ws5.newBlock('lb_say');
    const loud = ws5.newBlock('lb_loudness');
    say5.getInput('TEXT').connection.connect(loud.outputConnection);
    hat5.getInput('DO').connection.connect(say5.previousConnection);
    const c5 = jg.workspaceToCode(ws5);
    ok(c5.indexOf("when:loudness:' + (30)") >= 0, 'loudness hat generates threshold watcher');
    ok(c5.indexOf('__rt.loudness()') >= 0, 'loudness reporter generates');
    const rt7 = new RT.Runtime({ testMode: true });
    const sp7 = rt7.addSprite({ name: 'ر' });
    rt7.loudnessFn = function () { return 99; };
    const fn5 = new AsyncFn('__rt', c5 + '; return __rt;');
    await fn5(rt7);
    rt7._checkWatchers();
    await new Promise(res => setTimeout(res, 20));
    ok(sp7.bubble && sp7.bubble.text === '99', 'loudness hat fires end-to-end and reporter reports');
    Blockly.Events.enable();
  }

  // أمثلة بمتغيرات: كل لبنة ترتبط بالمتغير نفسه (إصلاح v1.9 — Blockly 11 يتوقع {id})
  {
    Blockly.Events.disable();
    const EX9 = require('../src/examples.js');
    EX9.forEach(function (ex) {
      const wj = JSON.parse(JSON.stringify(ex.ws));
      (wj.blocks.blocks || []).forEach(function s2b(n) {
        if (!n || typeof n !== 'object') return;
        if (n.shadow && !n.block) { n.block = n.shadow; delete n.shadow; }
        if (n.block) s2b(n.block);
        if (n.inputs) Object.keys(n.inputs).forEach(function (i2) { s2b(n.inputs[i2]); });
        if (n.next && n.next.block) s2b(n.next.block);
      });
      if (!wj.variables || !wj.variables.length) return;
      const ws6 = new Blockly.Workspace();
      Blockly.serialization.workspaces.load(wj, ws6);
      const declared = wj.variables[0].id;
      ok(ws6.getVariableMap().getAllVariables().length === wj.variables.length, ex.title + ': no auto-created stray variables');
      let allBound = true;
      ws6.getAllBlocks(false).forEach(function (b) {
        if (b.type.indexOf('variables_') === 0 || b.type === 'math_change') {
          if (b.getFieldValue('VAR') !== declared) allBound = false;
        }
      });
      ok(allBound, ex.title + ': all variable blocks bind to the declared variable');
    });
    Blockly.Events.enable();
  }

  // مراسلات آمنة ضد كائن محذوف (إصلاح v1.10.1)
  {
    Blockly.Events.disable();
    const ws7 = new Blockly.Workspace();
    ['lb_x', 'lb_y', 'lb_dir', 'lb_size', 'lb_costume_num'].forEach(function (ty) {
      const rb = ws7.newBlock(ty);
      const code = JSON.stringify(jg.blockToCode(rb));
      ok(code.indexOf('__s ?') >= 0, ty + ' reporter is null-safe');
    });
    Blockly.Events.enable();
  }

  Blockly.Events.enable();
  console.log('\nنجحت كل الاختبارات: ' + passed + '/' + passed);
}

main().catch(e => { console.error('فشل:', e.message); process.exit(1); });
