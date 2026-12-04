/*
 * لبنات — اختبار سلامة الأمثلة والقوالب: كل نوع لبنة مستعمل يجب أن يكون معرّفاً
 * Examples/templates integrity test: every block type used anywhere must be defined.
 * التشغيل / run: node tests/examples.test.js
 *
 * يفشل فوراً إذا استعمل مثال أو قالب أو صندوق الأدوات نوع لبنة غير معرّف
 * في src/blocks.js أو في لبنات Blockly الجاهزة — وهو الخلل الذي أبلغ عنه وكيل النشر.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const V = p => require(path.join('..', 'src', 'vendor', p));

const Blockly = V('blockly_compressed.js');
V('blocks_compressed.js');
globalThis.javascript = V('javascript_compressed.js');
Object.assign(Blockly.Msg, V('ar.js'));
const RT = require('../src/runtime.js');
const LB = require('../src/blocks.js');
const EX = require('../src/examples.js');

let passed = 0;
function ok(cond, name) { assert(cond, name); passed++; console.log('  ✓ ' + name); }

const rt = new RT.Runtime({ testMode: true });
rt.addSprite({ name: 'روبوت 1' });
LB.defineBlocks(Blockly, rt);
Blockly.Events.disable();
const jg = javascript.javascriptGenerator;

// يجمع كل أنواع اللبنات من شجرة JSON (لبنات وظلال ومداخل وسلاسل next)
function collectTypes(node, out) {
  if (!node || typeof node !== 'object') return;
  if (node.type) out.push(node.type);
  if (node.block) collectTypes(node.block, out);
  if (node.shadow) collectTypes(node.shadow, out);
  if (node.inputs) Object.keys(node.inputs).forEach(function (k) { collectTypes(node.inputs[k], out); });
  if (node.next) collectTypes(node.next, out);
  if (Array.isArray(node)) node.forEach(function (n) { collectTypes(n, out); });
}

// تحويل الظلال إلى لبنات حقيقية (تفكيك الظلال يحتاج DOM غير المتوفر في Node)
function shadowToBlock(n) {
  if (!n || typeof n !== 'object') return;
  if (n.shadow && !n.block) { n.block = n.shadow; delete n.shadow; }
  if (n.block) shadowToBlock(n.block);
  if (n.shadow) shadowToBlock(n.shadow);
  if (n.inputs) Object.keys(n.inputs).forEach(function (k) { shadowToBlock(n.inputs[k]); });
  if (n.next && n.next.block) shadowToBlock(n.next.block);
}

function checkWsJson(wj, label) {
  const types = [];
  collectTypes((wj.blocks && wj.blocks.blocks) || [], types);
  ok(types.length > 0, label + ': contains blocks');
  const unknown = types.filter(function (t) { return !Blockly.Blocks[t]; });
  assert.strictEqual(unknown.length, 0, label + ': unknown block types: ' + unknown.join(', '));
  ok(true, label + ': all ' + types.length + ' block type refs are defined');
  const noGen = types.filter(function (t) { return t.indexOf('lb_') === 0 && !jg.forBlock[t]; });
  assert.strictEqual(noGen.length, 0, label + ': lb_ blocks without code generator: ' + noGen.join(', '));
  ok(true, label + ': every lb_ block has a code generator');
}

// 1) كل مثال جاهز: أنواع لبناته معرّفة + يحمَّل عبر المسلسل الحقيقي دون استثناء
EX.forEach(function (ex) {
  const wj = JSON.parse(JSON.stringify(ex.ws));
  checkWsJson(wj, 'example «' + ex.title + '»');
  (wj.blocks.blocks || []).forEach(shadowToBlock);
  const ws = new Blockly.Workspace();
  let threw = null;
  try { Blockly.serialization.workspaces.load(wj, ws); } catch (e) { threw = e; }
  assert.strictEqual(threw, null, 'example «' + ex.title + '» failed to load: ' + (threw && threw.message));
  ok(true, 'example «' + ex.title + '» loads through the real serializer');
});

// 2) صندوق الأدوات: كل لبنة معروضة معرّفة
{
  const types = [];
  LB.TOOLBOX.contents.forEach(function (cat) {
    (cat.contents || []).forEach(function (item) {
      if (item.kind === 'block' && item.type) types.push(item.type);
    });
  });
  const unknown = types.filter(function (t) { return !Blockly.Blocks[t]; });
  assert.strictEqual(unknown.length, 0, 'toolbox has unknown block types: ' + unknown.join(', '));
  ok(true, 'toolbox: all ' + types.length + ' listed block types are defined');
  const noGen = types.filter(function (t) { return t.indexOf('lb_') === 0 && !jg.forBlock[t]; });
  assert.strictEqual(noGen.length, 0, 'toolbox lb_ blocks without code generator: ' + noGen.join(', '));
  ok(true, 'toolbox: every lb_ block has a code generator');
}

// 3) قالب الترحيب في app.js: يُستخرج من المصدر ويُفحص مثل أي مثال
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const start = src.indexOf('const welcome = {');
  assert(start >= 0, 'welcome template found in app.js');
  let i = src.indexOf('{', start), depth = 0, end = -1;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  assert(end > start, 'welcome template braces balanced');
  const literal = src.substring(src.indexOf('{', start), end);
  const num = function (n) { return { shadow: { type: 'math_number', fields: { NUM: n } } }; };
  const txt = function (t) { return { shadow: { type: 'text', fields: { TEXT: t } } }; };
  const welcome = (new Function('num', 'txt', 'return (' + literal + ');'))(num, txt);
  checkWsJson(welcome, 'welcome template (app.js)');
  (welcome.blocks.blocks || []).forEach(shadowToBlock);
  const ws = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(JSON.parse(JSON.stringify(welcome)), ws);
  ok(true, 'welcome template loads through the real serializer');
}

// 4) كل نوع lb_ معرّف يجب أن يكون له مولّد شيفرة (حماية من لبنة بلا ترجمة)
{
  const lbDefined = Object.keys(Blockly.Blocks).filter(function (t) { return t.indexOf('lb_') === 0; });
  const noGen = lbDefined.filter(function (t) { return !jg.forBlock[t]; });
  assert.strictEqual(noGen.length, 0, 'defined lb_ blocks without generator: ' + noGen.join(', '));
  ok(true, 'all ' + lbDefined.length + ' defined lb_ blocks have code generators');
}

console.log('examples/templates integrity: ' + passed + ' checks passed');
