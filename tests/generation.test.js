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

  // لبنات إخبارية جديدة
  code = await gen([{ type: 'lb_costume_num' }]);
  ok(code.indexOf('(__s.costumeIndex + 1)') >= 0, 'costume-number reporter');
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

  Blockly.Events.enable();
  console.log('\nنجحت كل الاختبارات: ' + passed + '/' + passed);
}

main().catch(e => { console.error('فشل:', e.message); process.exit(1); });
