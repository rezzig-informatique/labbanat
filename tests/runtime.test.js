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

  // ألوان القلم الحرة (درجة اللون + RGB)
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({});
    await rt.setPenHue(s, 0);
    ok(s.pen.color === '#ff0000', 'hue 0 = red, got ' + s.pen.color);
    await rt.setPenHue(s, 120);
    ok(s.pen.color === '#00ff00', 'hue 120 = green, got ' + s.pen.color);
    await rt.setPenHue(s, 240);
    ok(s.pen.color === '#0000ff', 'hue 240 = blue, got ' + s.pen.color);
    await rt.setPenHue(s, -120);
    ok(s.pen.color === '#0000ff', 'hue -120 wraps to 240, got ' + s.pen.color);
    await rt.setPenHue(s, 480);
    ok(s.pen.color === '#00ff00', 'hue 480 wraps to 120, got ' + s.pen.color);
    await rt.setPenRGB(s, 300, -5, 128.4);
    ok(s.pen.color === '#ff0080', 'rgb clamps and rounds, got ' + s.pen.color);
    await rt.setPenRGB(s, 0, 0, 0);
    ok(s.pen.color === '#000000', 'rgb zero, got ' + s.pen.color);
  }

  // لبنة «الآن» + حدث تجاوز المؤقت
  {
    const rt = new RT.Runtime({ testMode: true });
    const d = new Date();
    ok(rt.currentNow('year') === d.getFullYear(), 'current year');
    ok(rt.currentNow('month') === d.getMonth() + 1, 'current month');
    ok(rt.currentNow('weekday') >= 1 && rt.currentNow('weekday') <= 7, 'weekday in 1..7');
    ok(rt.currentNow('???') === 0, 'unknown part = 0');

    let fired = 0;
    rt.on('when:timer:0.5', async function () { fired++; });
    rt.timerStart -= 1000; // كأن ثانية مرّت
    await rt.tick();
    ok(fired === 1, 'timer watcher fired once, got ' + fired);
    await rt.tick();
    ok(fired === 1, 'timer watcher does not refire while above, got ' + fired);
    rt.timerStart = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    await rt.tick(); // المؤقت الآن تحت العتبة -> إعادة تسليح
    rt.timerStart -= 1000;
    await rt.tick();
    ok(fired === 2, 'timer watcher refires after re-arm, got ' + fired);
  }

  // عدادات المتغيرات من اللبنات
  {
    const rt = new RT.Runtime({ testMode: true });
    await rt.setMonitor('var123', true);
    ok(rt.monitors['var123'] === true, 'monitor shown via block');
    await rt.setMonitor('var123', false);
    ok(!rt.monitors['var123'], 'monitor hidden via block');
    await rt.setMonitor('', true);
    ok(Object.keys(rt.monitors).length === 0, 'empty var id ignored');
    const data = JSON.parse(JSON.stringify(rt.toJSON ? rt.toJSON() : {}));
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

  // المؤثرات
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({});
    await rt.changeEffect(s, 'color', 90);
    ok(s.effects.color === 90, 'changeEffect color +90');
    await rt.changeEffect(s, 'color', 300);
    ok(s.effects.color === 30, 'color effect wraps at 360');
    await rt.setEffect(s, 'ghost', 150);
    ok(s.effects.ghost === 100, 'ghost clamps at 100');
    await rt.clearEffects(s);
    ok(s.effects.color === 0 && s.effects.ghost === 0, 'clearEffects resets');
  }

  // الطبقات
  {
    const rt = new RT.Runtime({ testMode: true });
    const a = rt.addSprite({ name: 'a' });
    const b = rt.addSprite({ name: 'b' });
    const c = rt.addSprite({ name: 'c' });
    await rt.toLayer(a, 'front');
    ok(rt.sprites[2] === a, 'toFront moves sprite to end (top)');
    await rt.toLayer(c, 'back');
    ok(rt.sprites[0] === c, 'toBack moves sprite to start (bottom)');
  }

  // النسخ
  {
    const rt = new RT.Runtime({ testMode: true });
    const s = rt.addSprite({ name: 'بطل', x: 5, y: 6, costumes: ['star'], size: 80 });
    let cloneRan = 0;
    let cloneSprite = null;
    rt.on('clone', async (c) => { cloneRan++; cloneSprite = c; });
    await rt.createClone(s, 'myself');
    await new Promise(r => setTimeout(r, 10));
    ok(cloneRan === 1, 'clone event fired');
    ok(cloneSprite && cloneSprite.isClone && cloneSprite.x === 5 && cloneSprite.costume === 'star' && cloneSprite.size === 80,
      'clone copies state and is marked');
    ok(rt.sprites.length === 2, 'clone added to stage');
    let stopped = false;
    try { await rt.deleteClone(cloneSprite); } catch (e) { stopped = !!e.isStop; }
    ok(stopped && rt.sprites.length === 1, 'deleteClone removes clone and stops its script');
    // greenFlag يمسح النسخ
    await rt.createClone(s, 'myself');
    await rt.greenFlag();
    ok(rt.sprites.every(x => !x.isClone), 'greenFlag removes all clones');
  }

  // حدث الخلفية
  {
    const rt = new RT.Runtime({ testMode: true });
    let hit = 0;
    rt.on('backdrop:night', async () => { hit++; });
    await rt.setBackdrop('night');
    await new Promise(r => setTimeout(r, 10));
    ok(hit === 1 && rt.backdrop === 'night', 'backdrop-change event fires');
    await rt.nextBackdrop();
    ok(rt.backdrop !== 'night', 'nextBackdrop cycles');
  }

  // الآلات الموسيقية
  {
    const rt = new RT.Runtime({ testMode: true });
    await rt.playTone(440, 0.5, 'sawtooth');
    ok(rt.tones[0][2] === 'sawtooth', 'instrument recorded');
    await rt.playTone(440, 0.5, 'bogus');
    ok(rt.tones[1][2] === 'sine', 'bogus instrument falls back to sine');
  }

  // الحفظ والاستعادة: المتغيرات والعدادات والصور والخلفيات، ولا نسخ مؤقتة
  {
    const rt = new RT.Runtime({ testMode: true });
    rt.addSprite({ name: 'ر', costumes: ['img:رسمة 1'] });
    rt.vars['v1'] = 42;
    rt.vars['L1'] = [1, 2, 3];
    rt.monitors['v1'] = true;
    rt.monitorPos['v1'] = { x: 0.1, y: 0.2 };
    rt.imageData['img:رسمة 1'] = 'data:image/png;base64,AAAA';
    rt.backdrops.push('img:خلفية');
    rt.backdrop = 'img:خلفية';
    await rt.createClone(rt.sprites[0], 'myself');
    const data = rt.serialize();
    ok(data.sprites.length === 1, 'serialize excludes clones');
    const rt2 = new RT.Runtime({ testMode: true });
    rt2.loadState(JSON.parse(JSON.stringify(data)));
    ok(rt2.vars['v1'] === 42 && JSON.stringify(rt2.vars['L1']) === '[1,2,3]', 'vars survive roundtrip');
    ok(rt2.monitors['v1'] === true && rt2.monitorPos['v1'].x === 0.1, 'monitors survive roundtrip');
    ok(rt2.imageData['img:رسمة 1'].indexOf('data:image/png') === 0, 'images survive roundtrip');
    ok(rt2.backdrop === 'img:خلفية' && rt2.backdrops.indexOf('img:خلفية') >= 0, 'custom backdrop list survives');
    ok(rt2.sprites[0].costumes[0] === 'img:رسمة 1', 'sprite costume key survives');
  }

  // مكتبة الأصوات: تسجيل وضع الاختبار، الانتظار يحسب المدة، الإيقاف لا يرمي
  {
    const rt = new RT.Runtime({ testMode: true });
    await rt.playSound('coin', true);
    ok(rt.tones.length === 1 && rt.tones[0][0] === 'sound' && rt.tones[0][1] === 'coin' && rt.tones[0][2] === 'wait', 'playSound wait logs in testMode');
    ok(rt.waitedTotal >= 0.29 && rt.waitedTotal <= 0.31, 'playSound wait adds sound duration (0.3s for coin)');
    await rt.playSound('boom', false);
    ok(rt.tones[1][2] === 'now', 'playSound no-wait logs now');
    await rt.stopSounds();
    ok(true, 'stopSounds safe without audio engine');
    await rt.playSound('rec:تسجيل 1', true);
    ok(rt.tones[2][1] === 'rec:تسجيل 1', 'recorded sound name passes through');
  }

  // شدة الصوت: ضبط وتغيير وحصر بين 0 و100
  {
    const rt = new RT.Runtime({ testMode: true });
    await rt.setVolume(40);
    ok(rt.getVolume() === 40, 'setVolume 40');
    await rt.changeVolume(-15);
    ok(rt.getVolume() === 25, 'changeVolume -15');
    await rt.setVolume(250);
    ok(rt.getVolume() === 100, 'volume clamps at 100');
    await rt.changeVolume(-500);
    ok(rt.getVolume() === 0, 'volume clamps at 0');
    const data = JSON.parse(JSON.stringify(rt.serialize()));
    const rt2 = new RT.Runtime({ testMode: true });
    rt2.loadState(data);
    ok(rt2.getVolume() === 0, 'volume survives save/load roundtrip');
  }

  // الأصوات المسجلة تُحفظ في المشروع
  {
    const rt = new RT.Runtime({ testMode: true });
    rt.soundsData['تسجيل 1'] = { data: 'data:audio/webm;base64,AAAA', dur: 1.5 };
    const data = JSON.parse(JSON.stringify(rt.serialize()));
    const rt2 = new RT.Runtime({ testMode: true });
    rt2.loadState(data);
    ok(rt2.soundsData['تسجيل 1'] && rt2.soundsData['تسجيل 1'].dur === 1.5, 'recorded sounds survive save/load roundtrip');
  }

  // أزرار اللمس: ردّة onpad تُستدعى بالقيمة الصحيحة
  {
    const rt = new RT.Runtime({ testMode: true });
    const calls = [];
    rt.onpad = function (show) { calls.push(show); };
    await rt.showPad(true);
    await rt.showPad(false);
    ok(calls.length === 2 && calls[0] === true && calls[1] === false, 'showPad toggles onpad callback');
  }

  // حالة زر الفأرة
  {
    const rt = new RT.Runtime({ testMode: true });
    ok(rt.mouseDown() === false, 'mouseDown defaults to false');
    rt.input.mouseDown = true;
    ok(rt.mouseDown() === true, 'mouseDown reflects input state');
  }

  // القوائم: listGet يهيئ مصفوفة فارغة ويحفظها في vars، وتُحفظ في المشروع
  {
    const rt = new RT.Runtime({ testMode: true });
    const L = rt.listGet('L1');
    ok(Array.isArray(L) && L.length === 0, 'listGet initializes an empty array');
    L.push('أ'); L.push(2);
    ok(rt.vars['L1'] === L, 'list is stored in rt.vars (watchers read it)');
    ok(rt.listGet('L1') === L, 'listGet does not reset an existing array');
    rt.vars['L2'] = 'لست قائمة';
    ok(Array.isArray(rt.listGet('L2')), 'listGet repairs a non-array value');
    const snap = rt.serialize();
    const rt2 = new RT.Runtime({ testMode: true });
    rt2.loadState(snap);
    ok(JSON.stringify(rt2.vars['L1']) === '["أ",2]', 'lists survive save/load round trip');
  }

  // شدة الصوت: مراسل + قبعة حدّية (v1.7)
  {
    const rt9 = new RT.Runtime({ testMode: true });
    ok(rt9.loudness() === 0, 'loudness is 0 without mic provider');
    let lvl = 0;
    rt9.loudnessFn = function () { return lvl; };
    ok(rt9.loudness() === 0, 'loudness reads provider');
    lvl = 57.4;
    ok(rt9.loudness() === 57, 'loudness rounds provider value');
    lvl = 30;
    let fired = 0;
    const tick2 = function () { return new Promise(function (res) { setTimeout(res, 5); }); };
    rt9.on('when:loudness:50', async function () { fired++; });
    rt9._checkWatchers(); await tick2();
    ok(fired === 0, 'loudness hat quiet below threshold');
    lvl = 80; rt9._checkWatchers(); await tick2();
    ok(fired === 1, 'loudness hat fires on threshold crossing');
    rt9._checkWatchers(); await tick2();
    ok(fired === 1, 'loudness hat does not refire while still above');
    lvl = 10; rt9._checkWatchers(); await tick2();
    lvl = 90; rt9._checkWatchers(); await tick2();
    ok(fired === 2, 'loudness hat rearms after dropping below');
  }

  // كائن محذوف: اللبنات بلا أثر بدل خطأ (إصلاح v1.10.1)
  {
    const rt10 = new RT.Runtime({ testMode: true });
    let errs10 = 0;
    rt10.onerror = function () { errs10++; };
    await rt10.changeX(null, 10);
    ok(errs10 === 0, 'changeX(null) is a no-op');
    const ans = await rt10.ask(null, 'س؟');
    ok(ans === '' && errs10 === 0, 'ask(null) returns empty without error');
    ok(rt10.touching(null, 'edge') === false, 'touching(null) is false');
    ok(rt10.distanceTo(null, 'edge') === 0, 'distanceTo(null) is 0');
    const sp10 = rt10.addSprite({ name: 'ر' });
    rt10.on('flag', async function (__s) {
      await rt10.wait(0.02);
      await rt10.changeX(__s, 10);
      await rt10.glide(__s, 0.01, 0, 0);
      await rt10.say(__s, 'نص');
    });
    const gp = rt10.greenFlag();
    setTimeout(function () { rt10.removeSprite(sp10.id); }, 10);
    await gp;
    await new Promise(function (res) { setTimeout(res, 120); });
    ok(errs10 === 0, 'script on sprite deleted mid-run produces no errors');
    rt10.clearHandlers();
    rt10.on('flag', async function (__s) { await rt10.changeX(__s, 5); });
    await rt10.greenFlag();
    ok(errs10 === 0, 'green flag with zero sprites produces no errors');
  }

  console.log('\nنجحت كل الاختبارات: ' + passed + '/' + passed);
}

main().catch(e => { console.error('فشل:', e.message); process.exit(1); });
