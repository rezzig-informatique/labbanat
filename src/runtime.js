/*
 * لبنات (Labbanat) — محرك التشغيل
 * كود خاص: فاتح رزيق — رزيق للإعلام الآلي (Rezzig Informatique)
 * الترخيص: MIT — هذا الملف لا يحتوي أي كود من سكراتش.
 * يعمل في المتصفح وفي Node (للاختبارات) بدون أي اعتماد على DOM.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LabbanatRuntime = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  const STAGE_W = 480;
  const STAGE_H = 360;

  const COSTUMES = ['robot', 'rocket', 'star', 'butterfly', 'ball', 'car', 'fish', 'arrow'];
  const BACKDROPS = ['sky', 'night', 'grid', 'sand', 'grass', 'white'];

  class StopScript extends Error {
    constructor() { super('stop'); this.isStop = true; }
  }

  function now() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }
  function delay(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function frame() {
    return new Promise(function (res) {
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { res(); });
      else setTimeout(res, 16);
    });
  }
  function deg2rad(d) { return d * Math.PI / 180; }
  // اتجاه سكراتش: 90 = يمين، 0 = أعلى، -90 = يسار، 180 = أسفل
  function dirVec(dir) { const r = deg2rad(dir); return [Math.sin(r), Math.cos(r)]; }
  function normDir(d) {
    d = d % 360;
    if (d > 180) d -= 360;
    if (d <= -180) d += 360;
    return d;
  }
  function num(v, fallback) {
    const n = parseFloat(v);
    return isNaN(n) ? (fallback || 0) : n;
  }

  let spriteCounter = 0;

  class Sprite {
    constructor(rt, opts) {
      opts = opts || {};
      this.rt = rt;
      this.id = 's' + (++spriteCounter);
      this.name = opts.name || ('كائن ' + spriteCounter);
      this.x = num(opts.x, 0);
      this.y = num(opts.y, 0);
      this.dir = opts.dir != null ? num(opts.dir, 90) : 90;
      this.size = opts.size != null ? num(opts.size, 100) : 100; // نسبة مئوية
      this.visible = opts.visible !== false;
      this.costumes = (opts.costumes && opts.costumes.length) ? opts.costumes.slice() : ['robot'];
      this.costumeIndex = 0;
      this.rotationStyle = 'all'; // all | leftright | none
      this.pen = { down: false, color: '#e11d48', size: 3 };
      this.bubble = null; // {kind:'say'|'think', text}
      this.effects = { color: 0, ghost: 0 }; // color: درجة تدوير اللون، ghost: 0..100 شفافية
      this.isClone = !!opts.isClone;
    }
    get costume() { return this.costumes[this.costumeIndex % this.costumes.length]; }
    radius() { return 28 * this.size / 100; }
  }

  class Runtime {
    constructor(opts) {
      opts = opts || {};
      this.sprites = [];
      this.backdrops = BACKDROPS.slice();
      this.backdrop = opts.backdrop || 'sky';
      this.penStrokes = []; // [{owner,color,size,points:[[x,y]...],done}]
      this.stamps = [];     // [{costume,x,y,dir,size}]
      this.handlers = {};   // event -> [async fn(sprite)]
      this.running = 0;
      this.stopped = false;
      this.speed = opts.speed != null ? opts.speed : 0.8; // 0..1
      this.testMode = !!opts.testMode;
      this.tickCount = 0;
      this.waitedTotal = 0; // للاختبارات
      this.tones = [];      // تسجيل النغمات في وضع الاختبار
      this.volume = 100;    // شدة الصوت 0..100
      this.soundsData = {}; // الأصوات المسجلة: الاسم -> {data: dataURL, dur: ثوانٍ}
      this.onpad = null;    // ردّة تفعيل/إخفاء أزرار اللمس (يضبطها التطبيق)
      this.timerStart = now();
      this.input = opts.input || { mouseX: 0, mouseY: 0, keys: new Set() };
      this.audio = opts.audio || null;   // playTone(freq, secs)
      this.asker = opts.asker || null;   // async (question, sprite) => answer
      this.onchange = opts.onchange || null;
      this.answer = '';
      this.vars = {};        // قيم المتغيرات والقوائم (مفتاحها معرّف المتغير في Blockly)
      this._watcherFired = {}; // مفاتيح مراقبة الأحداث التي أُطلقت
      this.monitors = {};    // معرّف متغير -> true إذا كان عداده ظاهراً على المسرح
      this.monitorMode = {}; // معرّف متغير -> {mode:'slider', min, max} لعرض المنزلق
      this.monitorPos = {};  // معرّف متغير -> {x, y} موضع العداد على المسرح (نسبة 0..1)
      this.imageData = {};   // 'img:الاسم' -> dataURL للصور المرفوعة والمرسومة (تُحفظ مع المشروع)
    }

    addSprite(opts) {
      const s = new Sprite(this, opts || {});
      this.sprites.push(s);
      this.changed();
      return s;
    }
    removeSprite(id) {
      this.sprites = this.sprites.filter(function (s) { return s.id !== id; });
      this.changed();
    }
    spriteByName(name) {
      return this.sprites.find(function (s) { return s.name === name; }) || null;
    }
    changed() { if (this.onchange) { try { this.onchange(); } catch (e) { /* ignore */ } } }

    // ---------- الأحداث ----------
    on(event, fn) {
      (this.handlers[event] = this.handlers[event] || []).push(fn);
    }
    clearHandlers() { this.handlers = {}; this._watcherFired = {}; }
    _launch(fn, sprite) {
      this.running++;
      const self = this;
      return Promise.resolve()
        .then(function () { return fn(sprite); })
        .catch(function (e) {
          if (!(e && e.isStop)) {
            if (self.onerror) self.onerror(e);
            else if (typeof console !== 'undefined') console.error(e);
          }
        })
        .finally(function () { self.running--; });
    }
    emit(event, sprite) {
      const list = this.handlers[event] || [];
      const self = this;
      return list.map(function (fn) { return self._launch(fn, sprite || (self.sprites[0] || null)); });
    }
    emitKey(key) {
      const proms = this.emit('key:' + key);
      return proms.concat(this.emit('key:any'));
    }
    clickSprite(id) {
      const s = this.sprites.find(function (x) { return x.id === id; }) || null;
      const a = this.emit('click', s);
      return a.concat(this.emit('click:' + id, s));
    }
    // زر العلم الأخضر: يعيد الضبط ثم يشغّل كل معالجات "عند النقر على العلم"
    async greenFlag() {
      this.stopAll();
      this.stopped = false;
      this.sprites = this.sprites.filter(function (x) { return !x.isClone; }); // النسخ تختفي عند العلم
      this.timerStart = now();
      this.penStrokes = [];
      this.stamps = [];
      this.changed();
      this._startWatchers();
      const proms = this.emit('flag');
      await Promise.all(proms);
    }
    async broadcast(msg) {
      this.emit('broadcast:' + String(msg));
      await this.tick();
    }
    async broadcastAndWait(msg) {
      const proms = this.emit('broadcast:' + String(msg));
      await Promise.all(proms);
    }

    // ---------- الإيقاع ----------
    async tick() {
      this.tickCount++;
      if (this.stopped) throw new StopScript();
      this._checkWatchers();
      this.changed();
      if (this.testMode) return;
      if (this.speed >= 0.99) { await frame(); return; }
      const ms = Math.round((1 - this.speed) * 150);
      if (ms > 0) await delay(ms);
      else await frame();
    }
    async wait(secs) {
      secs = Math.max(0, num(secs, 0));
      if (this.testMode) { this.waitedTotal += secs; await this.tick(); return; }
      const t0 = now();
      while ((now() - t0) / 1000 < secs) {
        if (this.stopped) throw new StopScript();
        await frame();
        this.changed();
      }
    }

    // ---------- الحركة ----------
    _notePen(s, fromX, fromY) {
      if (!s.pen.down) return;
      let st = this.penStrokes[this.penStrokes.length - 1];
      if (!st || st.owner !== s.id || st.color !== s.pen.color || st.size !== s.pen.size || st.done) {
        st = { owner: s.id, color: s.pen.color, size: s.pen.size, points: [], done: false };
        this.penStrokes.push(st);
      }
      if (st.points.length === 0) st.points.push([fromX, fromY]);
      st.points.push([s.x, s.y]);
    }
    async move(s, steps) {
      steps = num(steps, 0);
      const fx = s.x, fy = s.y;
      const v = dirVec(s.dir);
      s.x += v[0] * steps;
      s.y += v[1] * steps;
      this._notePen(s, fx, fy);
      await this.tick();
    }
    async turnRight(s, deg) { s.dir = normDir(s.dir + num(deg, 0)); await this.tick(); }
    async turnLeft(s, deg) { s.dir = normDir(s.dir - num(deg, 0)); await this.tick(); }
    async pointDir(s, deg) { s.dir = normDir(num(deg, 90)); await this.tick(); }
    async pointTowards(s, target) {
      const t = this._targetPos(s, target);
      if (!t) { await this.tick(); return; }
      const dx = t[0] - s.x, dy = t[1] - s.y;
      if (dx !== 0 || dy !== 0) s.dir = normDir(Math.atan2(dx, dy) * 180 / Math.PI);
      await this.tick();
    }
    _targetPos(s, target) {
      if (target === 'mouse') return [this.input.mouseX, this.input.mouseY];
      if (target === 'random') {
        return [Math.round((Math.random() * 2 - 1) * STAGE_W / 2),
                Math.round((Math.random() * 2 - 1) * STAGE_H / 2)];
      }
      const o = this.spriteByName(target);
      return o ? [o.x, o.y] : null;
    }
    async goTo(s, x, y) {
      const fx = s.x, fy = s.y;
      s.x = num(x, 0); s.y = num(y, 0);
      this._notePen(s, fx, fy);
      await this.tick();
    }
    async goToTarget(s, target) {
      const t = this._targetPos(s, target);
      if (t) { const fx = s.x, fy = s.y; s.x = t[0]; s.y = t[1]; this._notePen(s, fx, fy); }
      await this.tick();
    }
    async glide(s, secs, x, y) {
      secs = Math.max(0, num(secs, 0));
      x = num(x, 0); y = num(y, 0);
      const x0 = s.x, y0 = s.y;
      if (this.testMode || secs === 0) {
        s.x = x; s.y = y; this._notePen(s, x0, y0);
        this.waitedTotal += secs;
        await this.tick();
        return;
      }
      const t0 = now();
      const dur = secs * 1000;
      while (true) {
        if (this.stopped) throw new StopScript();
        const p = Math.min(1, (now() - t0) / dur);
        const fx = s.x, fy = s.y;
        s.x = x0 + (x - x0) * p;
        s.y = y0 + (y - y0) * p;
        this._notePen(s, fx, fy);
        this.changed();
        if (p >= 1) break;
        await frame();
      }
    }
    async changeX(s, dx) { const fx = s.x, fy = s.y; s.x += num(dx, 0); this._notePen(s, fx, fy); await this.tick(); }
    async changeY(s, dy) { const fx = s.x, fy = s.y; s.y += num(dy, 0); this._notePen(s, fx, fy); await this.tick(); }
    async setX(s, x) { const fx = s.x, fy = s.y; s.x = num(x, 0); this._notePen(s, fx, fy); await this.tick(); }
    async setY(s, y) { const fx = s.x, fy = s.y; s.y = num(y, 0); this._notePen(s, fx, fy); await this.tick(); }
    async bounce(s) {
      const hw = STAGE_W / 2, hh = STAGE_H / 2;
      if (s.x > hw) { s.x = hw; s.dir = normDir(-s.dir); }
      if (s.x < -hw) { s.x = -hw; s.dir = normDir(-s.dir); }
      if (s.y > hh) { s.y = hh; s.dir = normDir(180 - s.dir); }
      if (s.y < -hh) { s.y = -hh; s.dir = normDir(180 - s.dir); }
      await this.tick();
    }
    async setRotationStyle(s, style) {
      if (['all', 'leftright', 'none'].indexOf(style) >= 0) s.rotationStyle = style;
      await this.tick();
    }

    // ---------- المظهر ----------
    async say(s, text, secs) {
      s.bubble = { kind: 'say', text: String(text) };
      this.changed();
      if (secs != null && secs !== '') { await this.wait(num(secs, 1)); s.bubble = null; this.changed(); }
    }
    async think(s, text, secs) {
      s.bubble = { kind: 'think', text: String(text) };
      this.changed();
      if (secs != null && secs !== '') { await this.wait(num(secs, 1)); s.bubble = null; this.changed(); }
    }
    async show(s) { s.visible = true; await this.tick(); }
    async hide(s) { s.visible = false; await this.tick(); }
    async changeSize(s, d) { s.size = Math.max(5, s.size + num(d, 0)); await this.tick(); }
    async setSize(s, v) { s.size = Math.max(5, num(v, 100)); await this.tick(); }
    async setCostume(s, c) {
      const i = s.costumes.indexOf(c);
      if (i >= 0) s.costumeIndex = i;
      await this.tick();
    }
    async nextCostume(s) {
      s.costumeIndex = (s.costumeIndex + 1) % Math.max(1, s.costumes.length);
      await this.tick();
    }
    async setBackdrop(b) {
      if (this.backdrops.indexOf(b) >= 0) {
        this.backdrop = b;
        this.emit('backdrop:' + b);
      }
      await this.tick();
    }
    async nextBackdrop() {
      const i = this.backdrops.indexOf(this.backdrop);
      this.backdrop = this.backdrops[(i + 1) % this.backdrops.length];
      this.emit('backdrop:' + this.backdrop);
      await this.tick();
    }

    // ---------- القلم ----------
    async penDown(s) {
      s.pen.down = true;
      const st = { owner: s.id, color: s.pen.color, size: s.pen.size, points: [[s.x, s.y]], done: false };
      this.penStrokes.push(st);
      await this.tick();
    }
    async penUp(s) {
      s.pen.down = false;
      const st = this.penStrokes[this.penStrokes.length - 1];
      if (st && st.owner === s.id) st.done = true;
      await this.tick();
    }
    async setPenColor(s, c) { s.pen.color = String(c || '#000000'); await this.tick(); }
    async setPenHue(s, h) {
      // درجة اللون 0..360 -> لون كامل التشبع والسطوع
      let H = num(h, 0) % 360; if (H < 0) H += 360;
      const f = function (n) {
        const k = (n + H / 30) % 12;
        const a = 0.5 * 1; // chroma عند S=1,L=0.5
        const c = 0.5 - Math.max(-0.5, Math.min(k - 3, 9 - k, 0.5));
        return Math.round(c * 255);
      };
      s.pen.color = '#' + [f(0), f(8), f(4)].map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      await this.tick();
    }
    async setPenRGB(s, r, g, b) {
      const c = function (x) { return Math.max(0, Math.min(255, Math.round(num(x, 0)))); };
      s.pen.color = '#' + [c(r), c(g), c(b)].map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      await this.tick();
    }
    async setPenSize(s, v) { s.pen.size = Math.max(1, Math.min(100, num(v, 3))); await this.tick(); }
    async stamp(s) {
      this.stamps.push({ costume: s.costume, x: s.x, y: s.y, dir: s.dir, size: s.size,
        effects: { color: s.effects.color, ghost: s.effects.ghost } });
      await this.tick();
    }
    async clearPen() {
      this.penStrokes = [];
      this.stamps = [];
      await this.tick();
    }

    // ---------- الصوت ----------
    async playTone(freq, secs, inst) {
      freq = Math.max(20, num(freq, 440));
      secs = Math.max(0.05, num(secs, 0.5));
      inst = ['sine', 'triangle', 'sawtooth', 'square'].indexOf(inst) >= 0 ? inst : 'sine';
      if (this.testMode) { this.tones.push([freq, secs, inst]); this.waitedTotal += secs; await this.tick(); return; }
      if (this.audio) { try { this.audio.playTone(freq, secs, inst); } catch (e) { /* ignore */ } }
      await this.wait(secs);
    }
    async playDrum(kind, secs) {
      secs = Math.max(0.05, num(secs, 0.25));
      if (this.testMode) { this.tones.push(['drum:' + kind, secs]); this.waitedTotal += secs; await this.tick(); return; }
      if (this.audio) { try { this.audio.playDrum(kind, secs); } catch (e) { /* ignore */ } }
      await this.wait(secs);
    }

    // ---------- مكتبة الأصوات وشدة الصوت ----------
    async playSound(name, wait) {
      name = String(name || '');
      const dur = (this.audio && this.audio.soundDuration) ? this.audio.soundDuration(name) : 0.3;
      if (this.testMode) { this.tones.push(['sound', name, wait ? 'wait' : 'now']); if (wait) this.waitedTotal += dur; await this.tick(); return; }
      if (this.audio && this.audio.playSound) { try { this.audio.playSound(name); } catch (e) { /* ignore */ } }
      if (wait) await this.wait(Math.max(0.05, dur)); else await this.tick();
    }
    async stopSounds() {
      if (this.audio && this.audio.stopAll) { try { this.audio.stopAll(); } catch (e) { /* ignore */ } }
      await this.tick();
    }
    async setVolume(v) {
      this.volume = Math.max(0, Math.min(100, num(v, 100)));
      if (this.audio && this.audio.setVolume) { try { this.audio.setVolume(this.volume); } catch (e) { /* ignore */ } }
      await this.tick();
    }
    async changeVolume(d) { await this.setVolume(this.volume + num(d, 0)); }
    getVolume() { return this.volume; }

    // ---------- أزرار اللمس ----------
    async showPad(show) {
      if (this.onpad) { try { this.onpad(!!show); } catch (e) { /* ignore */ } }
      await this.tick();
    }

    // ---------- الاستشعار ----------
    async ask(s, question) {
      let ans = '';
      if (this.asker) ans = await this.asker(String(question), s);
      this.answer = ans == null ? '' : String(ans);
      await this.tick();
    }
    keyPressed(key) {
      if (key === 'any') return this.input.keys.size > 0;
      return this.input.keys.has(key);
    }
    mouseX() { return this.input.mouseX; }
    mouseDown() { return !!this.input.mouseDown; }
    touchingColor(s, hex) { return this.colorProbe ? this.colorProbe(s, hex, null) : false; }
    colorTouchingColor(s, hex1, hex2) { return this.colorProbe ? this.colorProbe(s, hex1, hex2) : false; }
    daysSince2000() { return (Date.now() - Date.UTC(2000, 0, 1)) / 86400000; }
    spriteProp(target, prop) {
      const s = this.sprites.find(function (x) { return x.name === target; }) || this.sprites[0];
      if (!s) return '';
      if (prop === 'x') return Math.round(s.x);
      if (prop === 'y') return Math.round(s.y);
      if (prop === 'dir') return Math.round(s.dir);
      if (prop === 'size') return Math.round(s.size);
      if (prop === 'costume') return (s.costumeIndex || 0) + 1;
      if (prop === 'name') return s.name;
      return '';
    }
    async setDragMode(s, mode) { s.draggable = mode !== 'nodrag'; await this.tick(); }
    mouseY() { return this.input.mouseY; }
    touching(s, target) {
      if (target === 'edge') {
        return Math.abs(s.x) >= STAGE_W / 2 - 2 || Math.abs(s.y) >= STAGE_H / 2 - 2;
      }
      if (target === 'mouse') {
        const dx = this.input.mouseX - s.x, dy = this.input.mouseY - s.y;
        return Math.hypot(dx, dy) <= s.radius() + 4;
      }
      const o = this.spriteByName(target);
      if (!o || o === s) return false;
      return Math.hypot(o.x - s.x, o.y - s.y) <= s.radius() + o.radius();
    }
    distanceTo(s, target) {
      const t = this._targetPos(s, target);
      if (!t) return 0;
      return Math.round(Math.hypot(t[0] - s.x, t[1] - s.y) * 10) / 10;
    }
    timer() { return Math.round((now() - this.timerStart) / 100) / 10; }
    loudness() { return this.loudnessFn ? Math.round(this.loudnessFn()) : 0; }
    currentNow(part) {
      const d = new Date();
      switch (part) {
        case 'year': return d.getFullYear();
        case 'month': return d.getMonth() + 1;
        case 'day': return d.getDate();
        case 'hour': return d.getHours();
        case 'minute': return d.getMinutes();
        case 'second': return d.getSeconds();
        case 'weekday': return d.getDay() + 1; // 1 = الأحد
        default: return 0;
      }
    }
    _checkWatchers() {
      if (this.stopped) return;
      const keys = Object.keys(this.handlers);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.indexOf('when:loudness:') === 0) {
          const thr2 = parseFloat(k.slice(14));
          if (isNaN(thr2)) continue;
          const lv = this.loudness();
          if (lv > thr2 && !this._watcherFired[k]) { this._watcherFired[k] = true; this.emit(k); }
          else if (lv <= thr2 && this._watcherFired[k]) { delete this._watcherFired[k]; }
          continue;
        }
        if (k.indexOf('when:timer:') !== 0) continue;
        const thr = parseFloat(k.slice(11));
        if (isNaN(thr)) continue;
        const t = this.timer();
        if (t > thr && !this._watcherFired[k]) {
          this._watcherFired[k] = true;
          this.emit(k);
        } else if (t <= thr && this._watcherFired[k]) {
          delete this._watcherFired[k];
        }
      }
    }
    listGet(id) {
      if (!Array.isArray(this.vars[id])) this.vars[id] = [];
      return this.vars[id];
    }

    async setMonitor(varId, on) {
      if (!varId) { await this.tick(); return; }
      if (on) this.monitors[varId] = true; else delete this.monitors[varId];
      this.changed();
      await this.tick();
    }
    async resetTimer() { this.timerStart = now(); await this.tick(); }

    // ---------- الإيقاف ----------
    async stopThis() { throw new StopScript(); }
    stopAll() { this.stopped = true; this._stopWatcherLoop(); }
    _startWatchers() {
      this._stopWatcherLoop();
      if (this.testMode) return;
      const self = this;
      this._watcherTimer = setInterval(function () { self._checkWatchers(); }, 100);
    }
    _stopWatcherLoop() {
      if (this._watcherTimer) { clearInterval(this._watcherTimer); this._watcherTimer = null; }
    }

    // ---------- المؤثرات ----------
    async changeEffect(s, name, d) {
      if (name === 'color') s.effects.color = (s.effects.color + num(d, 0)) % 360;
      if (name === 'ghost') s.effects.ghost = Math.max(0, Math.min(100, s.effects.ghost + num(d, 0)));
      await this.tick();
    }
    async setEffect(s, name, v) {
      if (name === 'color') s.effects.color = num(v, 0) % 360;
      if (name === 'ghost') s.effects.ghost = Math.max(0, Math.min(100, num(v, 0)));
      await this.tick();
    }
    async clearEffects(s) {
      s.effects.color = 0;
      s.effects.ghost = 0;
      await this.tick();
    }

    // ---------- الطبقات ----------
    async toLayer(s, where) {
      const i = this.sprites.indexOf(s);
      if (i < 0) { await this.tick(); return; }
      this.sprites.splice(i, 1);
      if (where === 'front') this.sprites.push(s);
      else this.sprites.unshift(s);
      this.changed();
      await this.tick();
    }

    // ---------- النسخ (Clones) ----------
    async createClone(s, target) {
      const src = (target === 'myself') ? s : (this.spriteByName(target) || s);
      const clones = this.sprites.filter(function (x) { return x.isClone; }).length;
      if (clones >= 300 || !src) { await this.tick(); return; }
      const c = new Sprite(this, {
        name: src.name, x: src.x, y: src.y, dir: src.dir, size: src.size,
        visible: src.visible, costumes: src.costumes.slice(), isClone: true
      });
      c.costumeIndex = src.costumeIndex;
      c.rotationStyle = src.rotationStyle;
      this.sprites.push(c);
      this.emit('clone', c);
      await this.tick();
    }
    async deleteClone(s) {
      if (s && s.isClone) {
        this.sprites = this.sprites.filter(function (x) { return x !== s; });
        this.changed();
      }
      throw new StopScript(); // سكربت النسخة ينتهي هنا دائماً
    }

    // ---------- الحفظ ----------
    serialize() {
      return {
        version: 2,
        backdrop: this.backdrop,
        backdrops: this.backdrops.slice(),
        vars: Object.assign({}, this.vars),
        monitors: Object.assign({}, this.monitors),
        monitorMode: JSON.parse(JSON.stringify(this.monitorMode)),
        monitorPos: JSON.parse(JSON.stringify(this.monitorPos)),
        imageData: Object.assign({}, this.imageData),
        volume: this.volume,
        soundsData: JSON.parse(JSON.stringify(this.soundsData)),
        sprites: this.sprites.filter(function (s) { return !s.isClone; }).map(function (s) {
          return {
            name: s.name, x: s.x, y: s.y, dir: s.dir, size: s.size,
            visible: s.visible, costumes: s.costumes, costumeIndex: s.costumeIndex,
            rotationStyle: s.rotationStyle
          };
        })
      };
    }
    loadState(data) {
      if (!data) return;
      this.sprites = [];
      this.penStrokes = [];
      this.stamps = [];
      if (data.backdrop) this.backdrop = data.backdrop;
      if (data.backdrops && data.backdrops.length) this.backdrops = data.backdrops.slice();
      this.vars = Object.assign({}, data.vars || {});
      this.monitors = Object.assign({}, data.monitors || {});
      this.monitorMode = Object.assign({}, data.monitorMode || {});
      this.monitorPos = JSON.parse(JSON.stringify(data.monitorPos || {}));
      this.imageData = Object.assign({}, data.imageData || {});
      this.volume = (data.volume === undefined) ? 100 : Math.max(0, Math.min(100, num(data.volume, 100)));
      this.soundsData = JSON.parse(JSON.stringify(data.soundsData || {}));
      const self = this;
      (data.sprites || []).forEach(function (sd) { self.addSprite(sd); });
      this.changed();
    }
  }

  // حماية مركزية: لبنات تعمل على كائن محذوف تصبح بلا أثر (منطق سكراتش) بدل خطأ غامض
  ['move', 'turnRight', 'turnLeft', 'pointDir', 'pointTowards', 'goTo', 'goToTarget', 'glide',
   'changeX', 'changeY', 'setX', 'setY', 'bounce', 'setRotationStyle', 'show', 'hide',
   'changeSize', 'setSize', 'setCostume', 'nextCostume', 'penDown', 'penUp', 'setPenColor',
   'setPenHue', 'setPenRGB', 'setPenSize', 'stamp', 'changeEffect', 'setEffect', 'clearEffects',
   'toLayer', 'createClone', 'deleteClone', 'setDragMode'].forEach(function (m) {
    const orig = Runtime.prototype[m];
    Runtime.prototype[m] = async function (s) {
      if (!s) { await this.tick(); return; }
      return orig.apply(this, arguments);
    };
  });
  ['say', 'think', 'ask'].forEach(function (m) {
    const orig = Runtime.prototype[m];
    Runtime.prototype[m] = async function (s) {
      if (!s) { await this.tick(); return m === 'ask' ? '' : undefined; }
      return orig.apply(this, arguments);
    };
  });
  ['touching', 'touchingColor', 'colorTouchingColor'].forEach(function (m) {
    const orig = Runtime.prototype[m];
    Runtime.prototype[m] = function (s) {
      if (!s) return false;
      return orig.apply(this, arguments);
    };
  });
  const origDistance = Runtime.prototype.distanceTo;
  Runtime.prototype.distanceTo = function (s) {
    if (!s) return 0;
    return origDistance.apply(this, arguments);
  };

  return {
    Runtime: Runtime,
    Sprite: Sprite,
    StopScript: StopScript,
    STAGE_W: STAGE_W,
    STAGE_H: STAGE_H,
    COSTUMES: COSTUMES,
    BACKDROPS: BACKDROPS,
    normDir: normDir,
    dirVec: dirVec
  };
});
