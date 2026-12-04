/*
 * لبنات — اختبارات محرك التشغيل (تعمل بـ Node بدون متصفح)
 * التشغيل: node tests/runtime.test.js
 */
'use strict';
const assert = require('assert');
const RT = require('../src/runtime.js');

let passed = 0;
function ok(cond, name) {
  assert(cond, name);
  passed++;
  console.log('  ✓ ' + name);
}

async function main() {
  console.log('اختبارات المحرك:');

  // الاتجاه والحركة
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({ x: 0, y: 0, dir: 90 });
    await rt.move(s, 50);
    ok(Math.abs(s.x - 50) < 1e-9 && Math.abs(s.y) < 1e-9, 'move 50 steps at dir 90 → x=50');
    await rt.pointDir(s, 0);
    await rt.move(s, 20);
    ok(Math.abs(s.x - 50) < 1e-9 && Math.abs(s.y - 20) < 1e-9, 'dir 0 moves up (y+)');
    await rt.turnRight(s, 90);
    ok(s.dir === 90, 'turnRight 90 from 0 → 90');
    await rt.turnLeft(s, 200);
    ok(s.dir === -110, 'turnLeft 200 → normalized -110');
  }

  // الارتداد عند الحافة
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({ x: 250, y: 0, dir: 90 });
    await rt.bounce(s);
    ok(s.x === 240 && s.dir === -90, 'bounce at right edge flips dir to -90 and clamps x');
    const s2 = rt.addSprite({ x: 0, y: 200, dir: 0 });
    await rt.bounce(s2);
    ok(s2.y === 180 && s2.dir === 180, 'bounce at top edge: dir 0 → 180');
  }

  // الانزلاق
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({ x: 0, y: 0 });
    await rt.glide(s, 1.5, 100, -60);
    ok(s.x === 100 && s.y === -60, 'glide reaches exact target');
    ok(Math.abs(rt.waitedTotal - 1.5) < 1e-9, 'glide accounts its duration');
  }

  // القلم
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({ x: 0, y: 0 });
    await rt.penDown(s);
    await rt.move(s, 30);
    await rt.penUp(s);
    ok(rt.penStrokes.length === 1, 'one pen stroke recorded');
    const pts = rt.penStrokes[0].points;
    ok(pts.length >= 2 && Math.abs(pts[pts.length - 1][0] - 30) < 1e-9, 'stroke ends at x=30');
    await rt.clearPen();
    ok(rt.penStrokes.length === 0, 'clearPen empties strokes');
  }

  // الختم
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({ x: 10, y: 20, costumes: ['star'] });
    await rt.stamp(s);
    ok(rt.stamps.length === 1 && rt.stamps[0].costume === 'star' && rt.stamps[0].x === 10, 'stamp records costume and position');
  }

  // الرسائل (broadcast)
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({});
    let got = 0;
    rt.on('broadcast:ابدأ', async () => { got++; });
    await rt.broadcast('ابدأ');
    ok(got === 1, 'broadcast reaches its handler');
    let order = [];
    rt.on('broadcast:مرحلة', async () => { await rt.wait(1); order.push('done'); });
    await rt.broadcastAndWait('مرحلة');
    ok(order[0] === 'done', 'broadcastAndWait waits for handler completion');
    ok(s.visible, 'sprite still sane');
  }

  // المفاتيح والأحداث
  {
    const rt = new RT.Runtime({ testMode: true });
    let hits = 0;
    rt.on('key:Space', async () => { hits++; });
    rt.on('key:any', async () => { hits += 10; });
    rt.emitKey('Space');
    await new Promise(r => setTimeout(r, 10));
    ok(hits === 11, 'key event fires specific + any handlers');
  }

  // اللمس والمسافة
  {
    const rt = new RT.Runtime({ testMode: true });
    const a = rt.addSprite({ name: 'أ', x: 0, y: 0 });
    rt.addSprite({ name: 'ب', x: 40, y: 0 });
    ok(rt.touching(a, 'ب') === true, 'sprites 40 apart touch (radii 28+28)');
    await rt.goTo(a, 200, 0);
    ok(rt.touching(a, 'ب') === false, 'far sprites do not touch');
    ok(rt.distanceTo(a, 'ب') === 160, 'distanceTo = 160');
    await rt.goTo(a, 240, 0);
    ok(rt.touching(a, 'edge') === true, 'x=240 counts as touching edge');
  }

  // المؤقت والسرعة
  {
    const rt = new RT.Runtime({ testMode: true });
    const t0 = rt.timer();
    await rt.resetTimer();
    ok(rt.timer() >= 0 && t0 >= 0, 'timer non-negative after reset');
  }

  // الإيقاف
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({});
    let after = false;
    const p = (async () => {
      try {
        await rt.move(s, 10);
        await rt.stopThis();
        after = true;
      } catch (e) { if (!e.isStop) throw e; }
    })();
    await p;
    ok(after === false, 'stopThis aborts the script');
    rt.stopAll();
    let threw = false;
    try { await rt.tick(); } catch (e) { threw = !!e.isStop; }
    ok(threw, 'stopAll makes ticks throw');
  }

  // الحفظ والاسترجاع
  {
    const rt = new RT.Runtime({ testMode: true });
    rt.addSprite({ name: 'روبوت 1', x: 33, y: -7, costumes: ['rocket'], size: 120 });
    const data = rt.serialize();
    const rt2 = new RT.Runtime({ testMode: true });
    rt2.loadState(data);
    ok(rt2.sprites.length === 1 && rt2.sprites[0].x === 33 && rt2.sprites[0].costume === 'rocket' && rt2.sprites[0].size === 120,
      'serialize/loadState round-trips sprite state');
  }

  // الصوت في وضع الاختبار
  {
    const rt = new RT.Runtime({ testMode: true });
    await rt.playTone(440, 0.5);
    await rt.playDrum('boom', 0.25);
    ok(rt.tones.length === 2 && rt.tones[0][0] === 440 && rt.tones[1][0] === 'drum:boom', 'tones recorded in test mode');
  }

  console.log('\nنجحت كل الاختبارات: ' + passed + '/' + passed);
}

main().catch(e => { console.error('فشل:', e.message); process.exit(1); });
