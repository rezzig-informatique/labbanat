#!/usr/bin/env node
/*
 * لبنات — سكربت البناء: يدمج كل المصادر في ملف HTML واحد يعمل دون إنترنت.
 * الاستخدام: node build.js   →  dist/labbanat.html
 * كود خاص: فاتح رزيق — رزيق للإعلام الآلي (Rezzig Informatique) — الترخيص: MIT
 */
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const VENDOR = path.join(SRC, 'vendor');
const DIST = path.join(__dirname, 'dist');

function read(p) { return fs.readFileSync(p, 'utf8'); }

// نمنع كسر وسم </script> داخل الشيفرة المضمّنة
function safe(code, name) {
  const out = code.replace(/<\/script/gi, '<\\/script');
  return '/* ===== ' + name + ' ===== */\n' + out;
}

let html = read(path.join(SRC, 'template.html'));
const VERSION = JSON.parse(read(path.join(__dirname, 'package.json'))).version;
html = html.split('__VERSION__').join(VERSION);

const parts = {
  '__BLOCKLY_CORE__': safe(read(path.join(VENDOR, 'blockly_compressed.js')), 'Blockly core 13.5.0 — Apache-2.0 — (c) Google'),
  '__BLOCKLY_BLOCKS__': safe(read(path.join(VENDOR, 'blocks_compressed.js')), 'Blockly blocks — Apache-2.0 — (c) Google'),
  '__BLOCKLY_JS_GEN__': safe(read(path.join(VENDOR, 'javascript_compressed.js')), 'Blockly JavaScript generator — Apache-2.0 — (c) Google'),
  '__BLOCKLY_AR__': safe(read(path.join(VENDOR, 'ar.js')), 'Blockly Arabic messages — Apache-2.0 — (c) Google'),
  '__RUNTIME__': safe(read(path.join(SRC, 'runtime.js')), 'لبنات — محرك التشغيل — MIT'),
  '__BLOCKS__': safe(read(path.join(SRC, 'blocks.js')), 'لبنات — اللبنات العربية — MIT'),
  '__EXAMPLES__': safe(read(path.join(SRC, 'examples.js')), 'لبنات — مشاريع الأمثلة — MIT'),
  '__APP__': safe(read(path.join(SRC, 'app.js')), 'لبنات — واجهة التطبيق — MIT')
};

for (const [ph, code] of Object.entries(parts)) {
  if (!html.includes('/*' + ph + '*/')) throw new Error('placeholder missing: ' + ph);
  html = html.replace('/*' + ph + '*/', function () { return code; });
}

const license =
  '<!--\n' +
  '  لبنات (Labbanat) v0.2 — برنامج برمجة باللبنات للأطفال، عربي بالكامل ويعمل دون إنترنت.\n' +
  '  الكود الخاص: فاتح رزيق — رزيق للإعلام الآلي (Rezzig Informatique) — رخصة MIT.\n' +
  '  يستخدم Blockly 13.5.0 (محرك اللبنات) — (c) Google — رخصة Apache-2.0 (انظر ملف NOTICES).\n' +
  '  لا يحتوي أي كود أو أصول من برنامج Scratch.\n' +
  '  بني في: ' + new Date().toISOString() + '\n' +
  '-->';
html = html.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n' + license);

fs.mkdirSync(DIST, { recursive: true });
const out = path.join(DIST, 'labbanat.html');
fs.writeFileSync(out, html, 'utf8');
console.log('OK: ' + out + ' (' + Math.round(fs.statSync(out).size / 1024) + ' KB)');
