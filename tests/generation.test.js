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

  Blockly.Events.enable();
  console.log('\nنجحت كل الاختبارات: ' + passed + '/' + passed);
}

main().catch(e => { console.error('فشل:', e.message); process.exit(1); });
